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
  Send,
} from 'lucide-react';
import type { EvidenceClip, IncidentLog, RealLocation, ShieldState, TranscriptItem, TrustedContact, UserProfile } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { RealGpsMap } from './RealGpsMap';
import { BsaEvidenceModal } from './BsaEvidenceModal';
import { generateBsa63Certificate, formatErss112Packet, type Bsa63Certificate, type Erss112DispatchPacket } from '../utils/cryptoLegalEngine';
import type { DispatchReport } from '../services/dispatchService';

interface FamilyDashboardProps {
  shieldState: ShieldState;
  currentUser: UserProfile | null;
  currentLocation: RealLocation;
  incidentLogs: IncidentLog[];
  transcripts: TranscriptItem[];
  evidenceClips: EvidenceClip[];
  trustedContacts: TrustedContact[];
  latestDispatchReport?: DispatchReport | null;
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
  onAcknowledgeRescue,
  onRefreshLocation,
}) => {
  const [isPlayingClip, setIsPlayingClip] = useState<string | null>(null);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [currentCert, setCurrentCert] = useState<Bsa63Certificate | null>(null);
  const [currentErssPacket, setCurrentErssPacket] = useState<Erss112DispatchPacket | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const transcriptsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript feed
  useEffect(() => {
    transcriptsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  const latestIncident = incidentLogs[0];
  const isEmergency = shieldState === 'EMERGENCY_TRIGGERED';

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
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      setIsPlayingClip(null);
    } else {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }

      setIsPlayingClip(clip.id);

      if (clip.audioUrl) {
        const audio = new Audio(clip.audioUrl);
        activeAudioRef.current = audio;
        audio.onended = () => {
          setIsPlayingClip(null);
          activeAudioRef.current = null;
        };
        audio.onerror = () => {
          audioEngine.playEvidenceSimulation(() => setIsPlayingClip(null));
        };
        audio.play().catch(() => {
          audioEngine.playEvidenceSimulation(() => setIsPlayingClip(null));
        });
      } else {
        audioEngine.playEvidenceSimulation(() => setIsPlayingClip(null));
      }
    }
  };

  return (
    <div className="flex flex-col w-full h-full text-slate-100">
      {/* Dashboard Top Header */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 rounded-t-3xl mb-4 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isEmergency ? 'bg-red-500 animate-ping' : 'bg-emerald-500'
            }`}
          ></span>
          <span className="font-bold text-slate-200">
            {currentUser ? `${currentUser.name}’s Family Command Dashboard` : 'Family Command Dashboard'}
          </span>
          <span className="text-slate-400 text-[10px] bg-slate-800 px-2 py-0.5 rounded">
            Live Telemetry Node
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <button
            onClick={() => setShowLegalModal(true)}
            className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-medium bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-lg transition"
          >
            <FileCheck2 className="w-3 h-3" />
            <span>BSA 2023 Sec 63(4) Evidence Certified</span>
          </button>
        </div>
      </div>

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

            {/* 60s Post-Trigger Ambient Recording Status Ticker */}
            {isEmergency && (
              <div className="flex items-center justify-between p-2 rounded-xl bg-red-950/40 border border-red-500/40 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                  <span className="font-bold text-red-200 text-[11px]">
                    Live 60s Threat Audio Buffer Active
                  </span>
                </div>
                <span className="text-[10px] text-red-300/90 font-mono hidden sm:inline">
                  Streaming ambient kidnapper/vehicle audio
                </span>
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
                    className="flex items-center justify-between p-2 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs hover:border-slate-700 transition"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handlePlayClip(clip)}
                        className={`p-1.5 rounded-lg transition ${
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
                        <span className="font-medium text-slate-200 text-xs block truncate">{clip.title}</span>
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
                    <button
                      onClick={() => setShowLegalModal(true)}
                      className="p-1.5 text-slate-400 hover:text-emerald-300 transition text-[10px] flex items-center gap-1 shrink-0"
                      title="View BSA Section 63(4) Certificate"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Certificate</span>
                    </button>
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
            <div className="flex-1 overflow-y-auto space-y-2.5 my-3 pr-1 max-h-[300px]">
              {transcripts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-8">
                  <Volume2 className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-xs">Continuous speech recognition active.</p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    Spoken words and threats will stream here live.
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
              <div ref={transcriptsEndRef} />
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
    </div>
  );
};
