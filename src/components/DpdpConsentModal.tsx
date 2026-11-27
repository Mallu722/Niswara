import React, { useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  Lock,
  Globe,
  Scale,
  CheckCircle2,
} from 'lucide-react';
import type { LanguageCode } from '../types';
import { DPDP_CONSENT_TRANSLATIONS } from '../utils/cryptoLegalEngine';
import { SUPPORTED_LANGUAGES } from '../utils/speechEngine';

interface DpdpConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAcceptAndArm: () => void;
  onEraseAllData: () => void;
  initialLanguage: LanguageCode;
}

export const DpdpConsentModal: React.FC<DpdpConsentModalProps> = ({
  isOpen,
  onClose,
  onAcceptAndArm,
  onEraseAllData,
  initialLanguage,
}) => {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(initialLanguage);
  const [showConfirmErase, setShowConfirmErase] = useState(false);

  if (!isOpen) return null;

  const content = DPDP_CONSENT_TRANSLATIONS[selectedLang] || DPDP_CONSENT_TRANSLATIONS['en-IN'];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-7 max-w-lg w-full text-slate-100 shadow-2xl relative my-6">
        {/* Top Header with Statutory Law Badge */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded">
                  DPDP Act 2023 & Rules 2025
                </span>
                <span className="text-[10px] text-slate-400">Section 6 Disclosure</span>
              </div>
              <h3 className="text-sm font-bold text-white mt-1">{content.title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-base w-7 h-7 rounded-full flex items-center justify-center hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Vernacular Language Switcher for Consent */}
        <div className="mt-3 flex items-center justify-between bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 px-2">
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Select Language:</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLang(lang.code)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                  selectedLang === lang.code
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-900'
                }`}
              >
                {lang.native.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Legal Plain-Language Explanation */}
        <div className="mt-4 space-y-3 text-xs leading-relaxed">
          <p className="text-slate-300">{content.explanation}</p>

          <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800/80 space-y-2">
            <span className="text-[10px] font-bold text-emerald-400 tracking-wider uppercase block">
              Guaranteed Protections:
            </span>
            {content.bullets.map((bullet, idx) => (
              <div key={idx} className="flex items-start gap-2 text-slate-300 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{bullet}</span>
              </div>
            ))}
          </div>

          <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-slate-500" />
            <span>No tracking cookies • No third-party ad SDKs • Zero cloud voice storage</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 pt-3 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => {
              onAcceptAndArm();
              onClose();
            }}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            {content.acceptBtn}
          </button>

          {/* Right to Erasure / One-Tap DPDP Data Erase */}
          {!showConfirmErase ? (
            <button
              type="button"
              onClick={() => setShowConfirmErase(true)}
              className="w-full py-2 bg-slate-950 hover:bg-red-950/40 border border-slate-800 hover:border-red-800/60 text-slate-400 hover:text-red-300 text-[11px] rounded-xl flex items-center justify-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>{content.eraseBtn}</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-700/80 space-y-2 text-xs">
              <span className="text-red-200 font-semibold block text-[11px]">
                Permanently erase all custom phrases, logs, and profile data from this device?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onEraseAllData();
                    setShowConfirmErase(false);
                    onClose();
                  }}
                  className="w-1/2 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] transition"
                >
                  Yes, Erase Everything
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmErase(false)}
                  className="w-1/2 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-medium text-[10px] hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
