import type { CellTowerData } from '../services/cellTowerService';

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

export interface RealLocation {
  lat: number;
  lng: number;
  accuracy: number;
  speed: number | null;
  heading: number | null;
  timestamp: number;
  address: string;
  isRealGps: boolean;
  cellTower?: CellTowerData;
}

export interface IncidentLog {
  id: string;
  userId: string;
  timestamp: string;
  triggerSource: TriggerSource;
  confidenceScore: number;
  triggerText: string;
  acousticLevel: number;
  status: 'ACTIVE' | 'RESOLVED';
  deactivatedAt?: string;
  location: RealLocation;
  cellTower?: CellTowerData;
  sha256Digest?: string;
  bsaCertificateId?: string;
  erssOfflinePayload?: string;
  transcripts?: TranscriptItem[];
}

export interface TranscriptItem {
  id: string;
  timestamp: string;
  text: string;
  isThreat: boolean;
  threatKeywords: string[];
  confidence: number;
  speaker: 'user' | 'surroundings';
  sha256Hash?: string;
}

export interface MatchResult {
  score: number; // 0 to 1
  rawInput: string;
  normalizedInput: string;
  normalizedTarget: string;
  status: 'TRIGGER' | 'PRE_BUFFER' | 'SAFE';
  matchedTokens: string[];
}

export interface EvidenceClip {
  id: string;
  title: string;
  duration: string;
  time: string;
  timestamp: number;
  sha256Prefix: string;
  audioBlob?: Blob;
  audioUrl?: string;
  transcriptSnippet?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  bloodGroup?: string;
  emergencyNotes?: string;
  password?: string;
  secretPhrase: string;
  safePhrase: string;
  safePin: string;
  language: LanguageCode;
  trustedContacts: TrustedContact[];
  privacyConsentGiven: boolean;
  createdAt: string;
}

export interface AiEmergencySuggestion {
  id: string;
  category: 'WHATSAPP' | 'POLICE_112' | 'AUDIO_FORENSIC' | 'SAFE_ZONE' | 'STEALTH';
  title: string;
  description: string;
  actionLabel: string;
  badge: string;
  badgeColor?: string;
  link?: string;
  isAutoDispatched?: boolean;
}
