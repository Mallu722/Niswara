import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Phone,
  Volume2,
  CheckCircle2,
  Play,
  Pause,
  Flame,
  Clock,
  Car,
  User,
  FileCheck2,
  FileText,
  MessageCircle,
  MessageSquare,
  Send,
  Bell,
  Sparkles,
} from 'lucide-react';
import type { AiEmergencySuggestion, EvidenceClip, IncidentLog, RealLocation, ShieldState, TranscriptItem, TrustedContact, UserProfile } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { RealGpsMap } from './RealGpsMap';
import { BsaEvidenceModal } from './BsaEvidenceModal';
import { N8nSettingsModal } from './N8nSettingsModal';
import { generateBsa63Certificate, formatErss112Packet, type Bsa63Certificate, type Erss112DispatchPacket } from '../utils/cryptoLegalEngine';
import type { DispatchReport } from '../services/dispatchService';
import { fcmService } from '../services/fcmService';

interface FamilyDashboardProps {
  shieldState: ShieldState;
  currentUser: UserProfile | null;
  currentLocation: RealLocation;
  incidentLogs: IncidentLog[];
  transcripts: TranscriptItem[];
  evidenceClips: EvidenceClip[];
  trustedContacts: TrustedContact[];
  latestDispatchReport?: DispatchReport | null;
  recordingCountdown?: number | null;
  aiSuggestions?: AiEmergencySuggestion[];
  autoPlayingClipId?: string | null;
  audioPlayBlocked?: boolean;
  postRecordingWhatsAppReady?: {
    waUrl: string;
    smsUrl: string;
    contactName: string;
    phone: string;
    sha256Prefix: string;
    snippet: string;
  } | null;
  onAcknowledgeRescue: () => void;
  onRefreshLocation: () => void;
}

export const FamilyDashboard: React.FC<FamilyDashboardProps> = ({
  shieldState,
  currentUser,
  currentLocation,
  incidentLogs,
  transcripts,
  evidenceClips,
  trustedContacts,
  latestDispatchReport,
  recordingCountdown,
  autoPlayingClipId,
  audioPlayBlocked,
  postRecordingWhatsAppReady,
  onAcknowledgeRescue,
  onRefreshLocation,
}) => {
  const [isPlayingClip, setIsPlayingClip] = useState<string | null>(null);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showN8nModal, setShowN8nModal] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<IncidentLog | null>(null);
  const [currentCert, setCurrentCert] = useState<Bsa63Certificate | null>(null);
  const [currentErssPacket, setCurrentErssPacket] = useState<Erss112DispatchPacket | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const transcriptContainerRef = useRef<HTMLDivElement>(null);

  // FCM Real-Time Push Notification State
  const [isPushActive, setIsPushActive] = useState<boolean>(() => fcmService.isPushActive());
  const [isEnablingPush, setIsEnablingPush] = useState(false);
  const [isSendingTestPush, setIsSendingTestPush] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);

  const handleEnablePush = async () => {
    setIsEnablingPush(true);
    const result = await fcmService.requestPushPermission(currentUser?.id);
    setIsEnablingPush(false);
    if (result.success) {
      setIsPushActive(true);
      setPushStatusMessage('🎉 Push Notifications Armed! Your phone/browser is now linked as an emergency responder node.');
      setTimeout(() => setPushStatusMessage(null), 6000);
    } else {
      alert(result.error || 'Failed to enable push notifications');
    }
  };

  const handleTestPush = async () => {
    setIsSendingTestPush(true);
    const res = await fcmService.sendEmergencyAlert({
      userName: currentUser?.name || 'Protected User',
      userPhone: currentUser?.phone || '+91 98XXX XXXXX',
      triggerText: currentUser?.secretPhrase || 'Emergency covert phrase',
      location: currentLocation,
      cellTower: currentLocation.cellTower,
    });
    setIsSendingTestPush(false);
    if (res.success) {
      setPushStatusMessage(`🚨 Test Emergency Push dispatched to ${res.sentCount || 1} registered device(s)!`);
      setTimeout(() => setPushStatusMessage(null), 6000);
    } else {
      alert(res.message || 'Push alert dispatch failed');
    }
  };

  // Auto-scroll ONLY inside the transcript box (never scrolls the main webpage)
  useEffect(() => {
    const el = transcriptContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcripts]);

  // Sync visual play state with automatic post-recording audio playback
  useEffect(() => {
    if (autoPlayingClipId) {
      setIsPlayingClip(autoPlayingClipId);
    }
  }, [autoPlayingClipId]);

  const latestIncident = incidentLogs[0];
  const isEmergency = shieldState === 'EMERGENCY_TRIGGERED';

  const firstContact = trustedContacts[0];
  const targetPhoneForWa = firstContact?.phone ? firstContact.phone.replace(/[^0-9]/g, '') : '919823100000';
  const phoneForWaFormatted = targetPhoneForWa.length === 10 ? `91${targetPhoneForWa}` : targetPhoneForWa;
  const emergencyWaUrl = (window as unknown as Record<string, string>).__niswaraWaLink || `https://wa.me/${phoneForWaFormatted}?text=${encodeURIComponent(`🚨 NISWARA EMERGENCY SOS ALERT 🚨\n\n${currentUser?.name || 'Protected User'} needs IMMEDIATE help!\n\n📍 Location: ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n🗺️ Live Maps: https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n🩸 Blood Group: ${currentUser?.bloodGroup || 'B+'}\n\nCall 112 ERSS immediately!`)}`;

  // Compute live cryptographic certificate whenever emergency triggers
  useEffect(() => {
    const computeCerts = async () => {
      const allText = transcripts.map((t) => t.text).join(' ');
      const cert = await generateBsa63Certificate({
        incidentId: latestIncident?.id || 'INC-LIVE-2026',
        userName: currentUser?.name || 'Protected User',
        userPhone: currentUser?.phone || '+91 98XXX XXXXX',
        triggerText: latestIncident?.triggerText || currentUser?.secretPhrase || 'Emergency covert phrase',
        triggerSource: latestIncident?.triggerSource || 'VOICE_PHRASE',
        location: currentLocation,
        transcriptsText: allText,
      });
      setCurrentCert(cert);

      const packet = await formatErss112Packet({
        incidentId: latestIncident?.id || 'INC-LIVE-2026',
        user: currentUser,
        location: currentLocation,
        triggerText: latestIncident?.triggerText || currentUser?.secretPhrase || 'Emergency covert phrase',
        triggerSource: latestIncident?.triggerSource || 'VOICE_PHRASE',
        acousticLevel: latestIncident?.acousticLevel || 78,
        threatKeywords: transcripts.flatMap((t) => t.threatKeywords),
      });
      setCurrentErssPacket(packet);
    };

    computeCerts();
  }, [latestIncident, currentUser, currentLocation, transcripts]);

  const handlePlayClip = (clip: EvidenceClip) => {
    if (isPlayingClip === clip.id) {
      audioEngine.stopActivePlayback();
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
        activeAudioRef.current = null;
      }
      setIsPlayingClip(null);
    } else {
      audioEngine.stopActivePlayback();
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }

      setIsPlayingClip(clip.id);

      // Play via HTML5 Audio using the Object URL
      const audioUrl = clip.audioUrl || (clip.audioBlob ? URL.createObjectURL(clip.audioBlob) : '');
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = 1.0;
        activeAudioRef.current = audio;

        audio.onended = () => {
          setIsPlayingClip(null);
          activeAudioRef.current = null;
        };

        audio.onerror = () => {
          if (clip.audioBlob) {
            audioEngine.playAudioBlob(clip.audioBlob, () => setIsPlayingClip(null));
          } else {
            setIsPlayingClip(null);
            activeAudioRef.current = null;
          }
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            if (clip.audioBlob) {
              audioEngine.playAudioBlob(clip.audioBlob, () => setIsPlayingClip(null));
            } else {
              setIsPlayingClip(null);
              activeAudioRef.current = null;
            }
          });
        }
      } else if (clip.audioBlob) {
        audioEngine.playAudioBlob(clip.audioBlob, () => setIsPlayingClip(null));
      } else {
        setIsPlayingClip(null);
      }
    }
  };

  return (
    <div className="flex flex-col w-full h-full text-slate-100">
      {/* Dashboard Top Header */}
      <div className="w-full flex items-center justify-between px-4 py-3 bg-slate-900/90 border border-slate-800 rounded-2xl mb-4 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isEmergency ? 'bg-red-500 animate-ping' : 'bg-emerald-500'
            }`}
          ></span>
          <span className="font-bold text-slate-100 text-sm">
            {currentUser ? `${currentUser.name}’s Live Rescue Map` : 'Live Rescue Map'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* FCM Push Alert Quick Toggle */}
          {!isPushActive ? (
            <button
              onClick={handleEnablePush}
              disabled={isEnablingPush}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 text-xs font-medium transition cursor-pointer"
              title="Click to enable instant emergency push alerts on this device"
            >
              <Bell className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span>{isEnablingPush ? 'Arming...' : 'Enable Push Alert'}</span>
            </button>
          ) : (
            <button
              onClick={handleTestPush}
              disabled={isSendingTestPush}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 text-xs font-medium transition cursor-pointer"
              title="Push is active! Click to test alert"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Push Active</span>
              <span className="text-[10px] text-emerald-400 underline ml-0.5">(Test)</span>
            </button>
          )}

          {/* Quick Config Button */}
          <button
            onClick={() => setShowN8nModal(true)}
            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 px-2.5 py-1 rounded-xl transition"
            title="Configure WhatsApp & n8n webhook"
          >
            <MessageSquare className="w-3 h-3 text-slate-400" />
            <span className="hidden sm:inline">WhatsApp Setup</span>
          </button>
        </div>
      </div>

      {pushStatusMessage && (
        <div className="mb-4 p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-600/50 text-emerald-200 text-xs flex items-center gap-2 animate-fadeIn">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{pushStatusMessage}</span>
        </div>
      )}

      {/* AUTOMATED DISPATCH CONFIRMATION CARD (Zero-Touch) */}
      {latestDispatchReport && (
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-purple-950/40 border border-emerald-500/40 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  🚀 100% Hands-Free Auto-Dispatched
                </span>
                <span className="text-[10px] font-mono bg-emerald-900/60 text-emerald-300 border border-emerald-700/50 px-1.5 py-0.2 rounded">
                  {latestDispatchReport.receiptId}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Sent to <strong>{latestDispatchReport.recipientName} ({latestDispatchReport.recipientPhone})</strong> automatically via ERSS National Gateway without touching any button.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded-lg border border-emerald-500/30 font-medium">
              ✓ WhatsApp Auto
            </span>
            <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-1 rounded-lg border border-purple-500/30 font-medium">
              ✓ TRAI SMS
            </span>
          </div>
        </div>
      )}

      {/* EMERGENCY STATE vs STANDBY STATE BANNER */}
      {isEmergency ? (
        <div className="mb-4 p-4 rounded-3xl bg-gradient-to-r from-red-950/80 via-red-900/50 to-slate-900 border border-red-500/60 crimson-pulse shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-900/50 text-white animate-bounce">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-widest animate-pulse">
                    Live Covert SOS Active
                  </span>
                  <span className="text-xs text-red-300 font-mono">
                    {latestIncident?.timestamp || 'Just Now'}
                  </span>
                  <span className="text-[10px] bg-red-950 border border-red-800 text-red-200 px-1.5 py-0.2 rounded font-mono">
                    SHA-256 Sealed
                  </span>
                </div>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Emergency Stream Active — Victim Phone in Stealth Camouflage
                </h2>
                <p className="text-xs text-red-200/90">
                  Citizen: <span className="text-white font-semibold">{currentUser?.name || 'Protected User'}</span> •
                  ICE Blood Group: <span className="text-white font-semibold">{currentUser?.bloodGroup || 'B+'}</span> •
                  Trigger: <span className="font-semibold text-white">"{latestIncident?.triggerText || 'Covert Phrase'}"</span>
                </p>
              </div>
            </div>

            {/* Emergency Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href="tel:112"
                className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-red-900/40"
              >
                <Phone className="w-3.5 h-3.5 fill-current" />
                Call 112 ERSS
              </a>
              {/* WhatsApp & SMS Emergency Deep Links */}
              {(() => {
                const firstContact = trustedContacts[0];
                const targetPhone = firstContact?.phone ? firstContact.phone.replace(/[^0-9]/g, '') : '919823100000';
                const phoneForWa = targetPhone.length === 10 ? `91${targetPhone}` : targetPhone;
                const emergencyMsg = encodeURIComponent(
                  `🚨 NISWARA EMERGENCY ALERT 🚨\n\n${currentUser?.name || 'Protected User'} needs URGENT help!\n\n📍 Location: ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n🗺️ Live Maps: https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n🩸 Blood Group: ${currentUser?.bloodGroup || 'B+'}\n⚡ Trigger: "${latestIncident?.triggerText || 'Covert Emergency Phrase'}"\n\nCall 112 ERSS immediately! — Niswara Women Safety`
                );
                const fallbackWa = `https://wa.me/${phoneForWa}?text=${emergencyMsg}`;
                const fallbackSms = `sms:${firstContact?.phone || '+919823100000'}?body=${emergencyMsg}`;
                const waLink = (window as unknown as Record<string, string>).__niswaraWaLink || fallbackWa;
                const smsLink = (window as unknown as Record<string, string>).__niswaraSmsLink || fallbackSms;

                return (
                  <>
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-950/50"
                      title="Send WhatsApp Emergency Alert to Parents / Trusted Contact"
                    >
                      <MessageCircle className="w-3.5 h-3.5 fill-current" />
                      WhatsApp Family Alert
                    </a>
                    <a
                      href={smsLink}
                      className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-purple-950/50"
                      title="Send Instant SMS / Messenger Alert with Location to Family"
                    >
                      <Send className="w-3.5 h-3.5" />
                      SMS Messenger
                    </a>
                  </>
                );
              })()}
              <button
                onClick={() => setShowLegalModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl text-xs border border-slate-700 transition"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-red-400" />
                BSA &amp; 112 Dossier
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Calm Standby State Card */
        <div className="mb-4 p-4 rounded-3xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  Monitoring Shield Active — No Distress Detected
                </span>
                <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded">
                  DPDP Compliant
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Listening covertly on {currentUser?.name || 'user'}’s device in pocket • GPS Locked • ICE: {currentUser?.bloodGroup || 'B+'}
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Check-in: Real-time</span>
          </div>
        </div>
      )}

      {/* COMPACT EMERGENCY QUICK ACTION BAR (Replaces bulky 5-card grid) */}
      {isEmergency && (
        <div className="mb-3 px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-rose-500/40 shadow-lg animate-fade-in-up flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
            <span className="font-bold text-rose-300">Trigger Detected:</span>
            <span className="font-semibold text-white truncate max-w-[180px]">
              "{latestIncident?.triggerText || currentUser?.secretPhrase || 'Covert Phrase'}"
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <a
              href={emergencyWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-[11px] rounded-xl flex items-center gap-1.5 shadow transition hover:scale-105"
            >
              <MessageCircle className="w-3.5 h-3.5 fill-current" />
              <span>WhatsApp SOS</span>
            </a>
            <a
              href="tel:112"
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] rounded-xl flex items-center gap-1.5 shadow transition hover:scale-105"
            >
              <Phone className="w-3.5 h-3.5 fill-current" />
              <span>Call 112</span>
            </a>
            {evidenceClips[0] && (
              <button
                type="button"
                onClick={() => handlePlayClip(evidenceClips[0])}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] rounded-xl flex items-center gap-1.5 shadow transition hover:scale-105 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Audio</span>
              </button>
            )}
            <a
              href={`https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] rounded-xl flex items-center gap-1.5 shadow transition hover:scale-105"
            >
              <Car className="w-3.5 h-3.5" />
              <span>Safe Route</span>
            </a>
          </div>
        </div>
      )}

      {/* LAST TRIGGER HISTORY STRIP (Clickable to view full spoken transcript + audio + details) */}
      {!isEmergency && latestIncident && (
        <button
          type="button"
          onClick={() => setSelectedIncident(latestIncident)}
          className="w-full mb-3 px-3.5 py-2.5 rounded-2xl bg-slate-900/75 hover:bg-slate-900 border border-slate-800 hover:border-rose-500/40 flex flex-wrap items-center justify-between gap-2 text-xs transition cursor-pointer text-left shadow-sm"
          title="Click to view full details, spoken transcript, and recorded audio"
        >
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="font-semibold text-slate-300">Last Trigger:</span>
            <span className="font-bold text-white">"{latestIncident.triggerText}"</span>
            <span className="text-[10px] font-mono text-slate-400">({latestIncident.timestamp})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {incidentLogs.length} Saved {incidentLogs.length === 1 ? 'Event' : 'Events'}
            </span>
            <span className="text-[11px] font-bold text-rose-400 underline">
              View Details →
            </span>
          </div>
        </button>
      )}

      {/* DASHBOARD GRID: 2 COLUMNS (REAL GPS MAP + TRANSCRIPTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* LEFT COLUMN: REAL-WORLD LEAFLET GPS MAP (7 COLS) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="glass-panel rounded-3xl p-4 flex flex-col justify-between overflow-hidden">
            <div className="flex items-center justify-between z-10 mb-2">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-xs text-slate-200">
                  Real Device Geolocation & Live Street Map
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                <span className="text-slate-400">Accuracy:</span>
                <span className="font-mono text-emerald-300">±{currentLocation.accuracy}m</span>
              </div>
            </div>

            {/* REAL-WORLD LEAFLET GPS MAP COMPONENT */}
            <RealGpsMap
              location={currentLocation}
              isEmergency={isEmergency}
              onRefreshLocation={onRefreshLocation}
            />

            {/* Live Address & Emergency Dispatch Zone */}
            <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Current Geocoded Address</span>
                <span className="font-semibold text-slate-200 text-[11px] truncate block">
                  {currentLocation.address || 'Locating device...'}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">National ERSS-112 Coverage</span>
                <span className="font-semibold text-emerald-400 text-[11px]">
                  Police • Fire • Ambulance • 181 Women
                </span>
              </div>
            </div>

            {/* ANTI-PHONE SWITCH-OFF: Nearest Cellular Tower (BTS) Telemetry Card */}
            {currentLocation.cellTower && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-gradient-to-r from-purple-950/40 via-slate-900/80 to-slate-900 border border-purple-500/30 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">🗼</span>
                    <span className="font-bold text-purple-200 text-[11px]">
                      Nearest Cell Tower (Anti-Shutdown Protection)
                    </span>
                  </div>
                  <span className="text-[9px] font-mono bg-purple-900/60 text-purple-300 border border-purple-700/50 px-1.5 py-0.2 rounded">
                    LOCKED PING
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono mt-1 text-slate-300">
                  <div className="bg-slate-950/60 p-1 rounded border border-slate-800/60">
                    <span className="text-slate-500 block text-[9px]">CARRIER / TOWER</span>
                    <span className="text-purple-300 font-semibold truncate block">
                      {currentLocation.cellTower.carrierName.split(' ')[0]} ({currentLocation.cellTower.towerName})
                    </span>
                  </div>
                  <div className="bg-slate-950/60 p-1 rounded border border-slate-800/60">
                    <span className="text-slate-500 block text-[9px]">CELL ID & LAC</span>
                    <span className="text-amber-300 font-semibold block">
                      CID: {currentLocation.cellTower.cellId} | LAC: {currentLocation.cellTower.locationAreaCode}
                    </span>
                  </div>
                  <div className="bg-slate-950/60 p-1 rounded border border-slate-800/60">
                    <span className="text-slate-500 block text-[9px]">SEARCH RADIUS</span>
                    <span className="text-emerald-400 font-semibold block">
                      ~{currentLocation.cellTower.distanceMeters}m (Perimeter: 650m)
                    </span>
                  </div>
                </div>
                <p className="text-[9px] text-purple-200/80 mt-1.5 leading-tight">
                  🔒 <strong>Kidnapping Safeguard:</strong> Even if kidnappers power off this device, police (ERSS 112) can immediately coordinate CDR tower dumps using this Cell ID to trace the route.
                </p>
              </div>
            )}
          </div>

          {/* Live Audio Waveform & Rolling Evidence Clips with SHA-256 */}
          <div className="glass-panel rounded-3xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-xs text-slate-200">
                  Tamper-Proof Audio Stream (BSA Sec. 63(4) SHA-256)
                </span>
              </div>
              <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded">
                NIST FIPS 180-4
              </span>
            </div>

            {/* Frequency Visualizer Bars */}
            <div className="h-10 bg-slate-950 rounded-xl px-4 flex items-center justify-between gap-1 border border-slate-800">
              {Array.from({ length: 32 }).map((_, i) => {
                const height = isEmergency
                  ? Math.sin((i / 32) * Math.PI) * 80 + Math.random() * 20
                  : Math.max(8, Math.sin((i / 32) * Math.PI) * 25 + Math.random() * 10);
                return (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      isEmergency
                        ? 'bg-gradient-to-t from-red-600 to-amber-400'
                        : 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                    }`}
                    style={{ height: `${height}%` }}
                  ></div>
                );
              })}
            </div>

            {/* 30s Post-Trigger Ambient Recording Status Ticker */}
            {typeof recordingCountdown === 'number' && recordingCountdown > 0 ? (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-red-950 via-red-900/60 to-purple-950/80 border-2 border-red-500 shadow-xl animate-pulse text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-red-500 animate-ping"></span>
                  <div>
                    <span className="font-black text-red-200 text-xs uppercase tracking-wide block">
                      Recording 30-Second Ambient Audio Evidence
                    </span>
                    <span className="text-[10px] text-red-300">
                      Capturing what victim &amp; surroundings speak after trigger
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black font-mono text-white bg-red-900/80 px-2.5 py-0.5 rounded border border-red-500/60 inline-block shadow-inner">
                    00:{recordingCountdown.toString().padStart(2, '0')}
                  </div>
                  <span className="text-[9px] text-emerald-300 font-bold block mt-0.5">
                    ⚡ Auto-dispatches to Parents
                  </span>
                </div>
              </div>
            ) : isEmergency ? (
              <div className="flex items-center justify-between p-2 rounded-xl bg-red-950/40 border border-red-500/40 text-xs animate-fade-in-up">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                  <span className="font-bold text-red-200 text-[11px]">
                    {autoPlayingClipId
                      ? '🔊 Auto-Playing 30s Recorded Audio...'
                      : 'Ambient Audio Stream Stored & Ready'}
                  </span>
                </div>
                <span className="text-[10px] text-emerald-300/90 font-mono hidden sm:inline">
                  ✓ 30s Audio Evidence Saved to Dashboard
                </span>
              </div>
            ) : null}

            {/* POST-RECORDING WHATSAPP SENDING SUGGESTION BANNER */}
            {postRecordingWhatsAppReady && (
              <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900 to-teal-950/80 border border-emerald-500/60 shadow-xl animate-fade-in-up flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                    <span className="text-[11px] font-extrabold text-emerald-300 uppercase tracking-wide">
                      📲 30s Audio Recorded! Ready for WhatsApp Dispatch
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    SHA-256: <span className="font-mono text-emerald-400">{postRecordingWhatsAppReady.sha256Prefix}...</span> • Contact: <strong>{postRecordingWhatsAppReady.contactName}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={postRecordingWhatsAppReady.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white font-extrabold text-[11px] rounded-xl shadow-md flex items-center gap-1.5 transition hover:scale-105 active:scale-95"
                  >
                    <MessageCircle className="w-3.5 h-3.5 fill-current" />
                    <span>Send WhatsApp Now</span>
                  </a>
                  <a
                    href={postRecordingWhatsAppReady.smsUrl}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] rounded-xl border border-slate-700 transition"
                  >
                    SMS
                  </a>
                </div>
              </div>
            )}

            {/* FEATURED ACTIVE AUDIO EVIDENCE PLAYER */}
            {evidenceClips.length > 0 && (
              <div className="p-3 bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 border border-purple-500/40 rounded-2xl mb-2 shadow-lg flex flex-col gap-2">
                {audioPlayBlocked && (
                  <button
                    type="button"
                    onClick={() => handlePlayClip(evidenceClips[0])}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 animate-pulse cursor-pointer hover:bg-amber-500/30 transition"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                    <span>Browser muted autoplay — Tap here to hear 30s Audio</span>
                  </button>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePlayClip(evidenceClips[0])}
                      className="py-1.5 px-3 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer font-extrabold text-xs hover:scale-105 active:scale-95 animate-pulse"
                    >
                      {isPlayingClip === evidenceClips[0].id ? (
                        <>
                          <Pause className="w-4 h-4 fill-current" />
                          <span>Pause Audio</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" />
                          <span>▶️ Listen 30s Ambient Evidence</span>
                        </>
                      )}
                    </button>
                    <div className="truncate max-w-[170px]">
                      <span className="text-[11px] font-bold text-slate-100 block truncate">
                        {evidenceClips[0].title}
                      </span>
                      <span className="text-[9px] text-emerald-400 font-mono">
                        SHA-256: {evidenceClips[0].sha256Prefix}...
                      </span>
                    </div>
                  </div>
                  {/* WhatsApp button right on the top audio player */}
                  <a
                    href={emergencyWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 px-2.5 bg-[#25D366]/20 hover:bg-[#25D366] text-[#25D366] hover:text-white rounded-lg transition text-[10px] font-bold flex items-center gap-1 shadow-sm"
                    title="Send audio evidence to parents via WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5 fill-current" />
                    <span>WhatsApp</span>
                  </a>
                </div>
                {evidenceClips[0].audioUrl && (
                  <audio
                    controls
                    src={evidenceClips[0].audioUrl}
                    preload="auto"
                    className="w-full h-8 rounded-lg"
                  />
                )}
              </div>
            )}

            {/* Rolling Evidence Clips List */}
            <div className="space-y-1.5 mt-1 max-h-[170px] overflow-y-auto pr-1">
              {evidenceClips.length === 0 ? (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-slate-500 text-[11px]">
                  <span>Mic recorded audio clips will appear here with cryptographic SHA-256 seal.</span>
                </div>
              ) : (
                evidenceClips.map((clip) => (
                  <div
                    key={clip.id}
                    className="flex flex-col gap-1.5 p-2.5 bg-slate-900/90 border border-slate-800 rounded-2xl text-xs hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePlayClip(clip)}
                          className={`p-1.5 rounded-lg transition cursor-pointer ${
                            isPlayingClip === clip.id
                              ? 'bg-emerald-500 text-white animate-pulse'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                          title={isPlayingClip === clip.id ? 'Pause Audio' : 'Play Recorded Audio Evidence'}
                        >
                          {isPlayingClip === clip.id ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <div className="max-w-[200px]">
                          <span className="font-semibold text-slate-200 text-xs block truncate">{clip.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono block truncate">
                            {clip.time} ({clip.duration}) • SHA-256: <strong className="text-emerald-400">{clip.sha256Prefix}...</strong>
                          </span>
                          {clip.transcriptSnippet && (
                            <span className="text-[9px] text-slate-400 italic block truncate">
                              "{clip.transcriptSnippet}"
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Direct WhatsApp Evidence Dispatch for Parents */}
                        {(() => {
                          const firstContact = trustedContacts[0];
                          let destination = firstContact?.phone || '';
                          if ((destination.includes('XXXXX') || !destination) && currentUser?.phone && !currentUser.phone.includes('XXXXX')) {
                            destination = currentUser.phone;
                          }
                          const targetPhone = destination ? destination.replace(/[^0-9]/g, '') : '919823100000';
                          const phoneForWa = targetPhone.length === 10 ? `91${targetPhone}` : targetPhone;
                          const waMsg = encodeURIComponent(
                            `🚨 *NISWARA 30-SECOND AMBIENT AUDIO SOS* 🚨\n\nVictim: *${currentUser?.name || 'Protected User'}*\n\n🎙️ *30s Audio Evidence Captured:* "${clip.transcriptSnippet || 'Emergency ambient audio'}"\n⏱️ Duration: ${clip.duration}\n🛡️ Forensic SHA-256: ${clip.sha256Prefix}...\n📍 Location: ${currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`}\n🗺️ Google Maps: https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}\n🩸 Blood Group: ${currentUser?.bloodGroup || 'B+'}\n\nDispatched automatically to parents. Call 112 ERSS immediately!`
                          );
                          return (
                            <a
                              href={`https://wa.me/${phoneForWa}?text=${waMsg}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 px-2.5 bg-[#25D366]/20 hover:bg-[#25D366] text-[#25D366] hover:text-white rounded-lg transition text-[10px] font-bold flex items-center gap-1 shadow-sm"
                              title={`Send this 30s audio evidence to ${destination || 'parents'} via WhatsApp`}
                            >
                              <MessageCircle className="w-3.5 h-3.5 fill-current" />
                              <span>WhatsApp</span>
                            </a>
                          );
                        })()}
                        <button
                          onClick={() => setShowLegalModal(true)}
                          className="p-1.5 text-slate-400 hover:text-emerald-300 transition text-[10px] flex items-center gap-1 shrink-0"
                          title="View BSA Section 63(4) Certificate"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Certificate</span>
                        </button>
                      </div>
                    </div>

                    {/* Native Audio Scrubber for 100% reliable hardware playback */}
                    {clip.audioUrl && (
                      <div className="w-full pt-1">
                        <audio
                          controls
                          src={clip.audioUrl}
                          preload="auto"
                          className="w-full h-7 rounded-lg opacity-85 hover:opacity-100 transition"
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TRANSCRIPT & DISPATCH (5 COLS) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Real-time Bilingual Situational Transcript */}
          <div className="glass-panel rounded-3xl p-4 flex flex-col justify-between flex-1 min-h-[340px]">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <span className="font-semibold text-xs text-slate-200">
                  Live Situational Transcript Feed
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/60 text-red-300 border border-red-900/40">
                Threat Word Highlighting
              </span>
            </div>

            {/* Scrollable Feed */}
            <div
              ref={transcriptContainerRef}
              className="flex-1 overflow-y-auto space-y-2.5 my-3 pr-1 max-h-[300px]"
            >
              {transcripts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-8">
                  <Volume2 className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-xs">Silent until trigger phrase is spoken.</p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    Only post-trigger conversation (1–2 min) is transcribed and saved to History.
                  </p>
                </div>
              ) : (
                transcripts.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-xl text-xs border ${
                      item.isThreat
                        ? 'bg-red-950/40 border-red-800/60 text-red-100'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1 text-[10px]">
                      <span className="flex items-center gap-1 font-semibold text-slate-400">
                        <User className="w-2.5 h-2.5" />
                        {item.speaker === 'user' ? `${currentUser?.name || 'User'} (Mic)` : 'Surroundings'}
                      </span>
                      <span className="font-mono text-slate-500">{item.timestamp}</span>
                    </div>

                    <p className="leading-relaxed">
                      {item.text.split(' ').map((word, wIdx) => {
                        const cleanWord = word.toLowerCase().replace(/[^a-z0-9]/g, '');
                        const isDistress = item.threatKeywords.some((kw) =>
                          kw.toLowerCase().includes(cleanWord)
                        );
                        return isDistress ? (
                          <span
                            key={wIdx}
                            className="bg-red-600 text-white font-bold px-1 rounded mx-0.5"
                          >
                            {word}{' '}
                          </span>
                        ) : (
                          `${word} `
                        );
                      })}
                    </p>

                    {item.threatKeywords.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.threatKeywords.map((kw, kIdx) => (
                          <span
                            key={kIdx}
                            className="text-[9px] font-bold bg-red-900/60 text-red-200 border border-red-700/60 px-1.5 py-0.2 rounded"
                          >
                            ⚠️ Threat Keyword: "{kw}"
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
              <span>Bhashini Vernacular NLP</span>
              <span className="text-emerald-400">Latency: &lt; 850ms</span>
            </div>
          </div>

          {/* Responder Quick Dispatch Card */}
          <div className="glass-panel rounded-3xl p-4 flex flex-col gap-3">
            <h4 className="font-semibold text-xs text-slate-200">National ERSS-112 Dispatch Hub</h4>
            <div className="space-y-2">
              <a
                href="tel:112"
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-900/40 transition"
              >
                <Phone className="w-4 h-4 fill-current" />
                Dispatch 112 ERSS Police & PCR Van
              </a>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setShowLegalModal(true)}
                  className="py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <FileCheck2 className="w-3.5 h-3.5 text-blue-400" />
                  BSA Court Dossier
                </button>
                <button
                  onClick={onAcknowledgeRescue}
                  className="py-2 bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Acknowledge Rescue
                </button>
              </div>
            </div>

            {/* Caller In-Case-of-Emergency (ICE) Details */}
            <div className="mt-1 pt-2 border-t border-slate-800 text-[10px] space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold text-slate-300">ICE Medical Profile:</span>
                <span className="text-red-400 font-bold">{currentUser?.bloodGroup || 'B+'}</span>
              </div>
              <p className="text-slate-500 truncate">{currentUser?.emergencyNotes || 'No allergies recorded'}</p>
              <div className="text-slate-400 text-[10px] flex items-center justify-between pt-1 border-t border-slate-800/60">
                <span>Responders: {trustedContacts.map((c) => c.name).join(', ') || 'Family'}</span>
                <span className="text-emerald-400">SMS Ready</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BSA 2023 SECTION 63(4) EVIDENCE & ERSS-112 MODAL */}
      <BsaEvidenceModal
        isOpen={showLegalModal}
        onClose={() => setShowLegalModal(false)}
        certificate={currentCert}
        erssPacket={currentErssPacket}
      />

      {/* n8n AUTOMATED WHATSAPP DISPATCH MODAL */}
      <N8nSettingsModal
        isOpen={showN8nModal}
        onClose={() => setShowN8nModal(false)}
      />

      {/* LAST TRIGGER FULL DETAILS MODAL (Spoken words + Audio recording + Location) */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 sm:p-6 max-w-lg w-full text-slate-100 shadow-2xl animate-fade-in-up my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-rose-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">Last Trigger Full Details</h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {selectedIncident.timestamp} • {selectedIncident.triggerSource} • {Math.round(selectedIncident.confidenceScore * 100)}% Match
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="text-slate-400 hover:text-white text-lg w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-800 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Trigger Phrase */}
              <div className="p-3 rounded-2xl bg-rose-950/30 border border-rose-500/30">
                <span className="text-[10px] uppercase tracking-wider text-rose-300 font-bold block">
                  Secret Trigger Spoken
                </span>
                <p className="text-sm font-bold text-white mt-0.5">
                  "{selectedIncident.triggerText}"
                </p>
                <span className="text-[10px] text-slate-400 block mt-1">
                  Acoustic Level: {selectedIncident.acousticLevel} dB • Location: {selectedIncident.location?.address || `${selectedIncident.location?.lat?.toFixed(5)}, ${selectedIncident.location?.lng?.toFixed(5)}`}
                </span>
              </div>

              {/* What Was Spoken (Transcripts) */}
              <div>
                <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                  🎙️ What Was Spoken (Conversation Log)
                </span>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 bg-slate-950/70 p-2.5 rounded-2xl border border-slate-800">
                  {(() => {
                    const logItems = (selectedIncident.transcripts && selectedIncident.transcripts.length > 0)
                      ? selectedIncident.transcripts
                      : transcripts;
                    return logItems.length === 0 ? (
                      <p className="text-slate-500 text-[11px] italic">
                        Trigger spoken: "{selectedIncident.triggerText}"
                      </p>
                    ) : (
                      logItems.slice(-10).map((t) => (
                        <div key={t.id} className="text-[11px] text-slate-300 border-b border-slate-800/60 pb-1 last:border-none">
                          <span className="font-mono text-[9px] text-slate-500 mr-1.5">[{t.timestamp}]</span>
                          <span className={t.isThreat ? 'text-rose-300 font-semibold' : 'text-slate-200'}>
                            "{t.text}"
                          </span>
                        </div>
                      ))
                    );
                  })()}
                </div>
              </div>

              {/* Automated Real Microphone Audio & Video Evidence Player */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    🎬 Recorded Surrounding Audio &amp; Evidence
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {evidenceClips.length > 0 ? `${evidenceClips.length} Real Recording${evidenceClips.length > 1 ? 's' : ''} Saved` : 'No Recording Yet'}
                  </span>
                </div>

                {typeof recordingCountdown === 'number' && recordingCountdown > 0 ? (
                  <div className="p-4 rounded-2xl bg-red-950/50 border border-red-500/50 text-center space-y-1.5 animate-pulse">
                    <div className="flex items-center justify-center gap-2 text-red-200 font-bold text-xs">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                      <span>Recording Live Surrounding Voices: 00:{recordingCountdown.toString().padStart(2, '0')}</span>
                    </div>
                    <p className="text-[11px] text-red-300/90">
                      Microphone is actively capturing what surrounding people are talking about. It will save &amp; auto-play when finished.
                    </p>
                  </div>
                ) : evidenceClips.length === 0 ? (
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400">
                    No real microphone recording saved for this trigger yet. Enable Microphone access and trigger an alert to record surrounding conversation.
                  </div>
                ) : (
                  (() => {
                    const activeClip = evidenceClips[0];
                    const playingNow = isPlayingClip === activeClip.id;
                    return (
                      <div className="rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-xl">
                        {/* Animated Forensic Video / Acoustic Visualizer Frame */}
                        <div className="relative h-32 bg-gradient-to-br from-[#070B14] via-[#131A2E] to-[#1E0B18] p-3 flex flex-col justify-between border-b border-slate-800/80">
                          <div className="flex items-center justify-between text-[9px] font-mono">
                            <span className="flex items-center gap-1.5 text-rose-300 font-bold bg-rose-950/70 border border-rose-500/40 px-2 py-0.5 rounded-full">
                              <span className={`w-2 h-2 rounded-full bg-rose-500 ${playingNow ? 'animate-ping' : ''}`} />
                              {playingNow ? 'PLAYING REAL MIC RECORDING' : 'REAL MIC EVIDENCE SEALED'}
                            </span>
                            <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                              BSA 2023 Sec. 63(4)
                            </span>
                          </div>

                          {/* Center Animated Waveform Bars */}
                          <div className="flex items-center justify-center gap-1 h-12 my-auto">
                            {[35, 65, 90, 50, 80, 100, 60, 85, 45, 95, 70, 55, 88, 40, 75, 60].map((h, idx) => (
                              <span
                                key={idx}
                                className={`w-1.5 rounded-full bg-gradient-to-t from-rose-500 via-amber-400 to-emerald-400 transition-all duration-300 ${
                                  playingNow ? 'animate-audio-wave' : 'opacity-45'
                                }`}
                                style={{
                                  height: playingNow ? `${h}%` : `${Math.max(20, Math.round(h * 0.45))}%`,
                                  animationDelay: `${idx * 65}ms`,
                                }}
                              />
                            ))}
                          </div>

                          {/* Bottom Video Subtitle Overlay */}
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-slate-200 font-medium truncate max-w-[70%] bg-black/50 px-2 py-0.5 rounded">
                              🎙️ "{activeClip.transcriptSnippet || selectedIncident.triggerText}"
                            </span>
                            <span className="font-mono text-slate-400">
                              {activeClip.duration} • SHA: {activeClip.sha256Prefix}
                            </span>
                          </div>
                        </div>

                        {/* Controls Bar */}
                        <div className="p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="truncate">
                              <span className="font-bold text-slate-100 block truncate">{activeClip.title}</span>
                              <span className="text-[10px] text-emerald-400 font-mono">
                                {activeClip.time} ({activeClip.duration}) • SHA-256: {activeClip.sha256Prefix}...
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handlePlayClip(activeClip)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-[11px] flex items-center gap-1 cursor-pointer shadow"
                              >
                                {playingNow ? (
                                  <><Pause className="w-3.5 h-3.5" /> Pause</>
                                ) : (
                                  <><Play className="w-3.5 h-3.5" /> Play</>
                                )}
                              </button>
                              {activeClip.audioUrl && (
                                <a
                                  href={activeClip.audioUrl}
                                  download={`niswara-evidence-${activeClip.sha256Prefix}.webm`}
                                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-[11px] border border-slate-700"
                                  title="Download Evidence Audio"
                                >
                                  ⬇️ Save
                                </a>
                              )}
                            </div>
                          </div>
                          {activeClip.audioUrl && (
                            <audio controls src={activeClip.audioUrl} preload="auto" className="w-full h-8 rounded-lg" />
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Bottom Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <a
                  href={`https://maps.google.com/?q=${selectedIncident.location?.lat || currentLocation.lat},${selectedIncident.location?.lng || currentLocation.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-semibold text-[11px]"
                >
                  📍 Open Google Maps
                </a>
                <a
                  href={emergencyWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl font-bold text-[11px] flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-current" />
                  <span>Send on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIncident(null);
                    setShowLegalModal(true);
                  }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[11px] cursor-pointer"
                >
                  🛡️ Legal Certificate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
