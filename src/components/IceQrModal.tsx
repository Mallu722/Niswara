import React, { useState } from 'react';
import { Heart, Copy, CheckCircle2, Download } from 'lucide-react';
import type { UserProfile, RealLocation } from '../types';

interface IceQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  currentLocation: RealLocation;
}

export const IceQrModal: React.FC<IceQrModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  currentLocation,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const iceData = {
    app: 'Niswara Emergency ICE Dossier',
    name: currentUser?.name || 'Protected Citizen',
    bloodGroup: currentUser?.bloodGroup || 'B+',
    emergencyNotes: currentUser?.emergencyNotes || 'No critical allergies recorded',
    phone: currentUser?.phone || '+91 98XXX XXXXX',
    primaryContact: currentUser?.trustedContacts?.[0]?.phone || '112',
    contactRelation: currentUser?.trustedContacts?.[0]?.name || 'Family',
    lastLocation: currentLocation.address || `${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)}`,
    mapsUrl: `https://maps.google.com/?q=${currentLocation.lat},${currentLocation.lng}`,
  };

  const rawIceText = `🚨 EMERGENCY MEDICAL ICE (NISWARA) 🚨\nName: ${iceData.name}\nBlood Group: ${iceData.bloodGroup}\nMedical Tag: ${iceData.emergencyNotes}\nPrimary Emergency Contact: ${iceData.primaryContact} (${iceData.contactRelation})\nLive GPS: ${iceData.mapsUrl}`;

  // Use clean public QR code generator API URL that requires 0 libraries or keys
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    rawIceText
  )}&bgcolor=131A2A&color=10B981&margin=10`;

  const handleCopy = () => {
    navigator.clipboard.writeText(rawIceText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#131A2A] border border-slate-700/80 rounded-3xl p-6 max-w-md w-full text-slate-100 shadow-2xl relative my-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-red-950 text-red-300 border border-red-800/60 px-2 py-0.5 rounded">
                  Paramedic / Hospital ICE
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                Emergency Medical QR Card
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

        {/* QR Code Container */}
        <div className="flex flex-col items-center justify-center my-4 p-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
          <img
            src={qrCodeUrl}
            alt="Emergency ICE QR Code"
            className="w-52 h-52 rounded-xl shadow-lg border-2 border-emerald-500/40"
          />
          <span className="text-[11px] text-slate-400 mt-2.5 text-center">
            Scan with any phone camera or Google Lens during accident or collapse.
          </span>
        </div>

        {/* Medical Snapshot */}
        <div className="space-y-2 text-xs bg-slate-900/80 p-3 rounded-2xl border border-slate-800 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Citizen:</span>
            <span className="font-bold text-white">{iceData.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">ICE Blood Group:</span>
            <span className="font-extrabold text-red-400 text-sm bg-red-950/60 px-2 py-0.5 rounded border border-red-800">
              {iceData.bloodGroup}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Medical Allergies:</span>
            <span className="text-slate-200 truncate max-w-[200px]">{iceData.emergencyNotes}</span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
            <span className="text-slate-400">Primary Contact:</span>
            <span className="text-emerald-400 font-mono font-medium">{iceData.primaryContact}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition border border-slate-700"
          >
            {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy ICE Text'}</span>
          </button>
          <a
            href={qrCodeUrl}
            download="niswara-ice-card.png"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save QR</span>
          </a>
        </div>
      </div>
    </div>
  );
};
