/**
 * Unified API Client for Niswara Safety Platform
 * Connects to Express backend (/api/...) with seamless offline-first fallback
 */

import type { UserProfile } from '../types';
import { storageService } from './storageService';
import { fetchNearestCellTower, type CellTowerData } from './cellTowerService';
import { API_BASE } from '../config/api';

export interface AuthResponse {
  user: UserProfile;
  token?: string;
}

export class ApiClient {
  private baseUrl: string = API_BASE;

  async register(profile: Partial<UserProfile> & { password?: string }): Promise<AuthResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });

      if (res.ok) {
        const data = await res.json();
        storageService.saveCurrentUser(data.user);
        return data;
      }
    } catch (err) {
      console.warn('Backend unavailable during registration, saving offline:', err);
    }

    // Offline fallback
    const offlineUser: UserProfile = {
      id: `usr_${Date.now()}`,
      name: profile.name || 'Protected User',
      email: profile.email || '',
      phone: profile.phone || '+91 98000 00000',
      bloodGroup: profile.bloodGroup || 'B+',
      emergencyNotes: profile.emergencyNotes || '',
      password: profile.password || 'password123',
      secretPhrase: profile.secretPhrase || 'Papa, laal wali chabi table pe rakhi hai',
      safePhrase: profile.safePhrase || 'Sab theek hai, main ghar pahunch gayi',
      safePin: profile.safePin || '1234',
      language: profile.language || 'hi-IN',
      trustedContacts: profile.trustedContacts || [],
      privacyConsentGiven: true,
      createdAt: new Date().toISOString(),
    };
    storageService.saveCurrentUser(offlineUser);
    return { user: offlineUser };
  }

  async login(identifier: string, password?: string): Promise<AuthResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      if (res.ok) {
        const data = await res.json();
        storageService.saveCurrentUser(data.user);
        return data;
      }
    } catch (err) {
      console.warn('Backend unavailable during login, attempting local login:', err);
    }

    const localUser = storageService.login(identifier, password);
    if (localUser) {
      return { user: localUser };
    }

    throw new Error('Account not found with this phone number or email. Please register first.');
  }

  async uploadEvidenceAudio(
    blob: Blob,
    metadata: { incidentId: string; userId: string; transcriptSnippet?: string; durationSec: number }
  ): Promise<{ fileUrl?: string; sha256Hash?: string }> {
    try {
      const formData = new FormData();
      formData.append('audio', blob, `evidence-${Date.now()}.webm`);
      formData.append('incidentId', metadata.incidentId);
      formData.append('userId', metadata.userId);
      formData.append('durationSec', String(metadata.durationSec));
      if (metadata.transcriptSnippet) {
        formData.append('transcriptSnippet', metadata.transcriptSnippet);
      }

      const res = await fetch(`${this.baseUrl}/evidence/upload`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        return {
          fileUrl: data.evidence.fileUrl,
          sha256Hash: data.evidence.sha256Hash,
        };
      }
    } catch (err) {
      console.warn('Failed to upload evidence to server, saving locally:', err);
    }
    return {};
  }

  async saveIncident(incident: Record<string, unknown>): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(incident),
      });
    } catch {
      // Offline-first: incident is already persisted in localStorage
    }
  }

  async getCellTower(lat: number, lng: number): Promise<CellTowerData> {
    return fetchNearestCellTower(lat, lng);
  }
}

export const apiClient = new ApiClient();
