import React, { useState } from 'react';
import { Play, Video } from 'lucide-react';

interface DemoVideoSectionProps {
  videoUrl?: string; // Optional YouTube / MP4 video link
}

export const DemoVideoSection: React.FC<DemoVideoSectionProps> = ({ videoUrl }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [customUrl, setCustomUrl] = useState(videoUrl || '/demo-video.mp4');
  const [showUrlInput, setShowUrlInput] = useState(false);

  return (
    <section id="demo-video" className="py-16 bg-[#080B15] border-t border-rose-950/30 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <Video className="w-3.5 h-3.5 text-rose-400" />
            Hackathon Pitch & Live Demo
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Watch Niswara in Action
          </h2>
          <p className="mt-2.5 text-slate-400 text-xs sm:text-sm">
            Complete real-world demonstration: covert trigger phrase detection, live GPS tracking, 30s surrounding audio recording, and instant WhatsApp SOS dispatch.
          </p>
        </div>

        {/* Video Player Box */}
        <div className="relative rounded-3xl overflow-hidden border border-rose-500/20 bg-slate-950/80 shadow-2xl shadow-rose-950/30 aspect-video flex items-center justify-center group">
          {customUrl.includes('youtube.com') || customUrl.includes('youtu.be') ? (
            isPlaying ? (
              <iframe
                src={customUrl.replace('watch?v=', 'embed/').split('&')[0]}
                title="Niswara Live Demo Walkthrough"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-purple-950/40 to-rose-950/30 flex items-center justify-center">
                <button
                  onClick={() => setIsPlaying(true)}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-rose-500 to-purple-600 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition cursor-pointer"
                  title="Click to play demo video"
                >
                  <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" />
                </button>
              </div>
            )
          ) : (
            <video
              src={customUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain bg-black"
            />
          )}
        </div>

        {/* Video Link Input Drawer */}
        {showUrlInput && (
          <div className="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center gap-3">
            <input
              type="url"
              placeholder="Paste YouTube or video link (e.g. https://youtube.com/watch?v=...)"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              className="flex-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
            />
            <button
              onClick={() => {
                setShowUrlInput(false);
                if (customUrl) setIsPlaying(true);
              }}
              className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-rose-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 text-white font-bold rounded-xl text-xs shadow-md transition"
            >
              Save & Play Video
            </button>
          </div>
        )}

        {/* 3 Key Takeaways under video */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-left">
            <span className="text-[11px] font-bold text-rose-300 block mb-0.5">1. Covert Speech Trigger</span>
            <p className="text-[10px] text-slate-400">Zero phone unlocking. Spoken naturally during everyday commute chatter.</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-left">
            <span className="text-[11px] font-bold text-purple-300 block mb-0.5">2. Anti-Shutdown Cell Tower</span>
            <p className="text-[10px] text-slate-400">Nearest BTS tower locked so police can search even if kidnappers power off device.</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-left">
            <span className="text-[11px] font-bold text-emerald-300 block mb-0.5">3. 60s Ambient Threat Stream</span>
            <p className="text-[10px] text-slate-400">Captures conversation between victim & attacker, sealed with BSA 2023 SHA-256 hash.</p>
          </div>
        </div>
      </div>
    </section>
  );
};
