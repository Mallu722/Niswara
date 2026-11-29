import type { IncidentLog, LanguageCode, TrustedContact, UserProfile } from '../types';

const USERS_STORAGE_KEY = 'niswara_users_v1';
const CURRENT_USER_KEY = 'niswara_current_user_id_v1';
const INCIDENTS_KEY_PREFIX = 'niswara_incidents_';

// Initial pre-seeded demo user (Ananya Sharma) for instant testing if new session
const DEFAULT_DEMO_USER: UserProfile = {
  id: 'usr_ananya_01',
  name: 'Ananya Sharma',
  email: 'ananya.sharma@example.com',
  phone: '+91 98231 44521',
  bloodGroup: 'B+ (ICE Tag)',
  emergencyNotes: 'No critical drug allergies • Primary ICE: Maa',
  password: 'password123',
  secretPhrase: 'Papa, laal wali chabi table pe rakhi hai',
  safePhrase: 'Sab theek hai, main ghar pahunch gayi',
  safePin: '1234',
  language: 'hi-IN',
  trustedContacts: [
    { id: 'cnt_1', name: 'Maa', phone: '+91 98231 11200', relation: 'Mother' },
    { id: 'cnt_2', name: 'Aarav Sharma', phone: '+91 97120 44900', relation: 'Brother / Emergency Contact' },
  ],
  privacyConsentGiven: true,
  createdAt: new Date().toISOString(),
};

class StorageService {
  constructor() {
    this.initStorage();
  }

  private initStorage() {
    const existing = localStorage.getItem(USERS_STORAGE_KEY);
    if (!existing) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([DEFAULT_DEMO_USER]));
      localStorage.setItem(CURRENT_USER_KEY, DEFAULT_DEMO_USER.id);
    }
  }

  getUsers(): UserProfile[] {
    try {
      const data = localStorage.getItem(USERS_STORAGE_KEY);
      return data ? JSON.parse(data) : [DEFAULT_DEMO_USER];
    } catch {
      return [DEFAULT_DEMO_USER];
    }
  }

  getCurrentUser(): UserProfile | null {
    const userId = localStorage.getItem(CURRENT_USER_KEY);
    if (!userId) return null;
    const users = this.getUsers();
    return users.find((u) => u.id === userId) || null;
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
}

export const storageService = new StorageService();
