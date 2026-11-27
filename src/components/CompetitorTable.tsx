import React from 'react';
import { ShieldCheck, XCircle, CheckCircle2, Trophy, AlertTriangle } from 'lucide-react';

export const CompetitorTable: React.FC = () => {
  const competitors = [
    {
      name: '112 India / Himmat Plus',
      trigger: 'Unlock phone → open app → tap SOS button',
      limitation:
        'Physically impossible if hands are held or during sudden medical collapse; reaching for a screen provokes attacker aggression.',
      niswaraWin:
        'Zero-touch covert voice trigger works while the phone stays locked in pocket, bag, or vehicle dashboard mount.',
    },
    {
      name: 'bSafe',
      trigger: 'Loud English voice command ("Never Walk Alone") or manual SOS tap',
      limitation:
        'Obvious English trigger alerts the attacker immediately; zero Hinglish/regional phonetic tolerance; requires expensive monthly subscription.',
      niswaraWin:
        'Innocent-sounding Indian code phrase ("Papa, laal wali chabi table pe rakhi hai") hides in plain sight with zero suspicious words.',
    },
    {
      name: 'Shake2Safety / Power-Button Apps',
      trigger: 'Shaking phone vigorously or pressing power button 4-5 times',
      limitation:
        'Bumpy Indian auto-rickshaw rides & potholes cause frequent false alarms; fails completely if phone is in handbag or out of hand reach.',
      niswaraWin:
        'Two-stage phonetic + distress-context guard keeps false alarms under 1% without requiring any physical device contact.',
    },
    {
      name: 'My Safetipin',
      trigger: 'Crowd-sourced street safety scores & lighting map',
      limitation:
        'Preventive route planner only—cannot summon active rescue once you are already inside an unsafe cab or encountering harassment.',
      niswaraWin:
        'Active real-time rescue engine that streams live audio, GPS, and bilingual situational transcripts during danger.',
    },
    {
      name: 'NekInsan',
      trigger: 'Physical QR stickers scanned by bystanders after a crash',
      limitation:
        'Depends on an alert bystander finding and scanning your QR sticker; completely useless on deserted roads or during active harassment.',
      niswaraWin:
        'Autonomous voice & >85 dB impact trigger summons family responders in under 2 seconds with zero bystander dependency.',
    },
  ];

  return (
    <section id="why-niswara-wins" className="py-16 bg-slate-900/40 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Trophy className="w-3.5 h-3.5" />
            Competitive Benchmarking
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Why Niswara Beats Existing Safety Apps in Real Indian Emergencies
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Existing emergency apps rely on physical phone taps or loud sirens that endanger the
            victim. Niswara is built for the gritty reality of Indian streets.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-800 glass-panel shadow-2xl">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-300">
                <th className="py-4 px-4 sm:px-6 font-bold text-slate-200 w-[20%]">App / Platform</th>
                <th className="py-4 px-4 sm:px-6 font-bold text-slate-200 w-[22%]">How It Triggers</th>
                <th className="py-4 px-4 sm:px-6 font-bold text-red-300 w-[28%]">
                  Core Limitation in Indian Emergencies
                </th>
                <th className="py-4 px-4 sm:px-6 font-bold text-emerald-300 bg-emerald-950/20 w-[30%]">
                  How Niswara Wins
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {competitors.map((c, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition">
                  <td className="py-4 px-4 sm:px-6 font-bold text-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-600"></span>
                      {c.name}
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-6 text-slate-400 text-xs">{c.trigger}</td>
                  <td className="py-4 px-4 sm:px-6 text-red-300/90 text-xs leading-relaxed">
                    <div className="flex items-start gap-1.5">
                      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{c.limitation}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-6 bg-emerald-950/15 text-emerald-200 text-xs leading-relaxed font-medium">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{c.niswaraWin}</span>
                    </div>
                  </td>
                </tr>
              ))}

              {/* NISWARA HIGHLIGHT ROW */}
              <tr className="bg-emerald-950/30 border-t-2 border-emerald-500/60 font-semibold">
                <td className="py-5 px-4 sm:px-6 text-emerald-300 font-extrabold text-sm sm:text-base flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  Niswara (निःस्वर)
                </td>
                <td className="py-5 px-4 sm:px-6 text-emerald-200 text-xs">
                  Covert Indian code phrase or sudden &gt;85 dB scream/impact
                </td>
                <td className="py-5 px-4 sm:px-6 text-emerald-400 text-xs">
                  Zero phone touch needed • False-alarm shield for auto vibrations • No siren on phone
                </td>
                <td className="py-5 px-4 sm:px-6 text-emerald-100 bg-emerald-900/30 text-xs font-bold">
                  ★ Sub-2s family emergency dispatch with moving GPS, live audio waveform, and threat-tagged transcript.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Hackathon Standout Callout */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">Zero-Light Stealth Camouflage</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Zero screen flash, zero red banners on the victim's phone. Attacker suspects nothing.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">15s False-Alarm Shield</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Borderline speech matches buffer locally without panicking family unless distress words follow.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start gap-3">
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-100">Zero-Key Edge Architecture</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Runs 100% in any modern browser using native Web APIs. Zero setup, zero paid keys, zero downtime.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
