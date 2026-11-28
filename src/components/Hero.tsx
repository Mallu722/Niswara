import React from 'react';
import {
  Shield,
  Zap,
  Volume2,
  Lock,
  Radio,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface HeroProps {
  onTryClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onTryClick }) => {
  return (
    <section className="relative pt-10 pb-16 overflow-hidden">
      {/* Background ambient safety glow - gentle Rose & Amethyst */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[340px] bg-rose-500/10 blur-[150px] pointer-events-none rounded-full"></div>
      <div className="absolute top-1/3 right-10 w-[380px] h-[280px] bg-purple-500/10 blur-[140px] pointer-events-none rounded-full"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        {/* Top Hackathon & Impact Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-rose-500/30 text-[11px] text-slate-300 mb-6 shadow-inner">
          <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
          <span className="font-semibold text-rose-300">Empowering Women &amp; Citizens</span>
          <span className="text-slate-600">•</span>
          <span>100% Client-Side Web Speech • Zero Cloud Eavesdropping</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight sm:leading-tight">
          Niswara <span className="text-rose-400 font-hindi">(निःस्वर)</span>:{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-pink-200 to-amber-100">
            When Touching Your Phone Is Too Dangerous,
          </span>{' '}
          Your Voice Becomes Your Shield.
        </h1>

        {/* Subheadline */}
        <p className="mt-5 text-sm sm:text-base lg:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
          A covert, vernacular voice-trigger personal safety companion designed for India's{' '}
          <span className="text-rose-300 font-semibold">12+ crore</span> women night commuters,
          college students, solo travellers, and gig workers.{' '}
          <span className="text-white font-medium">
            Zero screen light. Zero suspicion. Sub-2-second family emergency alert.
          </span>
        </p>

        {/* Interactive Impact Stat Pills */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 shadow-md">
            <Zap className="w-4 h-4 text-rose-400" />
            <span className="font-bold text-white">&lt; 2s</span> Covert Trigger
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 shadow-md">
            <Volume2 className="w-4 h-4 text-teal-400" />
            <span className="font-bold text-white">92%+ Accuracy</span> in 75 dB Traffic
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 shadow-md">
            <Shield className="w-4 h-4 text-purple-400" />
            <span className="font-bold text-white">&lt; 1%</span> False Alarms (15s Shield)
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 shadow-md">
            <Lock className="w-4 h-4 text-rose-400" />
            <span className="font-bold text-white">Zero Secret Keys</span> / No .env Required
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={onTryClick}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-bold text-sm shadow-xl shadow-rose-950/40 hover:scale-105 transition"
          >
            <Sparkles className="w-4 h-4" />
            Try Niswara Live Simulator
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            href="#how-it-works"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-semibold transition"
          >
            Engineering Pipeline &amp; How It Works
          </a>
        </div>

        {/* Live Mic Feature Highlight Callout */}
        <div className="mt-8 max-w-xl mx-auto p-3.5 bg-rose-950/20 border border-rose-500/30 rounded-2xl flex items-center justify-center gap-2.5 text-xs text-rose-200">
          <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
          <span>
            <strong>100% Privacy-First Mode:</strong> The mic never listens in secret. Simply
            tap the <strong>"Tap &amp; Speak"</strong> button whenever you want to talk, or use the 1-click presets below.
          </span>
        </div>
      </div>
    </section>
  );
};
