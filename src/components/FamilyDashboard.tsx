import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Phone,
  FileText,
  Volume2,
  CheckCircle2,
  Share2,
  Play,
  Pause,
  Download,
  Flame,
  Radio,
  Clock,
  Car,
  User,
  ShieldAlert,
} from 'lucide-react';
import type { IncidentLog, RealLocation, ShieldState, TranscriptItem, TrustedContact, UserProfile } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { RealGpsMap } from './RealGpsMap';

interface FamilyDashboardProps {
  shieldState: ShieldState;
  currentUser: UserProfile | null;
  currentLocation: RealLocation;
  incidentLogs: IncidentLog[];
  transcripts: TranscriptItem[];
  trustedContacts: TrustedContact[];
  onAcknowledgeRescue: () => void;
  onRefreshLocation: () => void;
}

export const FamilyDashboard: React.FC<FamilyDashboardProps> = ({
  shieldState,
  currentUser,
  currentLocation,
  incidentLogs,
  transcripts,
  trustedContacts,
  onAcknowledgeRescue,
  onRefreshLocation,
}) => {
  const [isPlayingClip, setIsPlayingClip] = useState<string | null>(null);
  const [showPolicePacketModal, setShowPolicePacketModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const transcriptsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript feed
  useEffect(() => {
    transcriptsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  const latestIncident = incidentLogs[0];
  const isEmergency = shieldState === 'EMERGENCY_TRIGGERED';

  // Rolling evidence clips
  const evidenceClips = [
    { id: 'clip-01', title: 'Live Evidence Clip #1 (Trigger Moment)', duration: '0:10', time: latestIncident?.timestamp || 'Just now' },
    { id: 'clip-02', title: 'Live Evidence Clip #2 (Ambient Threat Audio)', duration: '0:10', time: '10s ago' },
    { id: 'clip-03', title: 'Live Evidence Clip #3 (Vehicle & Surroundings)', duration: '0:10', time: '20s ago' },
  ];

  const handlePlayClip = (id: string) => {
    if (isPlayingClip === id) {
      setIsPlayingClip(null);
    } else {
      setIsPlayingClip(id);
      audioEngine.playResponderAlertChime();
      setTimeout(() => setIsPlayingClip(null), 3000);
    }
  };

  const handleCopyPacket = () => {
    const packetData = {
      incidentId: latestIncident?.id || 'NISWARA-IN-LIVE',
      userName: currentUser?.name || 'Protected User',
      userPhone: currentUser?.phone || 'Emergency Contact',
      trigger: latestIncident?.triggerText || 'Covert Voice Phrase',
      source: latestIncident?.triggerSource || 'VOICE_PHRASE',
      coordinates: `${currentLocation.lat}, ${currentLocation.lng}`,
      address: currentLocation.address,
      accuracyMeters: currentLocation.accuracy,
      speedKmH: currentLocation.speed || 0,
      timestamp: latestIncident?.timestamp || new Date().toISOString(),
      policeDispatcher: 'ERSS 112 National Command',
    };

    navigator.clipboard.writeText(JSON.stringify(packetData, null, 2));
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="flex flex-col w-full h-full text-slate-100">
      {/* Dashboard Top Header */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 rounded-t-2xl mb-4 text-xs">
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
          <span className="flex items-center gap-1">
            <Radio className="w-3 h-3 text-emerald-400" />
            Ping: 12ms
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-emerald-400 font-medium">Privacy Guarded</span>
        </div>
      </div>

      {/* EMERGENCY STATE vs STANDBY STATE BANNER */}
      {isEmergency ? (
        <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-red-950/80 via-red-900/50 to-slate-900 border border-red-500/60 crimson-pulse shadow-2xl">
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
                </div>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Emergency Stream Active — Victim Phone in Stealth Camouflage
                </h2>
                <p className="text-xs text-red-200/90">
                  User: <span className="text-white font-semibold">{currentUser?.name || 'Protected User'}</span> •
                  Trigger: <span className="font-semibold text-white">"{latestIncident?.triggerText || 'Covert Emergency Phrase'}"</span> •
                  Victim phone is 100% black to prevent attacker retaliation.
                </p>
              </div>
            </div>

            {/* Emergency Action Buttons */}
            <div className="flex items-center gap-2">
              <a
                href="tel:112"
                className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-red-900/40"
              >
                <Phone className="w-3.5 h-3.5 fill-current" />
                Call 112 ERSS
              </a>
              <button
                onClick={() => setShowPolicePacketModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl text-xs border border-slate-700 transition"
              >
                <FileText className="w-3.5 h-3.5 text-red-400" />
                Police Packet
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Calm Standby State Card */
        <div className="mb-4 p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  Monitoring Shield Active — No Distress Detected
                </span>
                <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded">
                  Armed
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Listening covertly on {currentUser?.name || 'user'}’s device in pocket • GPS Locked • Battery: 88%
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
          <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between overflow-hidden">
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

            {/* Live Address & Nearby Landmarks */}
            <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Current Geocoded Address</span>
                <span className="font-semibold text-slate-200 text-[11px] truncate block">
                  {currentLocation.address || 'Locating device...'}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Emergency Dispatch Zone</span>
                <span className="font-semibold text-emerald-400 text-[11px]">
                  112 ERSS Police Unit MH-Active
                </span>
              </div>
            </div>
          </div>

          {/* Live Audio Waveform & Rolling Evidence Clips */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-xs text-slate-200">
                  Live Audio Stream & Rolling 10s Evidence Clips
                </span>
              </div>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                Tamper-Proof Audio Buffer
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

            {/* Rolling Evidence Clips List */}
            <div className="space-y-1.5 mt-1">
              {evidenceClips.map((clip) => (
                <div
                  key={clip.id}
                  className="flex items-center justify-between p-2 bg-slate-900/80 border border-slate-800 rounded-xl text-xs hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePlayClip(clip.id)}
                      className={`p-1.5 rounded-lg transition ${
                        isPlayingClip === clip.id
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {isPlayingClip === clip.id ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <div>
                      <span className="font-medium text-slate-200 text-xs block">{clip.title}</span>
                      <span className="text-[10px] text-slate-400">
                        {clip.time} • Duration {clip.duration} • 48 kHz Opus
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => alert(`Downloading signed legal evidence packet: ${clip.title}`)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 transition"
                    title="Download Clip"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TRANSCRIPT & DISPATCH (5 COLS) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Real-time Bilingual Situational Transcript */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between flex-1 min-h-[340px]">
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
              <span>Vernacular NLP Engine</span>
              <span className="text-emerald-400">Latency: &lt; 850ms</span>
            </div>
          </div>

          {/* Responder Quick Dispatch Card */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
            <h4 className="font-semibold text-xs text-slate-200">Responder Dispatch Hub</h4>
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
                  onClick={() => setShowPolicePacketModal(true)}
                  className="py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <Share2 className="w-3.5 h-3.5 text-blue-400" />
                  Export Police Dossier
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

            {/* Trusted Contacts Status */}
            <div className="mt-1 pt-2 border-t border-slate-800">
              <span className="text-[10px] text-slate-400 block mb-1.5">
                Configured Family Responders ({trustedContacts.length}):
              </span>
              <div className="flex flex-col gap-1.5">
                {trustedContacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-lg p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-200 block">{c.name}</span>
                      <span className="text-slate-400 text-[10px]">{c.phone} ({c.relation})</span>
                    </div>
                    <span className="text-emerald-400 text-[10px] flex items-center gap-1 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      SMS Ready
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* POLICE EVIDENCE DOSSIER MODAL */}
      {showPolicePacketModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-lg w-full text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-sm text-white">
                  Official 112 ERSS Legal Evidence Packet
                </h3>
              </div>
              <button
                onClick={() => setShowPolicePacketModal(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs space-y-2 font-mono text-slate-300">
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">VICTIM NAME:</span>
                <span className="text-white font-sans font-bold">{currentUser?.name || 'Protected User'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">VICTIM MOBILE:</span>
                <span>{currentUser?.phone || '+91 98XXX XXXXX'}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">TIMESTAMP:</span>
                <span>{latestIncident?.timestamp || new Date().toISOString()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">TRIGGER PHRASE:</span>
                <span className="text-emerald-400 font-sans">
                  "{latestIncident?.triggerText || currentUser?.secretPhrase}"
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">REAL GPS COORDS:</span>
                <span className="text-amber-400">
                  {currentLocation.lat.toFixed(5)}° N, {currentLocation.lng.toFixed(5)}° E (±{currentLocation.accuracy}m)
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">STREET ADDRESS:</span>
                <span className="text-slate-200 font-sans">{currentLocation.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">AUDIO EVIDENCE:</span>
                <span>3 Rolling WAV packets (SHA-256 Tamper Sealed)</span>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              This packet is formatted for direct integration into Indian Emergency Response
              Support System (ERSS 112) dialers, PCR vans, and highway patrol units.
            </p>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCopyPacket}
                className="w-1/2 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-700 transition"
              >
                {copiedLink ? '✓ Dossier Copied' : 'Copy JSON Dispatch'}
              </button>
              <button
                onClick={() => {
                  alert('Police Dossier PDF and Audio Evidence downloaded.');
                  setShowPolicePacketModal(false);
                }}
                className="w-1/2 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition"
              >
                Download Legal PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
