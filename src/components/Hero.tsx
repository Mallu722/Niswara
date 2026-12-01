import React from 'react';
import { Shield, ArrowRight, Sparkles } from 'lucide-react';

interface HeroProps {
  onTryClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onTryClick }) => {
  return (
    <section className="relative pt-12 pb-14 overflow-hidden text-center">
      {/* Background ambient safety glow - gentle Rose & Amethyst */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-rose-500/10 blur-[140px] pointer-events-none rounded-full animate-pulse"></div>
      <div className="absolute top-1/3 right-10 w-[350px] h-[250px] bg-purple-500/10 blur-[130px] pointer-events-none rounded-full animate-float-slow"></div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 animate-fade-in-up">
        {/* Clean Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-950/40 border border-rose-500/30 text-xs text-rose-300 mb-6 shadow-sm animate-float-slow">
          <Shield className="w-3.5 h-3.5 text-rose-400" />
          <span className="font-semibold">Women &amp; Citizen Safety Shield</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          When Touching Your Phone Is Too Dangerous,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-300 to-amber-200">
            Your Voice Summons Help.
          </span>
        </h1>

        {/* Subheadline - Clean and concise */}
        <p className="mt-4 text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Speak your secret phrase naturally. Niswara keeps your screen completely dark, records what happens, and instantly alerts your family with live GPS and cell tower perimeter.
        </p>

        {/* CTA Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            onClick={onTryClick}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-bold text-sm shadow-xl shadow-rose-950/50 hover:scale-105 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Try Live Simulator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            href="#how-it-works"
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-sm font-semibold transition"
          >
            How It Works
          </a>
        </div>
      </div>
    </section>
  );
};
