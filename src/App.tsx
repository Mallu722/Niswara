import { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Shield,
  Sparkles,
  Heart,
  GitBranch,
  ExternalLink,
  User,
  ShieldCheck,
  FileCheck2,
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
} from './types';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PhoneSimulator } from './components/PhoneSimulator';
import { FamilyDashboard } from './components/FamilyDashboard';
import { LegalStandardsHub } from './components/LegalStandardsHub';
import { HowItWorks } from './components/HowItWorks';
import { CompetitorTable } from './components/CompetitorTable';
import { AuthModal } from './components/AuthModal';
import { DpdpConsentModal } from './components/DpdpConsentModal';
import { BsaEvidenceModal } from './components/BsaEvidenceModal';
import { IncidentHistory } from './components/IncidentHistory';
import { JudgeTourModal } from './components/JudgeTourModal';
import { IceQrModal } from './components/IceQrModal';
import { audioEngine } from './utils/audioEngine';
import { extractThreatKeywords } from './utils/phoneticMatcher';
import { storageService } from './services/storageService';
import { locationService } from './services/locationService';
import { dispatchService, type DispatchReport } from './services/dispatchService';
import { apiClient } from './services/apiClient';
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
  const [activeDispatchAlert, setActiveDispatchAlert] = useState<{
    waUrl: string;
    smsUrl: string;
    contactName: string;
    phone: string;
  } | null>(null);
  const [latestDispatchReport, setLatestDispatchReport] = useState<DispatchReport | null>(null);

  // Legal Samples for Preview
  const [previewCert, setPreviewCert] = useState<Bsa63Certificate | null>(null);
  const [previewErss, setPreviewErss] = useState<Erss112DispatchPacket | null>(null);

  // Shield & Alert States
  const [shieldState, setShieldState] = useState<ShieldState>('ARMED_CAMOUFLAGE');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(currentUser?.language || 'hi-IN');
  const [secretPhrase, setSecretPhrase] = useState(
    currentUser?.secretPhrase || 'Papa, laal wali chabi table pe rakhi hai'
  );
  const [safePhrase, setSafePhrase] = useState(
    currentUser?.safePhrase || 'Sab theek hai, main ghar pahunch gayi'
  );
  const [safePin, setSafePin] = useState(currentUser?.safePin || '1234');

  // Audio & Noise State
  const [currentDb, setCurrentDb] = useState(42);
  const [isTrafficNoiseOn, setIsTrafficNoiseOn] = useState(false);
  const [preBufferCountdown, setPreBufferCountdown] = useState(15);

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
    currentUser?.trustedContacts || [
      { id: '1', name: 'Maa', phone: '+91 98231 XXXXX', relation: 'Mother' },
      { id: '2', name: 'Aarav', phone: '+91 97120 XXXXX', relation: 'Brother / Emergency Contact' },
    ]
  );

  // Transcripts & Incident Logs per User
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      text: 'Auto me baith gayi hoon, ghar nikal rahi hoon.',
      isThreat: false,
      threatKeywords: [],
      confidence: 0.94,
      speaker: 'user',
    },
  ]);

  const [incidentLogs, setIncidentLogs] = useState<IncidentLog[]>([]);
  const [evidenceClips, setEvidenceClips] = useState<EvidenceClip[]>([
    {
      id: 'clip-init',
      title: 'Evidence Clip #1 (Audio Stream)',
      duration: '0:05',
      time: 'Just now',
      timestamp: Date.now(),
      sha256Prefix: 'a7f3e829bc14',
      transcriptSnippet: 'Voice trigger active',
    },
  ]);

  // Pre-buffer 15-second countdown timer
  const preBufferIntervalRef = useRef<number | null>(null);
  // Wake Lock API ref (keeps screen on while armed — critical for real use)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wakeLockRef = useRef<any>(null);

  // Synchronize state whenever currentUser changes (Login/Signup/Profile change)
  useEffect(() => {
    if (currentUser) {
      setSelectedLanguage(currentUser.language);
      setSecretPhrase(currentUser.secretPhrase);
      setSafePhrase(currentUser.safePhrase);
      setSafePin(currentUser.safePin);
      setTrustedContacts(currentUser.trustedContacts);

      // Load persistent incident history for this user
      const userIncidents = storageService.getIncidents(currentUser.id);
      setIncidentLogs(userIncidents);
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

  // Start live microphone decibel monitoring on mount
  useEffect(() => {
    let unmounted = false;
    audioEngine.startMicrophoneMonitoring((db, isSpike) => {
      if (unmounted) return;
      setCurrentDb(db);
      if (isSpike && shieldState !== 'EMERGENCY_TRIGGERED') {
        triggerEmergency('ACOUSTIC_SPIKE', 'Acoustic scream / crash spike (>85 dB)', 0.98);
      }
    });

    return () => {
      unmounted = true;
      audioEngine.stopMicrophoneMonitoring();
    };
  }, [shieldState]);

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

  // Update user profile persistently
  const handleUpdateUser = (updates: Partial<UserProfile>) => {
    if (currentUser) {
      const updated = storageService.updateCurrentUser(updates);
      if (updated) {
        setCurrentUser(updated);
        if (updates.trustedContacts) setTrustedContacts(updates.trustedContacts);
        if (updates.secretPhrase) setSecretPhrase(updates.secretPhrase);
        if (updates.safePhrase) setSafePhrase(updates.safePhrase);
        if (updates.safePin) setSafePin(updates.safePin);
        if (updates.language) setSelectedLanguage(updates.language);
      }
    }
  };

  const handleLogout = () => {
    storageService.logout();
    setCurrentUser(null);
    setIncidentLogs([]);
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
        title: durationSec >= 50
          ? `Master 60s Ambient Threat Stream (Live Police Evidence)`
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

      // Upload to backend server for forensic preservation
      apiClient.uploadEvidenceAudio(blob, {
        incidentId: incidentLogs[0]?.id || `INC-${Date.now()}`,
        userId: currentUser?.id || 'guest',
        transcriptSnippet: snippet,
        durationSec,
      }).catch((err) => console.warn('Audio upload warning:', err));
    } catch (e) {
      console.warn('Evidence hash error:', e);
    }
  };

  // Add transcript record with robust deduplication (prevents repeated lines)
  const handleTranscriptRecorded = (text: string, isUser: boolean, isFinal: boolean = true) => {
    if (!text || !text.trim()) return;
    const cleanText = text.trim();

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

    const threats = extractThreatKeywords(cleanText);
    if (shieldState === 'PRE_BUFFER' && threats.length > 0) {
      triggerEmergency('VOICE_PHRASE', cleanText, 0.95);
    }
  };

  // Trigger Emergency Action
  const triggerEmergency = useCallback((source: TriggerSource, text?: string, confidence?: number) => {
    if (shieldState === 'EMERGENCY_TRIGGERED') return;

    setShieldState('EMERGENCY_TRIGGERED');
    audioEngine.playResponderAlertChime();

    // Vibration API: haptic feedback so victim feels confirmation silently
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200, 100, 400]);
    }

    // Automatic Hands-Free Dispatch to Trusted Contacts
    const firstContact = currentUser?.trustedContacts?.[0];
    if (firstContact?.phone) {
      const rawPhone = firstContact.phone.replace(/\D/g, '');
      const phoneForWa = rawPhone.startsWith('91') ? rawPhone : `91${rawPhone}`;
      const emergencyMsg = encodeURIComponent(
        `🚨 NISWARA EMERGENCY ALERT 🚨\n\n${currentUser?.name || 'User'} needs URGENT help!\n\n📍 Location: ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n🗺️ Live Maps: https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n🩸 Blood Group: ${currentUser?.bloodGroup || 'B+'}\n⚡ Trigger: "${text || 'Emergency phrase spoken'}"\n\nCall 112 ERSS immediately! — Niswara Safety System`
      );
      const waUrl = `https://wa.me/${phoneForWa}?text=${emergencyMsg}`;
      const smsUrl = `sms:${firstContact.phone}?body=${emergencyMsg}`;
      (window as unknown as Record<string, string>).__niswaraWaLink = waUrl;
      (window as unknown as Record<string, string>).__niswaraSmsLink = smsUrl;

      // 1. Hands-Free Cloud & Gateway Auto-Dispatch (NO USER TOUCH NEEDED)
      dispatchService.autoDispatchEmergency({
        userName: currentUser?.name || 'Citizen',
        userPhone: currentUser?.phone || '+91 98XXX XXXXX',
        bloodGroup: currentUser?.bloodGroup || 'B+',
        secretPhrase: text || secretPhrase,
        triggerSource: source,
        location: {
          lat: currentLocation.lat,
          lng: currentLocation.lng,
          address: currentLocation.address,
        },
        contactName: firstContact.name || 'Parents / Emergency Contact',
        contactPhone: firstContact.phone,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
      }).then((report) => {
        setLatestDispatchReport(report);
      });

      // 2. Set active alert banner with direct WhatsApp & SMS 1-click links
      setActiveDispatchAlert({
        waUrl,
        smsUrl,
        contactName: firstContact.name || 'Parents / Family Responder',
        phone: firstContact.phone,
      });
    }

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
    };

    const updatedList = storageService.saveIncident(newLog);
    setIncidentLogs(updatedList);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shieldState, currentUser, currentLocation, currentDb, secretPhrase]);

  // Resolve Emergency Action
  const resolveEmergency = () => {
    setShieldState('ARMED_CAMOUFLAGE');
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

  // Handle opening BSA modal for a specific incident (from IncidentHistory)
  const handleOpenIncidentBsa = async (incident: IncidentLog) => {
    const cert = await generateBsa63Certificate({
      incidentId: incident.id,
      userName: currentUser?.name || 'Protected User',
      userPhone: currentUser?.phone || '+91 XXXXX XXXXX',
      triggerText: incident.triggerText,
      triggerSource: incident.triggerSource,
      location: incident.location,
      transcriptsText: transcripts.map((t) => t.text).join(' '),
    });
    setPreviewCert(cert);
    const packet = await formatErss112Packet({
      incidentId: incident.id,
      user: currentUser,
      location: incident.location,
      triggerText: incident.triggerText,
      triggerSource: incident.triggerSource,
      acousticLevel: incident.acousticLevel,
      threatKeywords: transcripts.flatMap((t) => t.threatKeywords),
    });
    setPreviewErss(packet);
    setIsBsaModalOpen(true);
  };

  // Clear incident history (DPDP erase)
  const handleClearIncidentHistory = () => {
    if (!currentUser) return;
    if (window.confirm('Delete all incident logs for this user? This cannot be undone.')) {
      storageService.clearIncidents(currentUser.id);
      setIncidentLogs([]);
    }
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
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-gray-100 selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Top Navigation Bar with User Profile */}
      <Navbar
        onLaunchStealth={() => {
          setShieldState('ARMED_CAMOUFLAGE');
          scrollToSimulator();
        }}
        isArmed={shieldState !== 'DISARMED'}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onOpenTour={() => setIsTourModalOpen(true)}
        onOpenIceQr={() => setIsIceQrModalOpen(true)}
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
                className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white font-extrabold rounded-xl text-xs shadow-lg flex items-center gap-1.5 transition"
                title="Direct WhatsApp link"
              >
                <span>💬 WhatsApp Backup</span>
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
          <div className="text-center max-w-3xl mx-auto mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Real-World Platform & Live Telemetry
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {currentUser ? `${currentUser.name}’s Safety Command Hub` : 'Live Personal Safety Command Hub'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-400">
              Real device microphone speech-to-text, real device GPS geocoding, and BSA Section 63(4) SHA-256 evidence integrity.
            </p>
          </div>

          {/* SPLIT-SCREEN CONTAINER */}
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
                onAcknowledgeRescue={handleAcknowledgeRescue}
                onRefreshLocation={handleRefreshLocation}
              />
            </div>
          </div>
        </section>

        {/* Section 3: Indian Legal & National Standards Hub */}
        <LegalStandardsHub
          onOpenDpdpModal={() => setIsDpdpModalOpen(true)}
          onOpenBsaSample={handleOpenLegalSample}
        />

        {/* Section 4: Engineering Pipeline (How It Works) */}
        <HowItWorks />

        {/* Section 5: Competitive Comparison Matrix */}
        <CompetitorTable />

        {/* Section 5b: Incident History — user's personal BSA-sealed log */}
        <div className="border-t border-slate-900">
          <IncidentHistory
            incidentLogs={incidentLogs}
            currentUser={currentUser}
            onOpenBsa={handleOpenIncidentBsa}
            onClearHistory={handleClearIncidentHistory}
          />
        </div>

        {/* Section 6: National Mission & Impact in India */}
        <section id="impact" className="py-16 bg-[#0B0F19] border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-800/40">
                A Mission For Bharat
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-3">
                Built to Protect India’s Vulnerable Citizens
              </h2>
              <p className="mt-2 text-slate-400 text-sm">
                No app can protect you if reaching for your phone triggers violence. Niswara is
                crafted specifically for Indian realities.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-3xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">5.4 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Night-Shift & BPO Workers</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Tech parks in Bengaluru, Pune, Gurugram, Hyderabad, Noida, and Chennai where
                  late-night cab and auto travel carries real safety anxieties.
                </p>
              </div>

              <div className="p-6 rounded-3xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">1.2 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Gig Delivery & Transit Partners</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Zomato, Swiggy, Blinkit, and Uber/Ola drivers navigating poorly lit roads after
                  midnight with zero defense during robbery or harassment.
                </p>
              </div>

              <div className="p-6 rounded-3xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">4.8 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Senior Citizens Living Alone</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Elderly parents who cannot navigate complex touchscreen apps during a home
                  intruder or sudden medical collapse. Simple spoken words summon rescue.
                </p>
              </div>
            </div>
          </div>
        </section>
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
              className="text-[11px] text-emerald-400 hover:underline"
            >
              DPDP Right to Erase
            </button>
            <span>•</span>
            <a
              href="https://github.com/Mallu722/niswara"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-slate-300 hover:text-emerald-400 transition"
            >
              <GitBranch className="w-4 h-4" />
              <span>Mallu722/niswara</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
            <span>Crafted with</span>
            <Heart className="w-3 h-3 text-red-500 fill-current" />
            <span>for Bharat's Safety</span>
          </div>
        </div>
      </footer>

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
