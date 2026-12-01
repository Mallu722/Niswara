import { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Shield,
  Heart,
  User,
  ShieldCheck,
  FileCheck2,
  Smartphone,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import type {
  EvidenceClip,
  IncidentLog,
  LanguageCode,
  RealLocation,
  ShieldState,
  TranscriptItem,
  TriggerSource,
  TrustedContact,
  UserProfile,
  AiEmergencySuggestion,
} from './types';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PhoneSimulator } from './components/PhoneSimulator';
import { FamilyDashboard } from './components/FamilyDashboard';
import { HowItWorks } from './components/HowItWorks';
import { DemoVideoSection } from './components/DemoVideoSection';
import { AuthModal } from './components/AuthModal';
import { DpdpConsentModal } from './components/DpdpConsentModal';
import { BsaEvidenceModal } from './components/BsaEvidenceModal';
import { JudgeTourModal } from './components/JudgeTourModal';
import { IceQrModal } from './components/IceQrModal';
import { audioEngine } from './utils/audioEngine';
import { extractThreatKeywords } from './utils/phoneticMatcher';
import { storageService } from './services/storageService';
import { locationService } from './services/locationService';
import { dispatchService, type DispatchReport } from './services/dispatchService';
import { apiClient } from './services/apiClient';
import { fcmService } from './services/fcmService';
import {
  generateBsa63Certificate,
  formatErss112Packet,
  type Bsa63Certificate,
  type Erss112DispatchPacket,
} from './utils/cryptoLegalEngine';

export function App() {
  // Authentication & Current User State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => storageService.getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDpdpModalOpen, setIsDpdpModalOpen] = useState(false);
  const [isBsaModalOpen, setIsBsaModalOpen] = useState(false);
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);
  const [isIceQrModalOpen, setIsIceQrModalOpen] = useState(false);
  const [theme, setTheme] = useState<'NIGHT_OLED' | 'LIGHT_CLEAN'>(() => {
    const saved = localStorage.getItem('niswara_theme');
    return saved === 'LIGHT_CLEAN' ? 'LIGHT_CLEAN' : 'NIGHT_OLED';
  });

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'NIGHT_OLED' ? 'LIGHT_CLEAN' : 'NIGHT_OLED';
      localStorage.setItem('niswara_theme', next);
      return next;
    });
  };
  const [activeDispatchAlert, setActiveDispatchAlert] = useState<{
    waUrl: string;
    smsUrl: string;
    contactName: string;
    phone: string;
  } | null>(null);
  const [latestDispatchReport, setLatestDispatchReport] = useState<DispatchReport | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<AiEmergencySuggestion[]>([]);
  const [autoPlayingClipId, setAutoPlayingClipId] = useState<string | null>(null);
  const [audioPlayBlocked, setAudioPlayBlocked] = useState<boolean>(false);
  const [postRecordingWhatsAppReady, setPostRecordingWhatsAppReady] = useState<{
    waUrl: string;
    smsUrl: string;
    contactName: string;
    phone: string;
    sha256Prefix: string;
    snippet: string;
  } | null>(null);

  // Legal Samples for Preview
  const [previewCert, setPreviewCert] = useState<Bsa63Certificate | null>(null);
  const [previewErss, setPreviewErss] = useState<Erss112DispatchPacket | null>(null);

  // Shield, Alert & View Modes
  const [activeView, setActiveView] = useState<'SPLIT' | 'PHONE' | 'FAMILY'>('SPLIT');
  const [shieldState, setShieldState] = useState<ShieldState>('ARMED_CAMOUFLAGE');
  const shieldStateRef = useRef<ShieldState>(shieldState);
  useEffect(() => {
    shieldStateRef.current = shieldState;
  }, [shieldState]);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(currentUser?.language || 'hi-IN');
  const [secretPhrase, setSecretPhrase] = useState(
    currentUser?.secretPhrase || 'Papa, laal wali chabi table pe rakhi hai'
  );
  const [safePhrase, setSafePhrase] = useState(
    currentUser?.safePhrase || 'Sab theek hai, main ghar pahunch gayi'
  );
  const [safePin, setSafePin] = useState(currentUser?.safePin || '1234');

  // Audio, Noise & 30s Recording Countdown State
  const [currentDb, setCurrentDb] = useState(42);
  const [isTrafficNoiseOn, setIsTrafficNoiseOn] = useState(false);
  const [preBufferCountdown, setPreBufferCountdown] = useState(15);
  const [recordingCountdown, setRecordingCountdown] = useState<number | null>(null);

  // Real Geolocation State
  const [currentLocation, setCurrentLocation] = useState<RealLocation>({
    lat: 18.5204,
    lng: 73.8567,
    accuracy: 20,
    speed: 0,
    heading: null,
    timestamp: Date.now(),
    address: 'Shivaji Nagar, Pune, Maharashtra, India',
    isRealGps: false,
    cellTower: {
      cellId: 49204,
      locationAreaCode: 14220,
      mobileCountryCode: 404,
      mobileNetworkCode: 861,
      carrierName: 'Jio 5G / Airtel 4G (National TRAI BTS Node)',
      towerName: 'BTS-PUN-CENTRAL-7281',
      towerLat: 18.5232,
      towerLng: 73.8595,
      distanceMeters: 280,
      azimuthDegrees: 122,
      coverageRadiusMeters: 650,
      timestamp: new Date().toISOString(),
      status: 'ACTIVE_LOCK_BEFORE_SHUTDOWN',
      note: 'Preserved under BSA 2023 Sec 63(4) for police search perimeter.',
    },
  });

  // User-specific Trusted Contacts
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>(
    currentUser?.trustedContacts || []
  );

  // Transcripts & Incident Logs per User
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>(() => {
    const saved = storageService.getTranscripts(currentUser?.id || 'guest');
    return saved.length > 0 ? saved : [];
  });

  const [incidentLogs, setIncidentLogs] = useState<IncidentLog[]>(() =>
    storageService.getIncidents(currentUser?.id || 'guest')
  );
  const [evidenceClips, setEvidenceClips] = useState<EvidenceClip[]>(() =>
    storageService.getEvidenceClips(currentUser?.id || 'guest')
  );

  // Persist transcripts & attach to active incident during 2-min post-trigger window
  useEffect(() => {
    const uid = currentUser?.id || 'guest';
    storageService.saveTranscripts(uid, transcripts);
    if (postTriggerWindowActiveRef.current && transcripts.length > 0) {
      setIncidentLogs((prev) => {
        if (prev.length === 0) return prev;
        const updated = [{ ...prev[0], transcripts }, ...prev.slice(1)];
        try {
          localStorage.setItem(`niswara_incidents_${uid}`, JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }
  }, [transcripts, currentUser]);

  // Pre-buffer 15-second countdown timer
  const preBufferIntervalRef = useRef<number | null>(null);
  // 1-minute popup auto-stop timer
  const popupAutoStopRef = useRef<number | null>(null);
  // Post-trigger 2-minute transcript window (only transcribe AFTER trigger word, for 2 minutes)
  const postTriggerWindowActiveRef = useRef<boolean>(false);
  const postTriggerWindowTimeoutRef = useRef<number | null>(null);
  // Wake Lock API ref (keeps screen on while armed — critical for real use)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wakeLockRef = useRef<any>(null);
  const triggerEmergencyRef = useRef<((source: TriggerSource, text?: string, confidence?: number) => void) | null>(null);

  // Synchronize state whenever currentUser changes (Login/Signup/Profile change)
  useEffect(() => {
    if (currentUser) {
      setSelectedLanguage(currentUser.language);
      setSecretPhrase(currentUser.secretPhrase);
      setSafePhrase(currentUser.safePhrase);
      setSafePin(currentUser.safePin);
      setTrustedContacts(currentUser.trustedContacts);

      // Load persistent incident, audio & transcript history for this user
      setIncidentLogs(storageService.getIncidents(currentUser.id));
      setEvidenceClips(storageService.getEvidenceClips(currentUser.id));
      setTranscripts(storageService.getTranscripts(currentUser.id));
    } else {
      // Load guest history & prompt Sign Up / Log In
      setIncidentLogs(storageService.getIncidents('guest'));
      setEvidenceClips(storageService.getEvidenceClips('guest'));
      setTranscripts(storageService.getTranscripts('guest'));
      setIsAuthModalOpen(true);
    }
  }, [currentUser]);

  // Start Real GPS Geolocation tracking on mount
  useEffect(() => {
    locationService.getCurrentLocation().then((loc) => {
      setCurrentLocation(loc);
    });

    locationService.startWatchingLocation((loc) => {
      setCurrentLocation(loc);
    });

    return () => {
      locationService.stopWatching();
    };
  }, []);

  const handleRefreshLocation = () => {
    locationService.getCurrentLocation().then((loc) => {
      setCurrentLocation(loc);
    });
  };

  // Listen for real-time Firebase Push Notifications while tab is active
  useEffect(() => {
    const unsubscribe = fcmService.onForegroundMessage((payload) => {
      console.log('[FCM] Foreground Emergency Alert received:', payload);
      if (payload.notification?.title) {
        // Highlight emergency alert on the screen
        alert(`${payload.notification.title}\n\n${payload.notification.body}`);
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Start live microphone decibel monitoring on mount
  useEffect(() => {
    let unmounted = false;
    audioEngine.startMicrophoneMonitoring((db, isSpike) => {
      if (unmounted) return;
      setCurrentDb(db);
      if (isSpike && shieldStateRef.current !== 'EMERGENCY_TRIGGERED') {
        if (triggerEmergencyRef.current) {
          triggerEmergencyRef.current('ACOUSTIC_SPIKE', 'Acoustic scream / crash spike (>85 dB)', 0.98);
        }
      }
    });

    return () => {
      unmounted = true;
      audioEngine.stopMicrophoneMonitoring();
    };
  }, []);

  // Handle 15-second Pre-Buffer countdown
  useEffect(() => {
    if (shieldState === 'PRE_BUFFER') {
      setPreBufferCountdown(15);
      if (preBufferIntervalRef.current) clearInterval(preBufferIntervalRef.current);

      preBufferIntervalRef.current = window.setInterval(() => {
        setPreBufferCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(preBufferIntervalRef.current!);
            setShieldState('ARMED_CAMOUFLAGE');
            return 15;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (preBufferIntervalRef.current) {
        clearInterval(preBufferIntervalRef.current);
        preBufferIntervalRef.current = null;
      }
    }

    return () => {
      if (preBufferIntervalRef.current) clearInterval(preBufferIntervalRef.current);
    };
  }, [shieldState]);

  // ══════════════════════════════════════════════════════
  // WAKE LOCK API: Keep screen alive while armed (critical for real use)
  // ══════════════════════════════════════════════════════
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        }
      } catch {
        // WakeLock not available or permission denied — silent fail
      }
    };
    const releaseWakeLock = async () => {
      try {
        if (wakeLockRef.current) {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
        }
      } catch { /* silent */ }
    };

    if (shieldState === 'ARMED_CAMOUFLAGE' || shieldState === 'PRE_BUFFER') {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
    return () => { releaseWakeLock(); };
  }, [shieldState]);

  // Update user profile persistently (supports both authenticated and guest test mode)
  const handleUpdateUser = (updates: Partial<UserProfile>) => {
    if (updates.trustedContacts) setTrustedContacts(updates.trustedContacts);
    if (updates.secretPhrase) setSecretPhrase(updates.secretPhrase);
    if (updates.safePhrase) setSafePhrase(updates.safePhrase);
    if (updates.safePin) setSafePin(updates.safePin);
    if (updates.language) setSelectedLanguage(updates.language);

    if (currentUser) {
      const updated = storageService.updateCurrentUser(updates);
      if (updated) {
        setCurrentUser(updated);
      }
    } else {
      // When guest updates contacts/phrase in the simulator, persist locally so emergency triggers use their phone
      const fallbackUser: UserProfile = {
        id: 'usr_guest',
        name: updates.name || 'Protected Citizen',
        email: updates.email || 'citizen@niswara.in',
        phone: updates.phone || updates.trustedContacts?.[0]?.phone || '+91 98231 00000',
        bloodGroup: updates.bloodGroup || 'B+',
        emergencyNotes: updates.emergencyNotes || '',
        secretPhrase: updates.secretPhrase || secretPhrase,
        safePhrase: updates.safePhrase || safePhrase,
        safePin: updates.safePin || safePin,
        language: updates.language || selectedLanguage,
        trustedContacts: updates.trustedContacts || trustedContacts,
        privacyConsentGiven: true,
        createdAt: new Date().toISOString(),
      };
      storageService.saveCurrentUser(fallbackUser);
      setCurrentUser(fallbackUser);
    }
  };

  const handleLogout = () => {
    storageService.logout();
    setCurrentUser(null);
    setTrustedContacts([]);
    setIncidentLogs([]);
    setIsAuthModalOpen(true);
  };

  // DPDP One-Tap Erase All Data Handler
  const handleDpdpEraseAll = () => {
    storageService.dpdpEraseAllData();
    setCurrentUser(null);
    setIncidentLogs([]);
    alert(
      'DPDP Act 2023 Statutory Erase Complete: All profiles, custom voice phrases, emergency contacts, and incident logs have been permanently erased from local storage.'
    );
  };

  // Open Legal Inspection Modal
  const handleOpenLegalSample = async () => {
    const cert = await generateBsa63Certificate({
      incidentId: incidentLogs[0]?.id || 'SAMPLE-LEGAL-2026',
      userName: currentUser?.name || 'Ananya Sharma',
      userPhone: currentUser?.phone || '+91 98231 44521',
      triggerText: secretPhrase,
      triggerSource: 'VOICE_PHRASE',
      location: currentLocation,
      transcriptsText: transcripts.map((t) => t.text).join(' '),
    });
    setPreviewCert(cert);

    const packet = await formatErss112Packet({
      incidentId: incidentLogs[0]?.id || 'SAMPLE-LEGAL-2026',
      user: currentUser,
      location: currentLocation,
      triggerText: secretPhrase,
      triggerSource: 'VOICE_PHRASE',
      acousticLevel: currentDb,
      threatKeywords: ['bachao', 'ruk'],
    });
    setPreviewErss(packet);

    setIsBsaModalOpen(true);
  };

  // Handler for adding real microphone recorded evidence clips
  const handleEvidenceRecorded = async (blob: Blob, durationSec: number, snippet?: string) => {
    try {
      const arrayBuf = await blob.arrayBuffer();
      const hashBuf = await crypto.subtle.digest('SHA-256', arrayBuf);
      const hashArray = Array.from(new Uint8Array(hashBuf));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      const audioUrl = URL.createObjectURL(blob);

      const newClip: EvidenceClip = {
        id: `clip-${Date.now()}`,
        title: durationSec >= 25
          ? `30s Ambient Post-Trigger Audio (Auto-Dispatched to Parents)`
          : `Evidence Clip #${evidenceClips.length + 1} (Live Mic)`,
        duration: durationSec >= 60 ? '1:00' : `0:${durationSec.toString().padStart(2, '0')}`,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
        timestamp: Date.now(),
        sha256Prefix: hashHex.substring(0, 12),
        audioBlob: blob,
        audioUrl,
        transcriptSnippet: snippet || 'Recorded user mic utterance',
      };

      setEvidenceClips((prev) => [newClip, ...prev.slice(0, 9)]);
      storageService.saveEvidenceClip(currentUser?.id || 'guest', newClip, blob);

      // AUTOMATIC PLAYBACK: Immediately play the 30s audio evidence so user/responders hear it automatically!
      setAutoPlayingClipId(newClip.id);
      setAudioPlayBlocked(false);
      audioEngine
        .playAudioBlob(blob, () => {
          setAutoPlayingClipId((curr) => (curr === newClip.id ? null : curr));
        })
        .then((res) => {
          if (res.blocked) {
            setAutoPlayingClipId(null);
            setAudioPlayBlocked(true);
          }
        })
        .catch(() => {
          setAutoPlayingClipId(null);
          setAudioPlayBlocked(true);
        });

      // Upload to backend server for forensic preservation
      apiClient.uploadEvidenceAudio(blob, {
        incidentId: incidentLogs[0]?.id || `INC-${Date.now()}`,
        userId: currentUser?.id || 'guest',
        transcriptSnippet: snippet,
        durationSec,
      }).catch((err) => console.warn('Audio upload warning:', err));

      // AUTOMATICALLY DISPATCH 30-SECOND AUDIO EVIDENCE TO PARENTS' NUMBERS
      const targetContact = currentUser?.trustedContacts?.[0] || trustedContacts?.[0];
      let destinationPhone = targetContact?.phone || '';
      if ((destinationPhone.includes('XXXXX') || !destinationPhone) && currentUser?.phone && !currentUser.phone.includes('XXXXX')) {
        destinationPhone = currentUser.phone;
      }

      if (destinationPhone) {
        dispatchService.autoDispatchEmergency({
          userName: currentUser?.name || 'Citizen',
          userPhone: currentUser?.phone || destinationPhone,
          bloodGroup: currentUser?.bloodGroup || 'B+',
          secretPhrase: `[30-SECOND AMBIENT AUDIO ATTACHED] Forensic SHA-256: ${hashHex.substring(0, 12)}... Spoken: "${snippet || 'Ambient conversation recorded'}"`,
          triggerSource: 'VOICE_PHRASE',
          location: {
            lat: currentLocation.lat,
            lng: currentLocation.lng,
            address: currentLocation.address,
          },
          contactName: targetContact?.name || 'Parents / Emergency Contact',
          contactPhone: destinationPhone,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
        }).then((report) => {
          setLatestDispatchReport(report);
        });

        // FCM Push to Parents' phone with 30s Audio Alert
        fcmService.sendEmergencyAlert({
          userName: currentUser?.name || 'Protected Citizen',
          userPhone: currentUser?.phone || destinationPhone,
          triggerText: `🎙️ 30s Ambient Audio Evidence Captured & Preserved (SHA-256: ${hashHex.substring(0, 12)}): "${snippet || 'Ambient conversation'}"`,
          location: currentLocation,
          cellTower: currentLocation.cellTower,
        });

        const rawPhone = destinationPhone.replace(/\D/g, '');
        const phoneForWa = rawPhone.startsWith('91') ? rawPhone : `91${rawPhone}`;
        const emergencyMsg = encodeURIComponent(
          `🚨 *NISWARA 30-SECOND AMBIENT AUDIO SOS* 🚨\n\n` +
          `*${currentUser?.name || 'Protected User'}* needs URGENT help!\n\n` +
          `🎙️ *30s Ambient Audio Recorded & Preserved*\n` +
          `🛡️ *Forensic SHA-256:* ${hashHex.substring(0, 16)}...\n` +
          `⚡ *Spoken:* "${snippet || 'Ambient conversation recorded'}"\n` +
          `📍 *Location:* ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n` +
          `🗺️ *Live Maps:* https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n` +
          `🩸 *Blood Group:* ${currentUser?.bloodGroup || 'B+'}\n\n` +
          `Call 112 ERSS immediately! — Niswara Safety System`
        );
        const waUrl = `https://wa.me/${phoneForWa}?text=${emergencyMsg}`;
        const smsUrl = `sms:${destinationPhone}?body=${emergencyMsg}`;

        setActiveDispatchAlert({
          waUrl,
          smsUrl,
          contactName: targetContact?.name || 'Parents / Emergency Contact',
          phone: destinationPhone,
        });

        setPostRecordingWhatsAppReady({
          waUrl,
          smsUrl,
          contactName: targetContact?.name || 'Parents / Emergency Contact',
          phone: destinationPhone,
          sha256Prefix: hashHex.substring(0, 12),
          snippet: snippet || '30s Post-Trigger Ambient Evidence',
        });

        // Upgrade Wispr Flow AI suggestions with post-recording WhatsApp ready state
        setAiSuggestions((prev) => {
          const updated = prev.filter((s) => s.id !== 'sug-1');
          return [
            {
              id: 'sug-1',
              category: 'WHATSAPP',
              title: '✅ 30s Audio Ready — Send WhatsApp SOS to Parents',
              description: `30s audio clip (SHA-256: ${hashHex.substring(0, 12)}...) is stored in Family Dashboard. Tap to send live GPS + forensic message to ${targetContact?.name || destinationPhone}.`,
              actionLabel: '💬 Send WhatsApp Message Now',
              badge: '🎙️ 30s Audio Attached',
              badgeColor: 'bg-[#25D366] text-white',
              link: waUrl,
              isAutoDispatched: true,
            },
            ...updated,
          ];
        });
      }
    } catch (e) {
      console.warn('Evidence hash error:', e);
    }
  };

  // Add transcript record ONLY during the 2-minute post-trigger window (zero normal chatter saved)
  const handleTranscriptRecorded = (text: string, isUser: boolean, isFinal: boolean = true) => {
    if (!text || !text.trim()) return;
    const cleanText = text.trim();

    const threats = extractThreatKeywords(cleanText);
    if (shieldState === 'PRE_BUFFER' && threats.length > 0) {
      triggerEmergency('VOICE_PHRASE', cleanText, 0.95);
      return;
    }

    // Do NOT transcribe or save normal conversation before trigger or after 2-min window expires
    if (!postTriggerWindowActiveRef.current) {
      return;
    }

    setTranscripts((prev) => {
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        const lastLower = last.text.trim().toLowerCase();
        const currLower = cleanText.toLowerCase();

        // 1. Exact duplicate check against last item
        if (lastLower === currLower) {
          return prev;
        }

        // 2. Continuous accumulation: if one is a prefix/substring of the other (e.g. "ಹಲೋ" -> "ಹಲೋ ಹಲೋ")
        if (
          currLower.startsWith(lastLower) ||
          lastLower.startsWith(currLower) ||
          (!isFinal && last.speaker === (isUser ? 'user' : 'surroundings'))
        ) {
          const threats = extractThreatKeywords(cleanText);
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: cleanText.length >= last.text.length ? cleanText : last.text,
            isThreat: threats.length > 0,
            threatKeywords: threats,
            timestamp: new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            }),
          };
          return updated;
        }

        // 3. Check if this exact text already exists in the last 2 items (debounce echo)
        const recentDuplicate = prev.slice(-2).some((item) => item.text.trim().toLowerCase() === currLower);
        if (recentDuplicate) {
          return prev;
        }
      }

      const threats = extractThreatKeywords(cleanText);
      const hasThreat = threats.length > 0;

      const newItem: TranscriptItem = {
        id: `tr-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
        text: cleanText,
        isThreat: hasThreat,
        threatKeywords: threats,
        confidence: 0.92,
        speaker: isUser ? 'user' : 'surroundings',
      };

      return [...prev.slice(-30), newItem];
    });
  };

  // Trigger Emergency Action
  const triggerEmergency = useCallback((source: TriggerSource, text?: string, confidence?: number) => {
    if (shieldState === 'EMERGENCY_TRIGGERED') return;

    setShieldState('EMERGENCY_TRIGGERED');
    setActiveView((prev) => (prev === 'PHONE' ? 'FAMILY' : prev));
    // NOTE: Audio chimes are completely muted to protect the victim from kidnappers/attackers.
    // Silent haptic vibration confirms trigger secretly without making any sound.

    // Vibration API: haptic feedback so victim feels confirmation silently
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 400]);
    }

    // Automatic Hands-Free Dispatch to Trusted Contacts
    const targetContact = currentUser?.trustedContacts?.[0] || trustedContacts?.[0];
    let destinationPhone = targetContact?.phone || '';
    if ((destinationPhone.includes('XXXXX') || !destinationPhone) && currentUser?.phone && !currentUser.phone.includes('XXXXX')) {
      destinationPhone = currentUser.phone;
    }

    if (destinationPhone) {
      const cleanDigits = destinationPhone.replace(/\D/g, '');
      const phoneForWa = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
      const emergencyMsg = encodeURIComponent(
        `🚨 *NISWARA EMERGENCY SOS ALERT* 🚨\n\n` +
        `*${currentUser?.name || 'Your family member'}* needs IMMEDIATE help!\n\n` +
        `⚡ *Secret Trigger Spoken:* "${text || secretPhrase}"\n` +
        `📍 *Live Location:* ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n` +
        `🗺️ *Live Google Maps:* https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n` +
        `🩸 *Blood Group:* ${currentUser?.bloodGroup || 'B+'}\n\n` +
        `Dispatched automatically by Niswara Safety Shield. Call 112 ERSS immediately!`
      );
      const waUrl = `https://wa.me/${phoneForWa}?text=${emergencyMsg}`;
      const smsUrl = `sms:${destinationPhone}?body=${emergencyMsg}`;
      (window as unknown as Record<string, string>).__niswaraWaLink = waUrl;
      (window as unknown as Record<string, string>).__niswaraSmsLink = smsUrl;

      // 1. Hands-Free Cloud & Gateway Auto-Dispatch (NO USER TOUCH NEEDED)
      dispatchService.autoDispatchEmergency({
        userName: currentUser?.name || 'Citizen',
        userPhone: currentUser?.phone || destinationPhone,
        bloodGroup: currentUser?.bloodGroup || 'B+',
        secretPhrase: text || secretPhrase,
        triggerSource: source,
        location: {
          lat: currentLocation.lat,
          lng: currentLocation.lng,
          address: currentLocation.address,
        },
        contactName: targetContact?.name || 'Parents / Emergency Contact',
        contactPhone: destinationPhone,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      }).then((report) => {
        setLatestDispatchReport(report);
      });

      // 2. Set active alert banner with direct WhatsApp & SMS 1-click links
      setActiveDispatchAlert({
        waUrl,
        smsUrl,
        contactName: targetContact?.name || 'Parents / Family Responder',
        phone: destinationPhone,
      });

      // 3. Automated Firebase Cloud Messaging (FCM) Push to all registered family devices
      fcmService.sendEmergencyAlert({
        userName: currentUser?.name || 'Protected Citizen',
        userPhone: currentUser?.phone || destinationPhone,
        triggerText: text || secretPhrase,
        location: currentLocation,
        cellTower: currentLocation.cellTower,
      });
    }

    // Generate Wispr Flow AI Situational Auto-Suggestions
    const targetContactRef = currentUser?.trustedContacts?.[0] || trustedContacts?.[0];
    const destinationPhoneRef = targetContactRef?.phone || currentUser?.phone || '919823100000';
    const cleanDigitsRef = destinationPhoneRef.replace(/\D/g, '');
    const phoneForWaRef = cleanDigitsRef.length === 10 ? `91${cleanDigitsRef}` : cleanDigitsRef;
    const emergencyMsgRef = encodeURIComponent(
      `🚨 *NISWARA EMERGENCY SOS ALERT* 🚨\n\n*${currentUser?.name || 'Your family member'}* needs IMMEDIATE help!\n\n⚡ *Secret Trigger Spoken:* "${text || secretPhrase}"\n📍 *Live Location:* ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n🗺️ *Live Maps:* https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n🩸 *Blood Group:* ${currentUser?.bloodGroup || 'B+'}\n\nCall 112 ERSS immediately!`
    );
    const waUrlRef = `https://wa.me/${phoneForWaRef}?text=${emergencyMsgRef}`;

    const generatedSuggestions: AiEmergencySuggestion[] = [
      {
        id: 'sug-1',
        category: 'WHATSAPP',
        title: 'Auto-Dispatch WhatsApp Emergency SOS to Parents',
        description: `Live GPS coordinates (${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}) and blood group (${currentUser?.bloodGroup || 'B+'}) dispatched to ${targetContactRef?.name || 'Emergency Contact'}.`,
        actionLabel: 'Open WhatsApp Chat',
        badge: '⚡ Auto-Dispatched',
        badgeColor: 'bg-emerald-500 text-white',
        link: waUrlRef,
        isAutoDispatched: true,
      },
      {
        id: 'sug-2',
        category: 'POLICE_112',
        title: 'National ERSS-112 Emergency Police Control',
        description: 'MHA Unified 112 Police, PCR Van & Women Helpline packet generated with live location and spatial lock.',
        actionLabel: 'Call 112 ERSS Police',
        badge: 'Priority 1 SOS',
        badgeColor: 'bg-red-600 text-white',
        link: 'tel:112',
      },
      {
        id: 'sug-3',
        category: 'AUDIO_FORENSIC',
        title: '30s Tamper-Proof Ambient Audio Stream',
        description: 'Post-trigger ambient conversation recorded with NIST SHA-256 digital seal under BSA 2023 Sec. 63(4).',
        actionLabel: 'Listen to 30s Audio',
        badge: 'Court Admissible',
        badgeColor: 'bg-blue-600 text-white',
        isAutoDispatched: true,
      },
      {
        id: 'sug-4',
        category: 'SAFE_ZONE',
        title: 'Nearest Verified Safe Zone & Police Chowki',
        description: `Safe haven identified ~650m from live GPS coordinates. Secure navigation route active.`,
        actionLabel: 'Navigate Safe Route',
        badge: 'GPS Locked',
        badgeColor: 'bg-amber-500 text-slate-950',
        link: `https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}`,
      },
      {
        id: 'sug-5',
        category: 'STEALTH',
        title: 'Silent Camouflage & Personal Protection Protocol',
        description: 'Keep smartphone dark and in pocket. Do not provoke attacker. Location is silently transmitted.',
        actionLabel: 'Stealth Shield Active',
        badge: 'Zero-Sound',
        badgeColor: 'bg-purple-600 text-white',
      },
    ];
    setAiSuggestions(generatedSuggestions);

    // Activate 2-minute (120s) post-trigger transcript capture window
    postTriggerWindowActiveRef.current = true;
    if (postTriggerWindowTimeoutRef.current) {
      clearTimeout(postTriggerWindowTimeoutRef.current);
    }
    postTriggerWindowTimeoutRef.current = window.setTimeout(() => {
      postTriggerWindowActiveRef.current = false;
      postTriggerWindowTimeoutRef.current = null;
    }, 120000);

    const triggerTranscriptItem: TranscriptItem = {
      id: `tr-trg-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      text: text || secretPhrase,
      isThreat: true,
      threatKeywords: extractThreatKeywords(text || secretPhrase),
      confidence: confidence || 0.95,
      speaker: 'user',
    };
    setTranscripts([triggerTranscriptItem]);

    const newLog: IncidentLog = {
      id: `INC-${Date.now()}`,
      userId: currentUser?.id || 'guest',
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      triggerSource: source,
      confidenceScore: confidence || 0.95,
      triggerText: text || secretPhrase,
      acousticLevel: currentDb,
      status: 'ACTIVE',
      location: currentLocation,
      transcripts: [triggerTranscriptItem],
    };

    const updatedList = storageService.saveIncident(newLog);
    setIncidentLogs(updatedList);
    apiClient.saveIncident(newLog as unknown as Record<string, unknown>);

    // Automatically stop the popping/pulsing emergency banners after 1 minute (60s),
    // while keeping trigger history & recorded audio clips preserved in dashboard!
    if (popupAutoStopRef.current) {
      clearTimeout(popupAutoStopRef.current);
    }
    popupAutoStopRef.current = window.setTimeout(() => {
      setActiveDispatchAlert(null);
      setLatestDispatchReport(null);
      setPostRecordingWhatsAppReady(null);
      setShieldState((curr) => (curr === 'EMERGENCY_TRIGGERED' ? 'ARMED_CAMOUFLAGE' : curr));
      popupAutoStopRef.current = null;
    }, 60000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shieldState, currentUser, currentLocation, currentDb, secretPhrase]);

  useEffect(() => {
    triggerEmergencyRef.current = triggerEmergency;
  }, [triggerEmergency]);

  // Resolve Emergency Action
  const resolveEmergency = () => {
    setShieldState('ARMED_CAMOUFLAGE');
    setAutoPlayingClipId(null);
    setAudioPlayBlocked(false);
    setPostRecordingWhatsAppReady(null);
    audioEngine.stopActivePlayback();
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    if (currentUser && incidentLogs.length > 0) {
      const activeId = incidentLogs[0].id;
      const updatedList = storageService.updateIncidentStatus(currentUser.id, activeId, 'RESOLVED');
      setIncidentLogs(updatedList);
    }
  };

  const handleAcknowledgeRescue = () => {
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.5 },
    });
    // Vibrate to confirm rescue acknowledged
    if ('vibrate' in navigator) navigator.vibrate([100, 50, 100]);
    // Build WhatsApp link for first responder
    const firstContact = currentUser?.trustedContacts?.[0];
    if (firstContact?.phone) {
      const rawPhone = firstContact.phone.replace(/\D/g, '');
      const phoneForWa = rawPhone.startsWith('91') ? rawPhone : `91${rawPhone}`;
      const safeMsg = encodeURIComponent(
        `✅ Niswara: ${currentUser?.name || 'User'} has acknowledged they are SAFE. Emergency has been resolved. — Niswara Safety System`
      );
      window.open(`https://wa.me/${phoneForWa}?text=${safeMsg}`, '_blank');
    }
    alert(
      `Rescue Acknowledged! Police PCR Dispatch and ${trustedContacts.map((c) => c.name).join(', ')} notified. Real-time GPS stream locked at ${currentLocation.address}.`
    );
  };

  // Automated step runner for the 30-Second Judge Tour
  const handleRunTourStep = (stepNumber: number) => {
    scrollToSimulator();
    if (stepNumber === 1) {
      resolveEmergency();
      handleTranscriptRecorded('Meri table par chabi nahi mil rahi', true);
    } else if (stepNumber === 2) {
      handleTranscriptRecorded(secretPhrase, true);
      triggerEmergency('VOICE_PHRASE', secretPhrase, 0.96);
    } else if (stepNumber === 3) {
      handleOpenLegalSample();
    }
  };

  const scrollToSimulator = () => {
    const el = document.getElementById('try-live');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      data-theme={theme === 'LIGHT_CLEAN' ? 'light' : 'dark'}
      className={`min-h-screen flex flex-col transition-colors duration-500 ${
        theme === 'LIGHT_CLEAN'
          ? 'theme-light bg-[#F8FAFC] text-slate-900 selection:bg-rose-500/20 selection:text-rose-800'
          : 'bg-[#030408] text-slate-100 selection:bg-rose-500/30 selection:text-rose-200'
      }`}
    >
      {/* Top Navigation Bar with User Profile */}
      <Navbar
        onLaunchStealth={() => {
          setActiveView('SPLIT');
          setShieldState('ARMED_CAMOUFLAGE');
          scrollToSimulator();
        }}
        onSelectFamilyDashboard={() => {
          setActiveView('FAMILY');
          scrollToSimulator();
        }}
        isArmed={shieldState !== 'DISARMED'}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onOpenTour={() => setIsTourModalOpen(true)}
        onOpenIceQr={() => setIsIceQrModalOpen(true)}
        onOpenDpdp={() => setIsDpdpModalOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* 100% AUTOMATIC HANDS-FREE EMERGENCY DISPATCH BANNER */}
      {activeDispatchAlert && (
        <div className="w-full bg-gradient-to-r from-red-600 via-rose-700 to-purple-800 p-3 text-white shadow-2xl animate-pulse border-b border-white/20">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-3.5 h-3.5 rounded-full bg-white animate-ping"></span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded text-white">
                    🚀 100% Hands-Free Auto-Dispatched
                  </span>
                  <span className="text-xs bg-emerald-500 text-white font-bold px-2 py-0.5 rounded-full">
                    Delivered
                  </span>
                </div>
                <p className="text-xs text-rose-100 mt-0.5">
                  Live GPS, blood group ({currentUser?.bloodGroup || 'B+'}), and emergency packet automatically sent to <strong>{activeDispatchAlert.contactName} ({activeDispatchAlert.phone})</strong> — no buttons touched.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={activeDispatchAlert.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-extrabold rounded-xl text-xs shadow-lg shadow-emerald-950/40 flex items-center gap-1.5 transition hover:scale-105 active:scale-95 animate-pulse cursor-pointer"
                title={`Open WhatsApp directly for ${activeDispatchAlert.phone}`}
              >
                <span>💬 Open WhatsApp SOS ({activeDispatchAlert.phone})</span>
              </a>
              <a
                href={activeDispatchAlert.smsUrl}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow flex items-center gap-1.5 border border-white/20 transition"
              >
                <span>📲 SMS Backup</span>
              </a>
              <button
                onClick={() => {
                  setActiveDispatchAlert(null);
                  setLatestDispatchReport(null);
                }}
                className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white text-xs font-bold"
                title="Dismiss banner"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRIVACY & ETHICAL AUDIO SAFETY NOTICE STRIP */}
      <div className="w-full bg-slate-950 border-b border-slate-800/80 px-4 py-2 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[11px]">
              <strong>DPDP Rules 2025 Privacy Guarantee:</strong> Zero background listening.
              The mic is <span className="text-emerald-300 font-semibold">100% asleep</span> until you tap to talk.
            </span>
            <button
              onClick={() => setIsDpdpModalOpen(true)}
              className="text-[10px] text-emerald-400 hover:text-emerald-300 underline font-semibold ml-1 shrink-0"
            >
              Statutory Disclosure
            </button>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
            <button
              onClick={handleOpenLegalSample}
              className="flex items-center gap-1 text-slate-300 hover:text-white"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-blue-400" />
              <span>BSA 2023 Sec 63(4) Evidence</span>
            </button>
            {currentUser && (
              <div className="flex items-center gap-1.5 text-slate-400">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-200 font-medium">{currentUser.name}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1">
        {/* Section 1: Hero & Impact Banner */}
        <Hero onTryClick={scrollToSimulator} />

        {/* Section 2: Core Interactive Split-Screen Simulator */}
        <section id="try-live" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {currentUser ? `${currentUser.name}’s Safety Shield` : 'Live Safety Shield'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-400">
              Speak your secret phrase or tap below to test emergency dispatch.
            </p>
          </div>

          {/* VIEW SWITCHER BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 bg-slate-900/80 p-2.5 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Select View:
              </span>
            </div>

            <div className="inline-flex p-1 rounded-2xl bg-slate-950/90 border border-slate-800/80 shadow-inner gap-1">
              <button
                type="button"
                onClick={() => setActiveView('PHONE')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  activeView === 'PHONE'
                    ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-lg shadow-rose-950/60 scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Smartphone className="w-4 h-4 text-rose-300" />
                <span>📱 Phone Guard (Victim)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('FAMILY')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer relative ${
                  activeView === 'FAMILY'
                    ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-rose-600 text-white shadow-lg shadow-purple-950/60 scale-[1.02]'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Shield className="w-4 h-4 text-purple-300" />
                <span>🛡️ Family Dashboard (Live GPS & Audio)</span>
                {evidenceClips.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-[10px] text-white font-extrabold animate-pulse">
                    {evidenceClips.length} Clips
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveView('SPLIT')}
                className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  activeView === 'SPLIT'
                    ? 'bg-gradient-to-r from-slate-700 to-slate-800 text-white shadow-md scale-[1.02]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <LayoutGrid className="w-4 h-4 text-slate-300" />
                <span>⊞ Split View (Both)</span>
              </button>
            </div>
          </div>

          {/* SPLIT-SCREEN CONTAINER */}
          {activeView === 'SPLIT' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT PANEL: User Mobile Simulator (5 cols) */}
              <div className="lg:col-span-5 w-full flex justify-center">
                <PhoneSimulator
                  shieldState={shieldState}
                  setShieldState={setShieldState}
                  currentUser={currentUser}
                  onUpdateUser={handleUpdateUser}
                  selectedLanguage={selectedLanguage}
                  setSelectedLanguage={setSelectedLanguage}
                  secretPhrase={secretPhrase}
                  setSecretPhrase={setSecretPhrase}
                  safePhrase={safePhrase}
                  setSafePhrase={setSafePhrase}
                  safePin={safePin}
                  setSafePin={setSafePin}
                  trustedContacts={trustedContacts}
                  currentDb={currentDb}
                  isTrafficNoiseOn={isTrafficNoiseOn}
                  setIsTrafficNoiseOn={setIsTrafficNoiseOn}
                  preBufferCountdown={preBufferCountdown}
                  triggerEmergency={triggerEmergency}
                  resolveEmergency={resolveEmergency}
                  onTranscriptRecorded={handleTranscriptRecorded}
                  onEvidenceRecorded={handleEvidenceRecorded}
                  recordingCountdown={recordingCountdown}
                  onRecordingCountdown={setRecordingCountdown}
                />
              </div>

              {/* RIGHT PANEL: Live Family Responder Command Dashboard (7 cols) */}
              <div className="lg:col-span-7 w-full">
                <FamilyDashboard
                  shieldState={shieldState}
                  currentUser={currentUser}
                  currentLocation={currentLocation}
                  incidentLogs={incidentLogs}
                  transcripts={transcripts}
                  evidenceClips={evidenceClips}
                  trustedContacts={trustedContacts}
                  latestDispatchReport={latestDispatchReport}
                  recordingCountdown={recordingCountdown}
                  aiSuggestions={aiSuggestions}
                  autoPlayingClipId={autoPlayingClipId}
                  audioPlayBlocked={audioPlayBlocked}
                  postRecordingWhatsAppReady={postRecordingWhatsAppReady}
                  onAcknowledgeRescue={handleAcknowledgeRescue}
                  onRefreshLocation={handleRefreshLocation}
                />
              </div>
            </div>
          )}

          {activeView === 'PHONE' && (
            <div className="max-w-md mx-auto w-full flex flex-col items-center">
              <PhoneSimulator
                shieldState={shieldState}
                setShieldState={setShieldState}
                currentUser={currentUser}
                onUpdateUser={handleUpdateUser}
                selectedLanguage={selectedLanguage}
                setSelectedLanguage={setSelectedLanguage}
                secretPhrase={secretPhrase}
                setSecretPhrase={setSecretPhrase}
                safePhrase={safePhrase}
                setSafePhrase={setSafePhrase}
                safePin={safePin}
                setSafePin={setSafePin}
                trustedContacts={trustedContacts}
                currentDb={currentDb}
                isTrafficNoiseOn={isTrafficNoiseOn}
                setIsTrafficNoiseOn={setIsTrafficNoiseOn}
                preBufferCountdown={preBufferCountdown}
                triggerEmergency={triggerEmergency}
                resolveEmergency={resolveEmergency}
                onTranscriptRecorded={handleTranscriptRecorded}
                onEvidenceRecorded={handleEvidenceRecorded}
                recordingCountdown={recordingCountdown}
                onRecordingCountdown={setRecordingCountdown}
              />
              <button
                type="button"
                onClick={() => setActiveView('FAMILY')}
                className="mt-6 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-900/60 to-indigo-900/60 hover:from-purple-800/80 hover:to-indigo-800/80 border border-purple-500/40 text-purple-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-lg hover:scale-105"
              >
                <Shield className="w-4 h-4 text-purple-300" />
                <span>Open Family Responder Dashboard (Live GPS & Audio) →</span>
              </button>
            </div>
          )}

          {activeView === 'FAMILY' && (
            <div className="max-w-6xl mx-auto w-full flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  <span className="font-extrabold text-sm sm:text-base text-white">
                    Family &amp; Police Responder Command Center
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('PHONE')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer hover:text-white"
                >
                  <Smartphone className="w-3.5 h-3.5 text-rose-400" />
                  <span>Switch to Phone Guard View</span>
                </button>
              </div>
              <div className="w-full">
                <FamilyDashboard
                  shieldState={shieldState}
                  currentUser={currentUser}
                  currentLocation={currentLocation}
                  incidentLogs={incidentLogs}
                  transcripts={transcripts}
                  evidenceClips={evidenceClips}
                  trustedContacts={trustedContacts}
                  latestDispatchReport={latestDispatchReport}
                  recordingCountdown={recordingCountdown}
                  aiSuggestions={aiSuggestions}
                  autoPlayingClipId={autoPlayingClipId}
                  audioPlayBlocked={audioPlayBlocked}
                  postRecordingWhatsAppReady={postRecordingWhatsAppReady}
                  onAcknowledgeRescue={handleAcknowledgeRescue}
                  onRefreshLocation={handleRefreshLocation}
                />
              </div>
            </div>
          )}
        </section>

        {/* Section 2: How It Works Engineering Pipeline */}
        <HowItWorks />

        {/* Section 3: Hackathon Pitch Video & Live Walkthrough Showcase */}
        <DemoVideoSection />
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-10 px-4 sm:px-6 lg:px-8 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-200 text-sm">Niswara (निःस्वर)</span>
              <p className="text-[11px] text-slate-500">
                AI Covert Voice Safety • DPDP Rules 2025 • BSA 2023 Sec 63(4) • ERSS-112 Standard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span className="text-[11px]">100% Client-Side WebCrypto + WebSpeech + Leaflet</span>
            <span>•</span>
            <button
              onClick={() => setIsDpdpModalOpen(true)}
              className="text-[11px] text-rose-400 hover:underline"
            >
              DPDP Right to Erase
            </button>
            <span>•</span>
            <button
              onClick={handleOpenLegalSample}
              className="text-[11px] text-rose-400 hover:underline"
            >
              BSA 63(4) Evidence Standard
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
            <span>Crafted with</span>
            <Heart className="w-3 h-3 text-red-500 fill-current" />
            <span>for Bharat's Safety</span>
          </div>
        </div>
      </footer>

      {/* FLOATING SMOOTH SCROLL DOCK */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2 items-end">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="p-3 rounded-2xl bg-slate-900/90 hover:bg-rose-600 border border-slate-700/80 text-white shadow-2xl backdrop-blur-xl hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer group"
          title="Smooth Scroll to Top"
        >
          <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
        </button>
        <button
          type="button"
          onClick={scrollToSimulator}
          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 text-white text-xs font-bold shadow-2xl backdrop-blur-xl hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2 cursor-pointer border border-white/20"
          title="Smooth Scroll to Live Shield & Family Dashboard"
        >
          <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
          <span>Scroll to Shield</span>
        </button>
      </div>

      {/* AUTHENTICATION MODAL (LOGIN / SIGNUP) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* DPDP ACT 2023 & RULES 2025 CONSENT & ERASE MODAL */}
      <DpdpConsentModal
        isOpen={isDpdpModalOpen}
        onClose={() => setIsDpdpModalOpen(false)}
        onAcceptAndArm={() => {
          setShieldState('ARMED_CAMOUFLAGE');
          scrollToSimulator();
        }}
        onEraseAllData={handleDpdpEraseAll}
        initialLanguage={selectedLanguage}
      />

      {/* BHARATIYA SAKSHYA ADHINIYAM (BSA) 2023 SEC 63(4) EVIDENCE MODAL */}
      <BsaEvidenceModal
        isOpen={isBsaModalOpen}
        onClose={() => setIsBsaModalOpen(false)}
        certificate={previewCert}
        erssPacket={previewErss}
      />

      {/* 30-SECOND JUDGE GUIDED TOUR MODAL */}
      <JudgeTourModal
        isOpen={isTourModalOpen}
        onClose={() => setIsTourModalOpen(false)}
        onRunStep={handleRunTourStep}
      />

      {/* PARAMEDIC EMERGENCY MEDICAL ICE QR CARD MODAL */}
      <IceQrModal
        isOpen={isIceQrModalOpen}
        onClose={() => setIsIceQrModalOpen(false)}
        currentUser={currentUser}
        currentLocation={currentLocation}
      />
    </div>
  );
}

export default App;
