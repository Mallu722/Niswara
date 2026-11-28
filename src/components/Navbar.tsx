import React, { useState, useEffect } from 'react';
import { Shield, Smartphone, Download, User, LogOut, Lock, Sparkles, QrCode } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  onLaunchStealth: () => void;
  isArmed: boolean;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenTour?: () => void;
  onOpenIceQr?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onLaunchStealth,
  isArmed,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenTour,
  onOpenIceQr,
}) => {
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
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#0A0D17]/95 border-b border-rose-500/10 transition-all shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a href="#" className="flex items-center gap-2.5 shrink-0 group">
          <div className="p-2 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-purple-500 text-white font-bold shadow-lg shadow-rose-500/25 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-white">Niswara</span>
              <span className="text-xs font-semibold text-rose-400 font-hindi">(निःस्वर)</span>
            </div>
            <span className="text-[10px] text-slate-400 block -mt-1 tracking-wider uppercase font-medium">
              Women &amp; Citizen Safety Shield
            </span>
          </div>
        </a>

        {/* Navigation Links - Hidden on smaller screens to prevent any overlap */}
        <nav className="hidden xl:flex items-center gap-5 text-xs font-medium text-slate-300">
          <a href="#try-live" className="hover:text-rose-400 transition">
            Live App &amp; Simulator
          </a>
          <a href="#how-it-works" className="hover:text-rose-400 transition">
            How It Works
          </a>
          <a href="#legal-standards" className="hover:text-rose-400 transition">
            Indian Legal Standards
          </a>
          <a href="#why-niswara-wins" className="hover:text-rose-400 transition">
            Why Niswara Wins
          </a>
          <div className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-rose-950/40 border border-rose-800/40 text-rose-300">
            <Lock className="w-3 h-3 text-rose-400" />
            <span>DPDP 2025</span>
          </div>
        </nav>

        {/* Right Actions: User Account + Install PWA + Launch Stealth */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* 30-Second Judge Tour Button */}
          {onOpenTour && (
            <button
              onClick={onOpenTour}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-emerald-500/20 border border-amber-500/40 text-amber-300 hover:text-white hover:border-amber-400 text-xs font-bold transition shadow-md shadow-amber-950/20"
              title="Launch 30-second guided evaluation walkthrough"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-current animate-pulse" />
              <span className="hidden sm:inline">Judge 30s Demo</span>
              <span className="sm:hidden">Tour</span>
            </button>
          )}

          {/* Emergency ICE QR Card */}
          {onOpenIceQr && (
            <button
              onClick={onOpenIceQr}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-200 text-xs font-medium transition hover:bg-slate-800"
              title="Paramedic Emergency ICE QR Code"
            >
              <QrCode className="w-3.5 h-3.5 text-red-400" />
              <span>ICE QR</span>
            </button>
          )}

          {/* USER ACCOUNT BADGE OR SIGN IN */}
          {currentUser ? (
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 rounded-xl px-2.5 py-1 text-xs">
              <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px]">
                {currentUser.name.charAt(0)}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-semibold text-slate-200 text-[11px] leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[9px] text-slate-400 leading-none">
                  {currentUser.trustedContacts.length} Contacts
                </span>
              </div>
              <button
                onClick={onLogout}
                className="ml-1 text-slate-400 hover:text-red-400 transition p-1"
                title="Log out of account"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-200 text-xs font-medium transition hover:bg-slate-800"
            >
              <User className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sign In</span>
            </button>
          )}

          {/* Install PWA Button */}
          <button
            onClick={handleInstallClick}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-200 text-xs font-medium transition hover:bg-slate-800"
            title="Install Niswara PWA on mobile device"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Install App</span>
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
            <span>{isArmed ? 'Armed' : 'Arm Shield'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
