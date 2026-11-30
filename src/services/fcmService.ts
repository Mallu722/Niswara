// Firebase Cloud Messaging (FCM) Web Client Service for Niswara
// Handles real-time Web Push registration and Emergency alerts

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported, type Messaging } from 'firebase/messaging';
import { API_BASE } from '../config/api';

export const FIREBASE_WEB_CONFIG = {
  apiKey: "AIzaSyDmdvMF9WhQ38OjsyNPSRJ2bAe8CN3o1rk",
  authDomain: "niswara-29898.firebaseapp.com",
  projectId: "niswara-29898",
  storageBucket: "niswara-29898.firebasestorage.app",
  messagingSenderId: "159587952751",
  appId: "1:159587952751:web:d0299b9b5c22d7751a459a",
  measurementId: "G-NZB1EPEL6H"
};

export const VAPID_KEY = "BL8sjhlBqL0aA9h-1GtCaVLTkIUczrfcOEg9JOIU2rX1elQRtWWyr6jNgT-DiZb2CIcPMWlxtKCJUKGh_kKwkQ4";

const FCM_TOKEN_STORAGE_KEY = 'niswara_fcm_token_v1';

class FcmService {
  private app: FirebaseApp | null = null;
  private messaging: Messaging | null = null;
  private initialized = false;

  private async init() {
    if (this.initialized) return;

    try {
      const supported = await isSupported();
      if (!supported) {
        console.warn('[FCM] Browser does not support Web Push / Service Workers.');
        return;
      }

      this.app = getApps().length === 0 ? initializeApp(FIREBASE_WEB_CONFIG) : getApps()[0];
      this.messaging = getMessaging(this.app);
      this.initialized = true;
      console.log('[FCM] Firebase Client Messaging initialized successfully.');
    } catch (err) {
      console.warn('[FCM] Initialization error:', err);
    }
  }

  public getStoredToken(): string | null {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  }

  public isPushActive(): boolean {
    return Boolean(this.getStoredToken() && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  }

  /**
   * Request notification permission and register service worker to obtain FCM token.
   */
  public async requestPushPermission(userId?: string): Promise<{
    success: boolean;
    token?: string;
    error?: string;
  }> {
    try {
      await this.init();

      if (typeof window === 'undefined' || !('Notification' in window)) {
        return { success: false, error: 'Push notifications are not supported in this browser environment.' };
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        return {
          success: false,
          error: 'Notification permission was denied. Please allow notifications in browser address bar (🔒 icon).',
        };
      }

      if (!('serviceWorker' in navigator)) {
        return { success: false, error: 'Service workers are not supported in this browser.' };
      }

      // Register or get existing service worker
      const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      if (!this.messaging) {
        return { success: false, error: 'Firebase messaging could not be initialized.' };
      }

      const currentToken = await getToken(this.messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: swReg,
      });

      if (currentToken) {
        localStorage.setItem(FCM_TOKEN_STORAGE_KEY, currentToken);
        console.log('[FCM] Registration Token generated:', currentToken.slice(0, 16) + '...');

        // Register token with Express Backend
        try {
          await fetch(`${API_BASE}/fcm/register-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token: currentToken,
              userId: userId || 'family_responder',
              role: 'FAMILY_RESPONDER',
              deviceName: `${navigator.userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'} Browser`,
            }),
          });
        } catch (apiErr) {
          console.warn('[FCM] Failed to register token with backend (offline mode):', apiErr);
        }

        return { success: true, token: currentToken };
      } else {
        return { success: false, error: 'Failed to retrieve FCM device token. Check network connection.' };
      }
    } catch (err: any) {
      console.error('[FCM] Error requesting push permission:', err);
      return { success: false, error: err.message || 'Unknown error registering push notifications.' };
    }
  }

  /**
   * Listen for foreground messages while web app is open
   */
  public onForegroundMessage(callback: (payload: any) => void): () => void {
    if (!this.messaging) {
      this.init().then(() => {
        if (this.messaging) {
          return onMessage(this.messaging, callback);
        }
      });
      return () => {};
    }
    return onMessage(this.messaging, callback);
  }

  /**
   * Dispatch Emergency Alert through Backend to all registered devices
   */
  public async sendEmergencyAlert(data: {
    userName: string;
    userPhone?: string;
    triggerText: string;
    location?: any;
    cellTower?: any;
  }): Promise<{ success: boolean; sentCount?: number; message?: string }> {
    try {
      const res = await fetch(`${API_BASE}/fcm/send-emergency-alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        return { success: false, message: errorData.error || 'Server returned error' };
      }

      const result = await res.json();
      return { success: result.success, sentCount: result.sentCount, message: result.message };
    } catch (err: any) {
      console.error('[FCM] Emergency push dispatch failed:', err);
      return { success: false, message: err.message };
    }
  }
}

export const fcmService = new FcmService();
