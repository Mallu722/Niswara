import React from 'react';
import { Shield, User, LogOut, Play, Smartphone, HelpCircle, Moon, Sun } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  onLaunchStealth: () => void;
  isArmed: boolean;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenTour?: () => void;
  onOpenIceQr?: () => void;
  onOpenDpdp?: () => void;
  onSelectFamilyDashboard?: () => void;
  theme?: 'NIGHT_OLED' | 'DARK_MIDNIGHT';
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onOpenAuth,
  onLogout,
  onLaunchStealth,
  onSelectFamilyDashboard,
  theme = 'NIGHT_OLED',
  onToggleTheme,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-2xl bg-[#070A14]/95 border-b border-rose-500/20 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <a href="#" className="flex items-center gap-3 shrink-0 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-lg shadow-rose-500/30 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 fill-current" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-white font-sans">
                Niswara
              </span>
              <span className="text-sm font-bold text-rose-400 font-hindi">
                (निःस्वर)
              </span>
            </div>
            <span className="text-[11px] text-slate-400 tracking-wider font-medium uppercase -mt-0.5">
              Women &amp; Citizen Safety Shield
            </span>
          </div>
        </a>

        {/* Center Navigation Links - Well Spaced & Clear Fonts */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-900/80 border border-slate-800/90 rounded-2xl p-1.5 shadow-inner">
          <a
            href="#try-live"
            onClick={onLaunchStealth}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-rose-500/15 hover:border hover:border-rose-500/30 transition"
          >
            <Smartphone className="w-4 h-4 text-rose-400" />
            <span>Live App</span>
          </a>
          <button
            type="button"
            onClick={onSelectFamilyDashboard}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-purple-300 hover:text-white hover:bg-purple-500/15 hover:border hover:border-purple-500/30 transition cursor-pointer"
          >
            <Shield className="w-4 h-4 text-purple-400" />
            <span>Family Dashboard</span>
          </button>
          <a
            href="#how-it-works"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:text-white hover:bg-rose-500/15 hover:border hover:border-rose-500/30 transition"
          >
            <HelpCircle className="w-4 h-4 text-purple-400" />
            <span>How It Works</span>
          </a>
          <a
            href="#demo-video"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-rose-300 hover:text-white hover:bg-rose-500/20 hover:border hover:border-rose-500/40 transition"
          >
            <Play className="w-3.5 h-3.5 text-rose-400 fill-current" />
            <span>Demo Video</span>
          </a>
        </nav>

        {/* Right Actions: Theme Mode Toggle & User Profile */}
        <div className="flex items-center gap-2.5">
          {/* Theme Mode Toggle (Night Mode OLED vs Dark Mode Midnight) */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 hover:text-white transition cursor-pointer shadow-md"
              title="Toggle between Night Mode (OLED Pure Black) and Dark Mode (Midnight Navy)"
            >
              {theme === 'NIGHT_OLED' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-purple-400 fill-current" />
                  <span className="hidden sm:inline">Night Mode</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 fill-current" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </button>
          )}

          {currentUser ? (
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 rounded-2xl px-3 py-1.5 shadow-md">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-rose-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {currentUser.name.charAt(0)}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-bold text-slate-100 text-xs leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-emerald-400 font-medium leading-tight">
                  ● Guard Armed
                </span>
              </div>
              <button
                onClick={onLogout}
                className="ml-1 text-slate-400 hover:text-red-400 transition p-1 cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-950/50 hover:scale-105 transition cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
