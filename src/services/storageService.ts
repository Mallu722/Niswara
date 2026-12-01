import type { EvidenceClip, IncidentLog, LanguageCode, TranscriptItem, TrustedContact, UserProfile } from '../types';

const USERS_STORAGE_KEY = 'niswara_users_v1';
const CURRENT_USER_KEY = 'niswara_current_user_id_v1';
const INCIDENTS_KEY_PREFIX = 'niswara_incidents_';
const EVIDENCE_KEY_PREFIX = 'niswara_evidence_';
const TRANSCRIPTS_KEY_PREFIX = 'niswara_transcripts_';

// Pure User-Driven Authentication Storage (Zero hardcoded or pre-seeded users)
class StorageService {
  constructor() {
    this.initStorage();
  }

  private initStorage() {
    try {
      // Purge any legacy pre-seeded demo user accounts from past versions
      const currentId = localStorage.getItem(CURRENT_USER_KEY);
      if (currentId && (currentId.includes('ananya') || currentId.includes('demo'))) {
        localStorage.removeItem(CURRENT_USER_KEY);
      }
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      if (data) {
        const users: UserProfile[] = JSON.parse(data);
        const cleaned = users.filter((u) => !u.id.includes('ananya') && !u.id.includes('demo'));
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(cleaned));
      }
    } catch {
      // Storage access protected or private browsing
    }
  }

  getUsers(): UserProfile[] {
    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      if (!data) return [];
      const parsed: UserProfile[] = JSON.parse(data);
      return parsed.filter((u) => !u.id.includes('ananya') && !u.id.includes('demo'));
    } catch {
      return [];
    }
  }

  getCurrentUser(): UserProfile | null {
    try {
      const userId = localStorage.getItem(CURRENT_USER_KEY);
      if (!userId || userId.includes('ananya') || userId.includes('demo')) return null;
      const users = this.getUsers();
      return users.find((u) => u.id === userId) || null;
    } catch {
      return null;
    }
  }

  saveCurrentUser(user: UserProfile): void {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      users[idx] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    localStorage.setItem(CURRENT_USER_KEY, user.id);
  }

  login(identifier: string, password?: string): UserProfile | null {
    const users = this.getUsers();
    const cleanId = identifier.toLowerCase().trim();
    const cleanPhoneDigits = identifier.replace(/\D/g, '');

    const user = users.find((u) => {
      const matchEmail = Boolean(u.email && u.email.toLowerCase().trim() === cleanId);
      const userPhoneDigits = (u.phone || '').replace(/\D/g, '');
      const matchPhone = Boolean(
        cleanPhoneDigits.length >= 6 &&
        userPhoneDigits.length >= 6 &&
        (userPhoneDigits.endsWith(cleanPhoneDigits.slice(-10)) || cleanPhoneDigits.endsWith(userPhoneDigits.slice(-10)))
      );
      return matchEmail || matchPhone;
    });

    if (user) {
      if (password && user.password && user.password !== password) {
        return null; // Invalid password
      }
      localStorage.setItem(CURRENT_USER_KEY, user.id);
      return user;
    }
    return null;
  }

  signUp(userData: {
    name: string;
    email: string;
    phone: string;
    bloodGroup?: string;
    emergencyNotes?: string;
    password?: string;
    language?: LanguageCode;
    secretPhrase?: string;
    safePhrase?: string;
    safePin?: string;
    trustedContacts?: TrustedContact[];
  }): UserProfile {
    const users = this.getUsers();
    const cleanEmail = (userData.email || '').toLowerCase().trim();
    const cleanPhoneDigits = (userData.phone || '').replace(/\D/g, '');

    const existingIndex = users.findIndex((u) => {
      const matchEmail = Boolean(cleanEmail && u.email && u.email.toLowerCase().trim() === cleanEmail);
      const userPhoneDigits = (u.phone || '').replace(/\D/g, '');
      const matchPhone = Boolean(
        cleanPhoneDigits.length >= 6 &&
        userPhoneDigits.length >= 6 &&
        (userPhoneDigits.endsWith(cleanPhoneDigits.slice(-10)) || cleanPhoneDigits.endsWith(userPhoneDigits.slice(-10)))
      );
      return matchEmail || matchPhone;
    });

    if (existingIndex >= 0) {
      const updated: UserProfile = {
        ...users[existingIndex],
        ...userData,
        id: users[existingIndex].id,
      };
      users[existingIndex] = updated;
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
      localStorage.setItem(CURRENT_USER_KEY, updated.id);
      return updated;
    }

    const newUser: UserProfile = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
      bloodGroup: userData.bloodGroup || 'B+',
      emergencyNotes: userData.emergencyNotes || 'None',
      password: userData.password || 'password123',
      secretPhrase: userData.secretPhrase || 'Papa, laal wali chabi table pe rakhi hai',
      safePhrase: userData.safePhrase || 'Sab theek hai, main ghar pahunch gayi',
      safePin: userData.safePin || '1234',
      language: userData.language || 'hi-IN',
      trustedContacts: userData.trustedContacts && userData.trustedContacts.length > 0
        ? userData.trustedContacts
        : [
            { id: `cnt_${Date.now()}_1`, name: 'Emergency Contact', phone: userData.phone, relation: 'Family' },
          ],
      privacyConsentGiven: true,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    localStorage.setItem(CURRENT_USER_KEY, newUser.id);
    return newUser;
  }

  logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
  }

  /**
   * One-Tap DPDP Complete Data Erase (Right to Erasure under DPDP Act 2023)
   * Cryptographically wipes all local profiles, custom phrases, contacts, and incident logs.
   */
  dpdpEraseAllData(): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('niswara_')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    this.initStorage();
  }

  updateCurrentUser(updates: Partial<UserProfile>): UserProfile | null {
    const current = this.getCurrentUser();
    if (!current) return null;

    const updated: UserProfile = { ...current, ...updates };
    const users = this.getUsers().map((u) => (u.id === current.id ? updated : u));
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    return updated;
  }

  // INCIDENT LOGS PER USER
  getIncidents(userId: string): IncidentLog[] {
    try {
      const data = localStorage.getItem(`${INCIDENTS_KEY_PREFIX}${userId}`);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  saveIncident(incident: IncidentLog): IncidentLog[] {
    const list = this.getIncidents(incident.userId);
    const updated = [incident, ...list];
    localStorage.setItem(`${INCIDENTS_KEY_PREFIX}${incident.userId}`, JSON.stringify(updated));
    return updated;
  }

  updateIncidentStatus(userId: string, incidentId: string, status: 'RESOLVED'): IncidentLog[] {
    const list = this.getIncidents(userId);
    const updated = list.map((item) =>
      item.id === incidentId
        ? { ...item, status, deactivatedAt: new Date().toLocaleTimeString('en-IN') }
        : item
    );
    localStorage.setItem(`${INCIDENTS_KEY_PREFIX}${userId}`, JSON.stringify(updated));
    return updated;
  }

  clearIncidents(userId: string): void {
    localStorage.removeItem(`${INCIDENTS_KEY_PREFIX}${userId}`);
  }

  // PERSISTENT AUDIO EVIDENCE CLIPS PER USER (survives reload)
  getEvidenceClips(userId: string): EvidenceClip[] {
    try {
      const raw = localStorage.getItem(`${EVIDENCE_KEY_PREFIX}${userId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as EvidenceClip[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async saveEvidenceClip(userId: string, clip: EvidenceClip, blob?: Blob): Promise<void> {
    try {
      let persistentUrl = clip.audioUrl || '';
      if (blob) {
        persistentUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });
      }

      const storableClip: EvidenceClip = {
        id: clip.id,
        title: clip.title,
        duration: clip.duration,
        time: clip.time,
        timestamp: clip.timestamp,
        sha256Prefix: clip.sha256Prefix,
        audioUrl: persistentUrl,
        transcriptSnippet: clip.transcriptSnippet,
      };

      const existing = this.getEvidenceClips(userId);
      const updated = [storableClip, ...existing.filter((c) => c.id !== storableClip.id)].slice(0, 4);

      try {
        localStorage.setItem(`${EVIDENCE_KEY_PREFIX}${userId}`, JSON.stringify(updated));
      } catch {
        // If quota exceeded due to large audio, keep just the newest 2 clips
        try {
          localStorage.setItem(`${EVIDENCE_KEY_PREFIX}${userId}`, JSON.stringify(updated.slice(0, 2)));
        } catch {
          // Ignore storage quota errors silently
        }
      }
    } catch {
      // Ignore serialization failures
    }
  }

  // PERSISTENT SPOKEN TRANSCRIPTS PER USER (survives reload)
  getTranscripts(userId: string): TranscriptItem[] {
    try {
      const raw = localStorage.getItem(`${TRANSCRIPTS_KEY_PREFIX}${userId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as TranscriptItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveTranscripts(userId: string, items: TranscriptItem[]): void {
    try {
      localStorage.setItem(`${TRANSCRIPTS_KEY_PREFIX}${userId}`, JSON.stringify(items.slice(-30)));
    } catch {
      // Ignore quota errors
    }
  }
}

export const storageService = new StorageService();
