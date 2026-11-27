export type LanguageCode = 'hi-IN' | 'mr-IN' | 'kn-IN' | 'ta-IN' | 'en-IN';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  native: string;
  defaultPhrase: string;
  deactivationPhrase: string;
}

export interface TrustedContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export type ShieldState = 'DISARMED' | 'ARMED_CAMOUFLAGE' | 'PRE_BUFFER' | 'EMERGENCY_TRIGGERED';

export type TriggerSource = 'VOICE_PHRASE' | 'ACOUSTIC_SPIKE' | 'MANUAL_INJECT';

export interface IncidentLog {
  id: string;
  timestamp: string;
  triggerSource: TriggerSource;
  confidenceScore: number;
  triggerText: string;
  acousticLevel: number;
  status: 'ACTIVE' | 'RESOLVED';
  deactivatedAt?: string;
  coordinates: {
    lat: number;
    lng: number;
    locationName: string;
  };
}

export interface TranscriptItem {
  id: string;
  timestamp: string;
  text: string;
  isThreat: boolean;
  threatKeywords: string[];
  confidence: number;
  speaker: 'user' | 'surroundings';
}

export interface MatchResult {
  score: number; // 0 to 1
  rawInput: string;
  normalizedInput: string;
  normalizedTarget: string;
  status: 'TRIGGER' | 'PRE_BUFFER' | 'SAFE';
  matchedTokens: string[];
}
