import React from 'react';
import {
  Scale,
  Radio,
  FileCheck2,
  Lock,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface LegalStandardsHubProps {
  onOpenDpdpModal: () => void;
  onOpenBsaSample: () => void;
}

export const LegalStandardsHub: React.FC<LegalStandardsHubProps> = ({
  onOpenDpdpModal,
  onOpenBsaSample,
}) => {
  return (
    <section id="legal-standards" className="py-16 bg-[#080C16] border-t border-slate-900 relative">
      {/* Background subtle national tricolor glow */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-72 h-72 bg-amber-500/5 blur-[120px] pointer-events-none rounded-full"></div>
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-72 h-72 bg-emerald-500/5 blur-[120px] pointer-events-none rounded-full"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Scale className="w-3.5 h-3.5" />
            National Standards & Indian Jurisprudence
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Four Indian Legal & National Standards Built Into Niswara
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base leading-relaxed">
            Niswara is not just an emergency prototype. It is architected specifically around
            India's latest statutory frameworks, police response protocols, and judicial evidence rules.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* PILLAR 1: DPDP ACT 2023 & DPDP RULES 2025 */}
          <div className="glass-card rounded-3xl p-6 border border-slate-800 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2.5 py-1 rounded-lg">
                  Statutory Privacy Compliance
                </span>
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-emerald-400 group-hover:scale-110 transition-transform">
                  <Lock className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition">
                DPDP Act 2023 & DPDP Rules, 2025
              </h3>
              <span className="text-xs font-semibold text-emerald-400 block mt-0.5">
                Privacy-First Voice Consent & Right to Erasure
              </span>
              <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                Under India's Digital Personal Data Protection framework, continuous microphone listening
                triggers strict data-fiduciary scrutiny. Niswara displays a plain-language,
                multilingual consent card (Hindi, Marathi, Kannada, Tamil, English) certifying that
                wake-phrase detection runs 100% locally on-device in volatile RAM, zero audio leaves the
                phone unless triggered, and users have a One-Tap DPDP Data Erase right.
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>100% client-side execution — zero cloud audio recording</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Statutory Right to be Forgotten (DPDP Section 12)</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <button
                type="button"
                onClick={onOpenDpdpModal}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition"
              >
                <span>View Multilingual DPDP Consent Card</span>
                <ExternalLink className="w-3 h-3" />
              </button>
              <span className="text-[10px] text-slate-500 font-mono">MeitY Compliant</span>
            </div>
          </div>

          {/* PILLAR 2: NATIONAL ERSS-112 UNIFIED PROTOCOL */}
          <div className="glass-card rounded-3xl p-6 border border-slate-800 hover:border-red-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-red-950 text-red-300 border border-red-800/60 px-2.5 py-1 rounded-lg">
                  MHA / TRAI Standard
                </span>
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-red-400 group-hover:scale-110 transition-transform">
                  <Radio className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-red-300 transition">
                National ERSS-112 Unified Emergency Protocol
              </h3>
              <span className="text-xs font-semibold text-red-400 block mt-0.5">
                Police, Fire, Ambulance & Offline SMS/DTMF Fallback
              </span>
              <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                India's Emergency Response Support System (ERSS) unifies Police (100), Fire (101),
                Ambulance (108), and Women Helpline (181) under 112. Rather than trapping alerts
                inside a closed family app, Niswara formats every triggered incident into an
                ERSS-112 Ready Dispatch Packet (live GPS, movement speed, caller ICE blood-group/medical
                tag, and real-time bilingual transcript) plus an Offline SMS/DTMF Fallback for tunnel
                and rural highway dead-zones.
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>Compact Offline SMS format for TRAI 112 gateway</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>ICE Blood-Group & medical emergency tag for paramedics</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <button
                type="button"
                onClick={onOpenBsaSample}
                className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 transition"
              >
                <span>Inspect ERSS-112 Dispatch & SMS Fallback</span>
                <ExternalLink className="w-3 h-3" />
              </button>
              <span className="text-[10px] text-slate-500 font-mono">112 Unified</span>
            </div>
          </div>

          {/* PILLAR 3: BHARATIYA SAKSHYA ADHINIYAM (BSA) 2023 SEC 63(4) */}
          <div className="glass-card rounded-3xl p-6 border border-slate-800 hover:border-blue-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-950 text-blue-300 border border-blue-800/60 px-2.5 py-1 rounded-lg">
                  Judicial Admissibility
                </span>
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-blue-400 group-hover:scale-110 transition-transform">
                  <FileCheck2 className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-blue-300 transition">
                Bharatiya Sakshya Adhiniyam, 2023 — Sec. 63(4)
              </h3>
              <span className="text-xs font-semibold text-blue-400 block mt-0.5">
                Tamper-Proof SHA-256 Cryptographic Evidence Integrity
              </span>
              <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                Under Section 63(4) of the Bharatiya Sakshya Adhiniyam, 2023 (replacing Section 65B of
                the Indian Evidence Act), electronic records require cryptographic hash-value
                verification and metadata integrity to stand up as admissible evidence in Indian courts.
                Using the browser's native Web Crypto API (SubtleCrypto SHA-256), Niswara stamps
                every incident with a cryptographic fingerprint, IST timestamp, and GPS lock.
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>SubtleCrypto SHA-256 NIST FIPS 180-4 standard</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Self-authenticating Certificate of Electronic Evidence</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <button
                type="button"
                onClick={onOpenBsaSample}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition"
              >
                <span>View Section 63(4) Evidence Certificate</span>
                <ExternalLink className="w-3 h-3" />
              </button>
              <span className="text-[10px] text-slate-500 font-mono">Sec. 63(4) BSA</span>
            </div>
          </div>

          {/* PILLAR 4: BHASHINI-ALIGNED VERNACULAR & ACCESSIBILITY */}
          <div className="glass-card rounded-3xl p-6 border border-slate-800 hover:border-amber-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-950 text-amber-300 border border-amber-800/60 px-2.5 py-1 rounded-lg">
                  Digital India Bhashini
                </span>
                <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-amber-400 group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition">
                Bhashini-Aligned Vernacular Accessibility
              </h3>
              <span className="text-xs font-semibold text-amber-400 block mt-0.5">
                Indian Accents, Regional Languages & Hands-Free Safety
              </span>
              <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                Designed for non-English speakers, senior citizens with weak eyesight, and hands-busy
                two-wheeler riders: voice-guided setup in Indian accents (Hindi, Marathi, Kannada, Tamil,
                Indian English), large high-contrast controls, zero typing required during distress,
                and regional phonetic tolerance for dialects across Bharat.
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>SpeechSynthesis in Indian vernacular accents</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Zero typing needed during distress or emergencies</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>5 Indian Languages Supported</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Bhashini Design</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
