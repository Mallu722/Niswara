import React from 'react';
import {
  KeyRound,
  EyeOff,
  Cpu,
  Radio,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Voice Fingerprint & Phrase Enrollment',
      description:
        'The user selects their vernacular language (Hinglish, Marathi, Kannada, Tamil, or English) and sets an innocent 5-to-8 word sentence they would naturally say to family ("Papa, laal wali chabi table pe rakhi hai"). Confirmed verbally with Indian-accented speech synthesis.',
      icon: KeyRound,
      tag: 'Zero Technical Literacy Required',
    },
    {
      step: '02',
      title: 'Stealth Camouflage & Dual-Stream Listening',
      description:
        'Once armed, the phone turns into a pitch-black, low-brightness lock screen. Two browser engines run in parallel: Web Speech API continuously transcribes speech into rolling memory, while Web Audio API AnalyserNode samples amplitude 20x/sec for >85 dB screams or impact spikes.',
      icon: EyeOff,
      tag: 'Zero Screen Light • Zero Suspicion',
    },
    {
      step: '03',
      title: 'Indian Phonetic Engine & 15s False-Alarm Guard',
      description:
        'Raw transcripts pass through an Indian Phonetic Normalizer (merging regional sound shifts like chabi/chaabi or v/w). Matches ≥80% trigger immediately; borderline 65%–79% matches enter a silent 15-second amber pre-buffer, escalating only if distress words (bachao, ruk, help) follow.',
      icon: Cpu,
      tag: '< 1% False Alarms in Auto Traffic',
    },
    {
      step: '04',
      title: 'Asymmetric Emergency Streaming to Family',
      description:
        'The victim\'s phone stays 100% dark, silent, and indistinguishable from a sleeping screen so attackers have zero suspicion. Meanwhile, family responders get an immediate audio chime, live moving GPS map, real-time waveform, rolling evidence clips, and a live threat-highlighted transcript.',
      icon: Radio,
      tag: 'Sub-2-Second Live Telemetry',
    },
  ];

  return (
    <section id="how-it-works" className="py-16 bg-[#090C16] border-t border-rose-950/20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <CheckCircle className="w-3.5 h-3.5 text-rose-400" />
            Under The Hood Engineering
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            How Niswara Protects Under The Hood
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            A resilient 4-stage covert pipeline combining client-side Web Speech, Web Audio, and Indian
            Phonetic NLP to protect lives without needing expensive external servers or paid APIs.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between hover:border-rose-500/40 border border-slate-800/80 transition-all group hover:shadow-lg hover:shadow-rose-950/20"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-bold text-rose-300 bg-rose-950/50 px-2 py-0.5 rounded border border-rose-800/40">
                      STEP {item.step}
                    </span>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-rose-400 group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-bold text-base text-slate-100 group-hover:text-rose-200 transition">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">{item.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-rose-300/90 font-medium">
                  <span>{item.tag}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
