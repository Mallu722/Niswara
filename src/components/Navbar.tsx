import React, { useState, useEffect } from 'react';
import { Shield, Smartphone, Download } from 'lucide-react';

interface NavbarProps {
  onLaunchStealth: () => void;
  isArmed: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onLaunchStealth, isArmed }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        // installed
      }
      setDeferredPrompt(null);
    } else {
      alert(
        'To install Niswara as a mobile PWA: Tap your browser menu (⋮ or Share) and select "Add to Home Screen" or "Install App".'
      );
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#0B0F19]/85 border-b border-slate-800/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <a href="#" className="flex items-center gap-2.5 group">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-white">Niswara</span>
              <span className="text-xs font-semibold text-emerald-400 font-hindi">(निःस्वर)</span>
            </div>
            <span className="text-[10px] text-slate-400 block -mt-1 tracking-wider uppercase font-medium">
              Silent Voice Shield
            </span>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          <a href="#try-live" className="hover:text-emerald-400 transition">
            Live Interactive App
          </a>
          <a href="#how-it-works" className="hover:text-emerald-400 transition">
            How Niswara Works
          </a>
          <a href="#why-niswara-wins" className="hover:text-emerald-400 transition">
            Why Niswara Wins
          </a>
          <a href="#impact" className="hover:text-emerald-400 transition">
            National Impact
          </a>
        </nav>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2.5">
          {/* Install PWA Button */}
          <button
            onClick={handleInstallClick}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-200 text-xs font-medium transition hover:bg-slate-800"
            title="Install Niswara PWA on mobile device"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Install App (PWA)</span>
          </button>

          {/* Launch Stealth Shield Button */}
          <button
            onClick={onLaunchStealth}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-lg ${
              isArmed
                ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-emerald-950/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40 hover:scale-105'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{isArmed ? 'Shield Armed' : 'Launch Stealth Mode'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
