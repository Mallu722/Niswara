import React, { useState } from 'react';
import {
  Clock,
  MapPin,
  Mic,
  Volume2,
  Shield,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Trash2,
} from 'lucide-react';
import type { IncidentLog, UserProfile } from '../types';

interface IncidentHistoryProps {
  incidentLogs: IncidentLog[];
  currentUser: UserProfile | null;
  onOpenBsa: (incident: IncidentLog) => void;
  onClearHistory: () => void;
}

const TRIGGER_ICONS = {
  VOICE_PHRASE: <Mic className="w-3.5 h-3.5 text-emerald-400" />,
  ACOUSTIC_SPIKE: <Volume2 className="w-3.5 h-3.5 text-red-400" />,
  MANUAL_INJECT: <Shield className="w-3.5 h-3.5 text-amber-400" />,
};

const TRIGGER_LABELS = {
  VOICE_PHRASE: 'Covert Voice Phrase',
  ACOUSTIC_SPIKE: 'Acoustic Spike (>85 dB)',
  MANUAL_INJECT: 'Demo / Manual Inject',
};

export const IncidentHistory: React.FC<IncidentHistoryProps> = ({
  incidentLogs,
  currentUser,
  onOpenBsa,
  onClearHistory,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const displayedLogs = showAll ? incidentLogs : incidentLogs.slice(0, 5);

  if (!currentUser) {
    return (
      <div className="glass-panel rounded-3xl p-6 text-center text-slate-400 text-sm">
        <Shield className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <p>Log in to view your personal incident history.</p>
      </div>
    );
  }

  return (
    <section id="incident-history" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          BSA-Sealed Incident Archive
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {currentUser.name}'s Safety Incident History
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Every triggered incident is SHA-256 sealed and ERSS-112 formatted for court admissibility under BSA 2023 Sec 63(4).
        </p>
      </div>

      {incidentLogs.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-slate-400 border border-dashed border-slate-700">
          <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="text-sm font-semibold text-slate-300">No incidents recorded yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Trigger a demo alert (Demo Audio Injector → Test 3) to generate your first BSA-sealed incident log.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {displayedLogs.map((incident) => {
              const isExpanded = expandedId === incident.id;
              const isResolved = incident.status === 'RESOLVED';
              const speedKmh = incident.location.speed
                ? Math.round(incident.location.speed * 3.6)
                : 0;

              return (
                <div
                  key={incident.id}
                  className={`glass-panel rounded-2xl border transition-all ${
                    isResolved
                      ? 'border-emerald-800/40'
                      : 'border-red-800/50'
                  }`}
                >
                  {/* Summary Row */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : incident.id)}
                  >
                    <div className="flex items-center gap-3">
                      {/* Status Badge */}
                      <div
                        className={`p-2 rounded-xl ${
                          isResolved
                            ? 'bg-emerald-500/10 border border-emerald-500/20'
                            : 'bg-red-500/10 border border-red-500/30'
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-100">
                            {incident.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              isResolved
                                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40'
                                : 'bg-red-950/60 text-red-300 border border-red-800/40'
                            }`}
                          >
                            {incident.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                          {TRIGGER_ICONS[incident.triggerSource]}
                          <span>{TRIGGER_LABELS[incident.triggerSource]}</span>
                          <span className="text-slate-600">•</span>
                          <Clock className="w-3 h-3" />
                          <span>{incident.timestamp}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="hidden sm:block text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-1 rounded">
                        Score: {Math.round(incident.confidenceScore * 100)}%
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="border-t border-slate-800/80 p-4 text-xs space-y-3">
                      {/* Trigger Text */}
                      <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1">
                          Trigger Text Captured
                        </span>
                        <p className="text-slate-200 font-medium italic">
                          "{incident.triggerText}"
                        </p>
                      </div>

                      {/* Location Row */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1">
                            <MapPin className="w-3 h-3 text-emerald-400" />
                            GPS Coordinates
                          </div>
                          <p className="font-mono text-slate-200 text-[11px]">
                            {incident.location.lat.toFixed(5)}, {incident.location.lng.toFixed(5)}
                          </p>
                          <p className="text-slate-500 text-[10px] mt-0.5">
                            ±{incident.location.accuracy}m accuracy
                          </p>
                        </div>
                        <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1">
                            <Volume2 className="w-3 h-3 text-amber-400" />
                            Acoustic Level
                          </div>
                          <p className="font-mono text-slate-200 text-[11px]">
                            {incident.acousticLevel} dB SPL
                          </p>
                          <p className="text-slate-500 text-[10px] mt-0.5">
                            {speedKmh > 0 ? `${speedKmh} km/h` : 'Stationary'}
                          </p>
                        </div>
                      </div>

                      {/* Address */}
                      <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                        <span className="text-[10px] text-slate-400 block mb-0.5">Geocoded Address</span>
                        <p className="text-slate-200">{incident.location.address || 'Address not available'}</p>
                      </div>

                      {/* BSA Certificate Action */}
                      <button
                        onClick={() => onOpenBsa(incident)}
                        className="w-full py-2 bg-blue-950/40 hover:bg-blue-950/60 border border-blue-800/40 text-blue-300 font-semibold rounded-xl flex items-center justify-center gap-2 transition"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        View BSA 2023 Sec 63(4) Evidence Certificate
                      </button>

                      {/* Resolved At */}
                      {incident.deactivatedAt && (
                        <p className="text-center text-[10px] text-emerald-400">
                          ✓ Resolved at {incident.deactivatedAt}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Show More / Clear */}
          <div className="flex items-center justify-between mt-4">
            {incidentLogs.length > 5 && (
              <button
                onClick={() => setShowAll(!showAll)}
                className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
              >
                {showAll ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {showAll ? 'Show less' : `Show all ${incidentLogs.length} incidents`}
              </button>
            )}
            <button
              onClick={onClearHistory}
              className="ml-auto text-xs text-slate-500 hover:text-red-400 flex items-center gap-1 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear History (DPDP Erase)
            </button>
          </div>
        </>
      )}
    </section>
  );
};
