/**
 * Phrase Strength Scorer for Niswara covert safety phrases
 * Evaluates how good a phrase is as a covert emergency trigger
 * Returns a 0-100 score and a label: Weak / Fair / Good / Strong / Excellent
 */

export interface PhraseStrengthResult {
  score: number; // 0 to 100
  label: 'Weak' | 'Fair' | 'Good' | 'Strong' | 'Excellent';
  color: string; // Tailwind color class
  details: {
    lengthScore: number;        // 0-25: more tokens = better
    uniquenessScore: number;    // 0-25: not a common phrase
    phoneticScore: number;      // 0-25: phonetically ambiguous (harder for attacker to notice)
    diversityScore: number;     // 0-25: mix of Hindi/English words
  };
  tips: string[];
}

const COMMON_PHRASES = [
  'help', 'sos', 'emergency', 'danger', 'save me', 'bachao', 'madad karo',
  'police', '112', 'call police', 'help me', 'mujhe bachao',
];

const HINDI_MARKERS = [
  'wali', 'pe', 'hai', 'meri', 'teri', 'uski', 'raha', 'rahi',
  'karo', 'gaya', 'gayi', 'mein', 'ko', 'se', 'ka', 'ki', 'ke',
  'table', 'chabi', 'laal', 'papa', 'maa', 'ghar', 'bhai', 'didi',
];

export function scorePhraseStrength(phrase: string): PhraseStrengthResult {
  const tips: string[] = [];
  const normalized = phrase.toLowerCase().trim();
  const tokens = normalized.split(/\s+/).filter(Boolean);

  // ── Length Score (0-25) ──────────────────────────────────
  // Ideal: 7-12 tokens
  let lengthScore = 0;
  if (tokens.length >= 10) lengthScore = 25;
  else if (tokens.length >= 7) lengthScore = 20;
  else if (tokens.length >= 5) lengthScore = 14;
  else if (tokens.length >= 3) lengthScore = 8;
  else lengthScore = 2;

  if (tokens.length < 5) tips.push('Make your phrase longer (7+ words) so it sounds like a real sentence.');
  if (tokens.length > 15) tips.push('Very long phrases may be harder to remember under stress — aim for 7-12 words.');

  // ── Uniqueness Score (0-25) ──────────────────────────────
  // Penalise if phrase contains obvious emergency keywords
  let uniquenessScore = 25;
  const hasObviousKeyword = COMMON_PHRASES.some((kw) => normalized.includes(kw));
  if (hasObviousKeyword) {
    uniquenessScore = 5;
    tips.push('Avoid obvious words like "help", "bachao", or "emergency" — these alert attackers.');
  }

  // Reward truly unique-sounding everyday phrases
  const hasProperNoun = /[A-Z]/.test(phrase);
  if (hasProperNoun) uniquenessScore = Math.min(25, uniquenessScore + 5);

  // ── Phonetic Ambiguity Score (0-25) ─────────────────────
  // Good phrases have common sounds that could be ordinary conversation
  let phoneticScore = 10; // baseline
  const hasNumbers = /\d/.test(phrase);
  if (hasNumbers) {
    phoneticScore += 5; // numbers make it more specific
  }
  // Phrases with Indian words score higher (blend into natural conversation)
  const hindiWordCount = tokens.filter((t) => HINDI_MARKERS.some((m) => t.includes(m))).length;
  if (hindiWordCount >= 3) phoneticScore = Math.min(25, phoneticScore + 10);
  else if (hindiWordCount >= 1) phoneticScore = Math.min(25, phoneticScore + 5);

  if (hindiWordCount === 0) tips.push('Add Hindi/Marathi words — mixed-language phrases sound more natural to Indian ears.');

  // ── Diversity Score (0-25) ───────────────────────────────
  // Reward mix of Hindi+English words (Hinglish), different word types
  let diversityScore = 0;
  const hasEnglishWords = tokens.some((t) => /^[a-z]+$/.test(t) && !HINDI_MARKERS.includes(t));
  const hasHindiWords = hindiWordCount > 0;

  if (hasEnglishWords && hasHindiWords) diversityScore = 20; // Hinglish
  else if (hasHindiWords) diversityScore = 15;
  else if (hasEnglishWords) diversityScore = 10;

  // Reward specificity (mention of objects, places)
  const specificityWords = ['chabi', 'chaabi', 'table', 'ghar', 'drawer', 'bag', 'phone', 'light', 'darwaza'];
  const specificCount = tokens.filter((t) => specificityWords.some((s) => t.includes(s))).length;
  if (specificCount >= 2) diversityScore = Math.min(25, diversityScore + 5);
  if (specificCount === 0) tips.push('Include specific household objects (chabi, table, drawer) to make it sound like real chatter.');

  // ── Total ────────────────────────────────────────────────
  const score = Math.min(100, lengthScore + uniquenessScore + phoneticScore + diversityScore);

  let label: PhraseStrengthResult['label'];
  let color: string;

  if (score >= 85) {
    label = 'Excellent';
    color = 'emerald';
  } else if (score >= 70) {
    label = 'Strong';
    color = 'teal';
  } else if (score >= 55) {
    label = 'Good';
    color = 'sky';
  } else if (score >= 35) {
    label = 'Fair';
    color = 'amber';
  } else {
    label = 'Weak';
    color = 'red';
  }

  if (tips.length === 0 && score >= 70) {
    tips.push('Great phrase! It sounds natural, is long enough, and blends perfectly into everyday conversation.');
  }

  return {
    score,
    label,
    color,
    details: { lengthScore, uniquenessScore, phoneticScore, diversityScore },
    tips,
  };
}
