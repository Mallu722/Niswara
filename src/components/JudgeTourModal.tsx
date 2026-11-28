import React, { useState, useEffect } from 'react';
import { Sparkles, Play } from 'lucide-react';

interface JudgeTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunStep: (stepNumber: number) => void;
}

export const JudgeTourModal: React.FC<JudgeTourModalProps> = ({
  isOpen,
  onClose,
  onRunStep,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(1);
      setIsAutoPlaying(false);
    }
  }, [isOpen]);

  useEffect(() => {
    let timer: number | null = null;
    if (isAutoPlaying && isOpen) {
      timer = window.setTimeout(() => {
        if (currentStep < 3) {
          const next = currentStep + 1;
          setCurrentStep(next);
          onRunStep(next);
        } else {
          setIsAutoPlaying(false);
        }
      }, 5000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isAutoPlaying, currentStep, isOpen, onRunStep]);

  if (!isOpen) return null;

  const steps = [
    {
      num: 1,
      title: 'Step 1: Normal Everyday Commute (Safe Ambient)',
      desc: 'Simulates speaking casually in an auto ("Meri table par chabi nahi mil rahi"). Niswara recognizes the words but triggers 0% false alarm.',
      badge: '0% False Alarm Guard',
      actionLabel: 'Inject Safe Chatter',
    },
    {
      num: 2,
      title: 'Step 2: Covert Trigger Spoken in Natural Indian Accent',
      desc: 'User says "Papa, laal wali chabi table pe rakhi hai". Victim\'s phone stays 100% dark (zero light, zero siren). Covert trigger matches at >90% confidence.',
      badge: '< 2s Covert Trigger',
      actionLabel: 'Inject Secret Phrase',
    },
    {
      num: 3,
      title: 'Step 3: Family Telemetry & BSA Court Evidence Sealed',
      desc: 'Family Dashboard instantly streams live moving Leaflet GPS, plays real audio evidence, generates WhatsApp/SMS dispatch, and locks SHA-256 BSA Sec 63(4) certificate.',
      badge: 'Live GPS + BSA Court Dossier',
      actionLabel: 'Show Evidence & SOS',
    },
  ];

  const handleStepClick = (num: number) => {
    setCurrentStep(num);
    onRunStep(num);
  };

  const handleStartAutoPlay = () => {
    setIsAutoPlaying(true);
    setCurrentStep(1);
    onRunStep(1);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#131A2A] border border-emerald-500/50 rounded-3xl p-6 sm:p-7 max-w-xl w-full text-slate-100 shadow-2xl relative my-6 ring-2 ring-emerald-500/20">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded">
                  Hackathon Evaluation Mode
                </span>
                <span className="text-[10px] text-slate-400">30-Second Guided Tour</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Judge Interactive Walkthrough
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-base w-7 h-7 rounded-full flex items-center justify-center hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Step Progression Visualizer */}
        <div className="my-5 space-y-3">
          {steps.map((s) => {
            const isActive = currentStep === s.num;
            return (
              <div
                key={s.num}
                onClick={() => handleStepClick(s.num)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-950/40 border-emerald-500/80 shadow-lg shadow-emerald-950/40'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                        isActive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {s.num}
                    </span>
                    <h4 className="font-bold text-sm text-white">{s.title}</h4>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                    {s.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-400 pl-7 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleStartAutoPlay}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 transition"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isAutoPlaying ? 'Tour Playing (Auto-Advancing)...' : 'Play 30-Second Auto Tour'}</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition"
          >
            Close & Test Manually
          </button>
        </div>
      </div>
    </div>
  );
};
