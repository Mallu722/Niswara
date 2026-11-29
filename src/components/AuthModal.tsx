import React, { useState } from 'react';
import {
  Shield,
  Lock,
  User,
  Mail,
  Phone,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Eye,
  EyeOff,
  UserCheck,
} from 'lucide-react';
import type { LanguageCode, UserProfile } from '../types';
import { storageService } from '../services/storageService';
import { apiClient } from '../services/apiClient';
import { SUPPORTED_LANGUAGES } from '../utils/speechEngine';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [mode, setMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [emergencyNotes, setEmergencyNotes] = useState('');
  const [secretPhrase, setSecretPhrase] = useState('Papa, laal wali chabi table pe rakhi hai');
  const [safePhrase, setSafePhrase] = useState('Sab theek hai, main ghar pahunch gayi');
  const [safePin, setSafePin] = useState('1234');
  const [language, setLanguage] = useState<LanguageCode>('hi-IN');
  const [trustedName, setTrustedName] = useState('Maa');
  const [trustedPhone, setTrustedPhone] = useState('+91 98231 00000');
  const [privacyConsent, setPrivacyConsent] = useState(true);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const identifier = email.trim();
    if (!identifier) {
      setError('Please enter your email or phone number.');
      return;
    }

    try {
      const res = await apiClient.login(identifier, password);
      if (res && res.user) {
        storageService.saveCurrentUser(res.user);
        onAuthSuccess(res.user);
        onClose();
        return;
      }
    } catch {
      // Fallback to local storage
    }

    const user = storageService.login(identifier, password);
    if (user) {
      onAuthSuccess(user);
      onClose();
    } else {
      setError('Account not found with this email/phone. Please check details or create a new account.');
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !phone.trim()) {
      setError('Please fill in your name and emergency phone number.');
      return;
    }

    if (!privacyConsent) {
      setError('Please accept the Privacy Shield Pledge to ensure ethical audio usage.');
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim() || `${phone.trim()}@niswara.in`,
      phone: phone.trim(),
      bloodGroup: bloodGroup || 'B+',
      emergencyNotes: emergencyNotes || 'No critical drug allergies',
      password: password || 'password123',
      language,
      secretPhrase,
      safePhrase,
      safePin,
      trustedContacts: [
        {
          id: `cnt_${Date.now()}`,
          name: trustedName || 'Family Contact',
          phone: trustedPhone || '+91 98XXX XXXXX',
          relation: 'Emergency Contact',
        },
      ],
    };

    try {
      const res = await apiClient.register(payload);
      if (res && res.user) {
        storageService.saveCurrentUser(res.user);
        onAuthSuccess(res.user);
        onClose();
        return;
      }
    } catch {
      // Fallback to local storage
    }

    const newUser = storageService.signUp(payload);
    onAuthSuccess(newUser);
    onClose();
  };

  const handleQuickDemoLogin = async () => {
    try {
      const res = await apiClient.login('ananya@example.com', 'password123');
      if (res && res.user) {
        storageService.saveCurrentUser(res.user);
        onAuthSuccess(res.user);
        onClose();
        return;
      }
    } catch {
      // Fallback
    }

    const demo = storageService.login('ananya.sharma@example.com', 'password123');
    if (demo) {
      onAuthSuccess(demo);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-8 max-w-md w-full text-slate-100 shadow-2xl relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white text-lg w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-800 transition"
        >
          ✕
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-slate-950 font-bold mb-3 shadow-lg shadow-emerald-500/20">
            <Shield className="w-6 h-6 fill-current" />
          </div>
          <h3 className="text-xl font-extrabold text-white">
            {mode === 'LOGIN' ? 'Welcome to Niswara' : 'Create Personal Safety Profile'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'LOGIN'
              ? 'Sign in to access your personal phrases, contacts, and rescue logs'
              : 'Your data is encrypted & stored securely for instant offline access'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('LOGIN');
              setError('');
            }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              mode === 'LOGIN'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('SIGNUP');
              setError('');
            }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
              mode === 'SIGNUP'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Quick Demo Login Preset Button */}
        <button
          type="button"
          onClick={handleQuickDemoLogin}
          className="w-full mb-4 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-xs text-emerald-300 font-medium flex items-center justify-center gap-2 transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>⚡ One-Click Demo Login (Ananya Sharma)</span>
        </button>

        {error && (
          <div className="mb-4 p-2.5 rounded-xl bg-red-950/60 border border-red-800/80 text-red-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === 'LOGIN' ? (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-1">
                Email Address or Mobile Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="name@example.com or +91 98XXX XXXXX"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950/50 transition flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              Sign In to My Safety Dashboard
            </button>
          </form>
        ) : (
          /* SIGNUP FORM */
          <form onSubmit={handleSignUp} className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Your Full Name
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pooja Hegde"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 98XXX XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Account Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Language & Phrases */}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Vernacular Language
                </label>
                <select
                  value={language}
                  onChange={(e) => {
                    const lang = e.target.value as LanguageCode;
                    setLanguage(lang);
                    const opt = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
                    if (opt) {
                      setSecretPhrase(opt.defaultPhrase);
                      setSafePhrase(opt.deactivationPhrase);
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native} ({l.label})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-red-400 uppercase tracking-wider block mb-1">
                  ICE Blood
                </label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-red-400 focus:outline-none focus:border-red-500"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Medical Allergies / Emergency Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Diabetic, Penicillin allergy, Asthma"
                value={emergencyNotes}
                onChange={(e) => setEmergencyNotes(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Your Covert Emergency Phrase
              </label>
              <input
                type="text"
                required
                value={secretPhrase}
                onChange={(e) => setSecretPhrase(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Safe Deactivation Phrase
                </label>
                <input
                  type="text"
                  required
                  value={safePhrase}
                  onChange={(e) => setSafePhrase(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  4-Digit PIN
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={safePin}
                  onChange={(e) => setSafePin(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-center font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Trusted Family Contact */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Family Contact Name
                </label>
                <input
                  type="text"
                  value={trustedName}
                  onChange={(e) => setTrustedName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Family Mobile Phone
                </label>
                <input
                  type="tel"
                  value={trustedPhone}
                  onChange={(e) => setTrustedPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* PRIVACY SHIELD PLEDGE */}
            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-600/40 text-xs">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-0.5 rounded border-emerald-600 text-emerald-500 focus:ring-0"
                />
                <span className="text-[11px] text-emerald-200 leading-snug">
                  <strong>Privacy Shield Consent:</strong> I agree that Niswara will ONLY access my
                  microphone while Armed & actively open in the foreground. No audio is ever recorded
                  during my daily personal life.
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950/50 transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Profile & Enter Platform
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
