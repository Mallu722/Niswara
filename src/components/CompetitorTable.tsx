import React from 'react';
import { XCircle, CheckCircle2, Trophy, Scale, Lock, Radio } from 'lucide-react';

export const CompetitorTable: React.FC = () => {
  const comparisonRows = [
    {
      capability: 'Trigger Mechanism',
      legacy112: 'Unlock phone → tap SOS or power button 4x',
      bSafe: 'Loud English phrase ("Never Walk Alone") or shaking phone',
      safetipin: 'Manual route check (no live emergency trigger)',
      niswara: 'Covert everyday Indian phrase spoken naturally without touching the screen',
      highlight: true,
    },
    {
      capability: 'Stealth / Attacker Safety',
      legacy112: 'Screen lights up; visible SOS action provokes attacker',
      bSafe: 'Loud voice command & siren alerts attacker immediately',
      safetipin: 'Not applicable (preventive navigation only)',
      niswara: 'Zero-Light Lock Screen Camouflage (zero sound, flash, or popup on victim\'s phone)',
      highlight: true,
    },
    {
      capability: 'Indian Noise & Accent Handling',
      legacy112: 'Touch-only (fails if hands are tied or in pocket)',
      bSafe: 'Frequent false alarms in auto-rickshaws; zero Hinglish support',
      safetipin: 'Not applicable',
      niswara: 'Indian Phonetic Engine + 15s Silent Pre-Buffer (<1% false alarms in 75 dB traffic)',
      highlight: true,
    },
    {
      capability: 'Responder Context',
      legacy112: 'Static GPS pin + basic automated voice call',
      bSafe: 'GPS pin + paid cloud video subscription tiers',
      safetipin: 'Area street safety score & street-lighting map only',
      niswara: 'Live Moving GPS + Audio Waveform + Bilingual Threat Transcript (bachao, chhod, ruk)',
      highlight: true,
    },
    {
      capability: 'Legal & Privacy Readiness',
      legacy112: 'Basic profile storage without cryptographic tamper checks',
      bSafe: 'Foreign cloud servers; vulnerable to cloud data breaches',
      safetipin: 'Crowd-sourced map data with zero legal evidence value',
      niswara: 'DPDP Rules 2025 Local-First Consent + BSA 2023 Sec. 63(4) SHA-256 Court Evidence Hash',
      highlight: true,
    },
  ];

  return (
    <section id="why-niswara-wins" className="py-16 bg-[#080B14] relative border-t border-rose-950/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <Trophy className="w-3.5 h-3.5 text-rose-400" />
            Competitive Benchmarking
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            How Niswara Beats Existing Safety Apps in India
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Benchmarked against existing Indian and global safety platforms across real-life attack
            scenarios, judicial admissibility, and statutory data protection.
          </p>
        </div>

        {/* Comparison Matrix Table */}
        <div className="overflow-x-auto rounded-3xl border border-slate-800/80 glass-panel shadow-2xl">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-300">
                <th className="py-4 px-4 sm:px-6 font-bold text-slate-200 w-[18%]">Capability</th>
                <th className="py-4 px-3 sm:px-5 font-semibold text-slate-300 w-[20%]">
                  112 India / Himmat Plus
                </th>
                <th className="py-4 px-3 sm:px-5 font-semibold text-slate-300 w-[20%]">
                  bSafe / Shake2Safety
                </th>
                <th className="py-4 px-3 sm:px-5 font-semibold text-slate-300 w-[17%]">
                  My Safetipin
                </th>
                <th className="py-4 px-4 sm:px-6 font-extrabold text-rose-200 bg-gradient-to-r from-rose-950/40 to-purple-950/40 border-l border-rose-500/40 w-[25%]">
                  Niswara (निःस्वर)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {comparisonRows.map((row, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition">
                  <td className="py-4 px-4 sm:px-6 font-bold text-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                      <span>{row.capability}</span>
                    </div>
                  </td>
                  <td className="py-4 px-3 sm:px-5 text-slate-400 text-xs leading-relaxed">
                    <div className="flex items-start gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-red-400/80 shrink-0 mt-0.5" />
                      <span>{row.legacy112}</span>
                    </div>
                  </td>
                  <td className="py-4 px-3 sm:px-5 text-slate-400 text-xs leading-relaxed">
                    <div className="flex items-start gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-amber-400/80 shrink-0 mt-0.5" />
                      <span>{row.bSafe}</span>
                    </div>
                  </td>
                  <td className="py-4 px-3 sm:px-5 text-slate-400 text-xs leading-relaxed">
                    <div className="flex items-start gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span>{row.safetipin}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-6 bg-gradient-to-r from-rose-950/20 to-purple-950/20 text-rose-100 text-xs leading-relaxed font-bold border-l border-rose-500/30">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{row.niswara}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 3 Standout Highlights Below Table */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">DPDP Act 2023 & Rules 2025</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Plain-language multilingual consent cards and a statutory One-Tap Data Erase right.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-red-500/10 text-red-400 rounded-xl">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">MHA ERSS-112 Standard</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Offline SMS/DTMF Fallback formatted for TRAI/MHA emergency gateways in tunnel dead zones.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">BSA 2023 Section 63(4) Evidence</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Web Crypto API SHA-256 cryptographic digests admissible as primary electronic court evidence.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
