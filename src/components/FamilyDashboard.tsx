import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Phone,
  FileText,
  MapPin,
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
  Crosshair,
  User,
} from 'lucide-react';
import type { IncidentLog, ShieldState, TranscriptItem, TrustedContact } from '../types';
import { audioEngine } from '../utils/audioEngine';

interface FamilyDashboardProps {
  shieldState: ShieldState;
  incidentLogs: IncidentLog[];
  transcripts: TranscriptItem[];
  trustedContacts: TrustedContact[];
  onAcknowledgeRescue: () => void;
}

export const FamilyDashboard: React.FC<FamilyDashboardProps> = ({
  shieldState,
  incidentLogs,
  transcripts,
  trustedContacts,
  onAcknowledgeRescue,
}) => {
  const [isPlayingClip, setIsPlayingClip] = useState<string | null>(null);
  const [showPolicePacketModal, setShowPolicePacketModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [routeProgress, setRouteProgress] = useState(0.2); // 0 to 1 along animated path

  const transcriptsEndRef = useRef<HTMLDivElement>(null);

  // Animate GPS pin along city route
  useEffect(() => {
    if (shieldState === 'EMERGENCY_TRIGGERED') {
      const interval = setInterval(() => {
        setRouteProgress((prev) => (prev >= 0.95 ? 0.1 : prev + 0.03));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [shieldState]);

  // Auto-scroll transcript feed
  useEffect(() => {
    transcriptsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  const latestIncident = incidentLogs[0];

  // Simulated GPS route coordinate calculation
  // Route: FC Road -> Shivaji Nagar -> Sancheti Hospital, Pune
  const routePoints = [
    { x: 50, y: 180, name: 'FC Road Junction' },
    { x: 120, y: 140, name: 'Deccan Gymkhana' },
    { x: 220, y: 110, name: 'Shivaji Nagar Bus Stand' },
    { x: 310, y: 70, name: 'Police Commissionerate' },
  ];

  // Interpolate current GPS dot position
  const currentPinX = 50 + (310 - 50) * routeProgress;
  const currentPinY = 180 - (180 - 70) * Math.sin(routeProgress * Math.PI * 0.9);

  // Evidence clips generator
  const evidenceClips = [
    { id: 'clip-01', title: 'Evidence Clip #1 (Trigger Moment)', duration: '0:10', time: '23:42:15' },
    { id: 'clip-02', title: 'Evidence Clip #2 (Ambient Voices)', duration: '0:10', time: '23:42:25' },
    { id: 'clip-03', title: 'Evidence Clip #3 (Traffic Background)', duration: '0:10', time: '23:42:35' },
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
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const isEmergency = shieldState === 'EMERGENCY_TRIGGERED';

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
          <span className="font-bold text-slate-200">Family Responder Command Dashboard</span>
          <span className="text-slate-400 text-[10px] bg-slate-800 px-2 py-0.5 rounded">
            Live Telemetry Node
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Radio className="w-3 h-3 text-emerald-400" />
            Ping: 14ms
          </span>
          <span className="text-slate-600">|</span>
          <span>Encrypted WebRTC</span>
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
                    Live Covert SOS
                  </span>
                  <span className="text-xs text-red-300 font-mono">
                    {latestIncident?.timestamp || 'Just Now'}
                  </span>
                </div>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Emergency Stream Active — Victim Phone in Stealth Camouflage
                </h2>
                <p className="text-xs text-red-200/90">
                  Triggered via:{' '}
                  <span className="font-semibold text-white">
                    {latestIncident?.triggerSource === 'ACOUSTIC_SPIKE'
                      ? '⚡ Acoustic Impact / Scream Spike (>85 dB)'
                      : `🎙️ Secret Phrase ("${latestIncident?.triggerText || 'Papa, laal wali chabi...'}")`}
                  </span>{' '}
                  • Victim phone screen is 100% black to avoid suspicion.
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
                Listening covertly on victim's device in pocket • Battery: 88% • Network: 5G (Jio)
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Last Check-in: Just now</span>
          </div>
        </div>
      )}

      {/* DASHBOARD GRID: 2 COLUMNS (MAP + AUDIO/TRANSCRIPTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* LEFT COLUMN (MAP & TELEMETRY - 7 COLS) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Animated SVG GPS Live Route Map */}
          <div className="relative glass-panel rounded-2xl p-4 flex flex-col justify-between overflow-hidden min-h-[300px]">
            <div className="flex items-center justify-between z-10 mb-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-500" />
                <span className="font-semibold text-xs text-slate-200">
                  Live GPS Route & Telemetry Tracker
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                <Car className="w-3 h-3 text-emerald-400" />
                <span className="font-mono text-emerald-300">
                  {isEmergency ? '38 km/h (Moving Auto)' : '0 km/h (Stationary)'}
                </span>
              </div>
            </div>

            {/* SVG City Map with Animated Path */}
            <div className="relative w-full h-[210px] bg-[#070B14] rounded-xl border border-slate-800/80 overflow-hidden flex items-center justify-center">
              {/* Grid Background */}
              <div
                className="absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              ></div>

              <svg className="w-full h-full" viewBox="0 0 360 220">
                {/* Secondary Roads */}
                <line x1="20" y1="50" x2="340" y2="50" stroke="#1E293B" strokeWidth="3" />
                <line x1="40" y1="120" x2="320" y2="120" stroke="#1E293B" strokeWidth="2" />
                <line x1="80" y1="20" x2="80" y2="200" stroke="#1E293B" strokeWidth="3" />
                <line x1="260" y1="20" x2="260" y2="200" stroke="#1E293B" strokeWidth="2" />

                {/* Primary Emergency Transit Path */}
                <path
                  d="M 50 180 Q 140 130 220 110 T 310 70"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 180 Q 140 130 220 110 T 310 70"
                  fill="none"
                  stroke={isEmergency ? '#EF4444' : '#10B981'}
                  strokeWidth="4"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />

                {/* Landmarks */}
                {routePoints.map((pt, i) => (
                  <g key={i}>
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#64748B" />
                    <text
                      x={pt.x + 6}
                      y={pt.y - 6}
                      fill="#94A3B8"
                      fontSize="9"
                      fontWeight="500"
                      fontFamily="sans-serif"
                    >
                      {pt.name}
                    </text>
                  </g>
                ))}

                {/* Nearest Police Station Marker */}
                <g transform="translate(290, 50)">
                  <rect x="-10" y="-10" width="20" height="20" rx="4" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="1" />
                  <text x="0" y="4" textAnchor="middle" fill="#60A5FA" fontSize="9" fontWeight="bold">
                    POLICE
                  </text>
                </g>

                {/* Dynamic Moving Victim Location Pin */}
                <g transform={`translate(${currentPinX}, ${currentPinY})`}>
                  {isEmergency && (
                    <circle cx="0" cy="0" r="18" fill="rgba(239, 68, 68, 0.25)" className="animate-ping" />
                  )}
                  <circle
                    cx="0"
                    cy="0"
                    r="8"
                    fill={isEmergency ? '#EF4444' : '#10B981'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                </g>
              </svg>

              {/* Coordinates Badge */}
              <div className="absolute bottom-2 left-2 bg-slate-950/90 border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] text-slate-300 font-mono flex items-center gap-2">
                <Crosshair className="w-3 h-3 text-red-400" />
                <span>18.5204° N, 73.8567° E (Shivaji Nagar, Pune)</span>
              </div>
            </div>

            {/* Telemetry Summary Strip */}
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Nearest Police Stn</span>
                <span className="font-semibold text-slate-200 text-[11px]">Shivaji Nagar (420m)</span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Nearest Hospital</span>
                <span className="font-semibold text-slate-200 text-[11px]">Sancheti Trauma (1.1 km)</span>
              </div>
              <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Transit Type</span>
                <span className="font-semibold text-emerald-400 text-[11px]">Auto-Rickshaw (MH-12)</span>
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

        {/* RIGHT COLUMN (BILINGUAL TRANSCRIPT & FAMILY ACTIONS - 5 COLS) */}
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
                  <p className="text-xs">Continuous stealth speech recognition active.</p>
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
                        {item.speaker === 'user' ? 'Victim Audio' : 'Surroundings'}
                      </span>
                      <span className="font-mono text-slate-500">{item.timestamp}</span>
                    </div>

                    <p className="leading-relaxed">
                      {/* Highlight distress keywords in red badges */}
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

            {/* Quick Threat Filter legend */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
              <span>Hinglish / Hindi NLP Guard</span>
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
                Dispatch 112 ERSS Police & Ambulance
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
              <span className="text-[10px] text-slate-400 block mb-1.5">Notified Responders:</span>
              <div className="flex items-center gap-2">
                {trustedContacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex-1 bg-slate-900/70 border border-slate-800 rounded-lg p-1.5 text-[10px]"
                  >
                    <span className="font-semibold text-slate-200 block">{c.name}</span>
                    <span className="text-emerald-400 text-[9px] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                      SMS & Voice Pushed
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
                <FileText className="w-5 h-5 text-red-500" />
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
                <span className="text-slate-500">INCIDENT ID:</span>
                <span className="text-red-400">NISWARA-IN-2026-9941</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">TIMESTAMP:</span>
                <span>{latestIncident?.timestamp || new Date().toISOString()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">VICTIM COVERT TRIGGER:</span>
                <span className="text-emerald-400 font-sans">
                  "{latestIncident?.triggerText || 'Papa, laal wali chabi table pe rakhi hai'}"
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">GPS COORDINATES:</span>
                <span className="text-amber-400">18.5204° N, 73.8567° E (Speed: 38 km/h)</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1">
                <span className="text-slate-500">NEAREST POLICE:</span>
                <span>Shivaji Nagar Police Station (420 meters away)</span>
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
