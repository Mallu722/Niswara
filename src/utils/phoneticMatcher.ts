import type { MatchResult } from '../types';

/**
 * Normalizes Indian phonetic shifts, transliterations, and dialect variations.
 * Converts Hinglish/regional pronunciations into a canonical phonetic form.
 */
export function normalizeIndianPhonetics(text: string): string {
  if (!text) return '';

  return (
    text
      .toLowerCase()
      // Remove punctuation and extra whitespace
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      // Normalizing Devanagari transliteration shifts
      // Vowels: aa -> a, ee -> i, oo -> u, ai -> e, au -> o
      .replace(/aa+/g, 'a')
      .replace(/ee+/g, 'i')
      .replace(/ii+/g, 'i')
      .replace(/oo+/g, 'u')
      .replace(/uu+/g, 'u')
      .replace(/ai/g, 'e')
      // Consonants: ph -> f, bh -> b, dh -> d, th -> t, kh -> k, gh -> g, ch -> c
      .replace(/ph/g, 'f')
      .replace(/bh/g, 'b')
      .replace(/dh/g, 'd')
      .replace(/th/g, 't')
      .replace(/kh/g, 'k')
      .replace(/gh/g, 'g')
      .replace(/ch/g, 'c')
      .replace(/c+/g, 'c')
      // Indian pronunciation shifts: v and w merge to w
      .replace(/v/g, 'w')
      // Sibilants: sh and zh merge to s
      .replace(/sh/g, 's')
      .replace(/zh/g, 's')
      // Double consonants: kk -> k, ll -> l, mm -> m, nn -> n, pp -> p, tt -> t, rr -> r
      .replace(/([b-df-hj-np-tv-z])\1+/g, '$1')
      // Common Indian vernacular vocabulary variations
      .replace(/\bchaabi\b|\bchabi\b|\bcaabi\b/g, 'cabi')
      .replace(/\brakhi\b|\brakkhi\b|\braki\b/g, 'raki')
      .replace(/\blaali\b|\blaad\b|\blal\b|\blaal\b/g, 'lal')
      .replace(/\bwaali\b|\bwali\b|\bvali\b/g, 'wali')
      .replace(/\btebal\b|\btable\b/g, 'tebal')
      .replace(/\bpaapa\b|\bpapa\b/g, 'papa')
      .replace(/\bpe\b|\bpar\b/g, 'pe')
      .replace(/\bhe\b|\bhai\b/g, 'he')
  );
}

/**
 * Calculates Levenshtein distance between two strings
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return dp[m][n];
}

/**
 * Calculates string similarity from 0 to 1
 */
export function stringSimilarity(str1: string, str2: string): number {
  const s1 = normalizeIndianPhonetics(str1);
  const s2 = normalizeIndianPhonetics(str2);

  if (s1 === s2) return 1.0;
  if (s1.length === 0 || s2.length === 0) return 0.0;

  const distance = levenshteinDistance(s1, s2);
  const maxLength = Math.max(s1.length, s2.length);

  return Math.max(0, 1 - distance / maxLength);
}

/**
 * Evaluates whether spoken input matches the covert secret phrase.
 * Supports sliding window token matching so the phrase is caught even if embedded in natural speech.
 */
export function evaluateSecretPhraseMatch(spokenText: string, secretPhrase: string): MatchResult {
  const normInput = normalizeIndianPhonetics(spokenText);
  const normTarget = normalizeIndianPhonetics(secretPhrase);

  if (!normInput || !normTarget) {
    return {
      score: 0,
      rawInput: spokenText,
      normalizedInput: normInput,
      normalizedTarget: normTarget,
      status: 'SAFE',
      matchedTokens: [],
    };
  }

  // Exact or near-exact full match
  const directSim = stringSimilarity(normInput, normTarget);

  const inputTokens = normInput.split(' ').filter(Boolean);
  const targetTokens = normTarget.split(' ').filter(Boolean);

  let bestWindowScore = directSim;
  let bestMatchedTokens: string[] = [];

  // Check sliding window across token stream if input has more words than target
  if (inputTokens.length >= targetTokens.length && targetTokens.length > 0) {
    const windowSize = targetTokens.length;

    for (let i = 0; i <= inputTokens.length - windowSize; i++) {
      const windowTokens = inputTokens.slice(i, i + windowSize);
      const windowStr = windowTokens.join(' ');
      const sim = stringSimilarity(windowStr, normTarget);

      if (sim > bestWindowScore) {
        bestWindowScore = sim;
        bestMatchedTokens = windowTokens;
      }
    }
  }

  // Check token-level precision, coverage, and F1 harmonic mean
  const matchedTokensCount = targetTokens.filter((token) =>
    inputTokens.some((inToken) => stringSimilarity(inToken, token) >= 0.8)
  ).length;

  const coverage = targetTokens.length > 0 ? matchedTokensCount / targetTokens.length : 0;
  const precision = inputTokens.length > 0 ? matchedTokensCount / inputTokens.length : 0;
  const f1 = precision + coverage > 0 ? (2 * precision * coverage) / (precision + coverage) : 0;

  const compositeScore = Math.max(bestWindowScore, f1, coverage * 0.95);

  let status: 'TRIGGER' | 'PRE_BUFFER' | 'SAFE' = 'SAFE';

  if (compositeScore >= 0.8) {
    status = 'TRIGGER';
  } else if (compositeScore >= 0.65) {
    status = 'PRE_BUFFER';
  } else {
    status = 'SAFE';
  }

  return {
    score: Math.min(1.0, Number(compositeScore.toFixed(2))),
    rawInput: spokenText,
    normalizedInput: normInput,
    normalizedTarget: normTarget,
    status,
    matchedTokens: bestMatchedTokens,
  };
}

/**
 * Distress and threat keywords list for situational awareness
 */
export const DISTRESS_KEYWORDS = [
  'bachao',
  'bchao',
  'chhod',
  'chod',
  'chhod do',
  'ruk',
  'ruko',
  'kaun hai',
  'kon hai',
  'help',
  'mat karo',
  'door raho',
  'dur raho',
  'pakad',
  'police',
  'maro',
  'mara',
  'mar dunga',
  'chilla',
  'chup',
  'gaadi roko',
  'roko',
  'leave me',
  'stop',
  'let me go',
];

/**
 * Detects if a transcript contains distress keywords
 */
export function extractThreatKeywords(text: string): string[] {
  const norm = normalizeIndianPhonetics(text);
  const found: string[] = [];

  for (const keyword of DISTRESS_KEYWORDS) {
    const normKw = normalizeIndianPhonetics(keyword);
    if (norm.includes(normKw)) {
      found.push(keyword);
    }
  }

  return Array.from(new Set(found));
}
