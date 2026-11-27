import React, { useState } from 'react';
import {
  FileCheck2,
  Copy,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import type { Bsa63Certificate, Erss112DispatchPacket } from '../utils/cryptoLegalEngine';

interface BsaEvidenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: Bsa63Certificate | null;
  erssPacket: Erss112DispatchPacket | null;
}

export const BsaEvidenceModal: React.FC<BsaEvidenceModalProps> = ({
  isOpen,
  onClose,
  certificate,
  erssPacket,
}) => {
  const [activeTab, setActiveTab] = useState<'BSA_CERT' | 'ERSS_PACKET'>('BSA_CERT');
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedPacket, setCopiedPacket] = useState(false);
  const [copiedSms, setCopiedSms] = useState(false);

  if (!isOpen || !certificate) return null;

  const handleCopyCertificate = () => {
    const text = `
================================================================================
CERTIFICATE UNDER SECTION 63(4) OF THE BHARATIYA SAKSHYA ADHINIYAM (BSA), 2023
CONDITIONS OF ADMISSIBILITY OF ELECTRONIC RECORDS
================================================================================
Certificate ID: ${certificate.certificateId}
Statute: ${certificate.actTitle} [${certificate.section}]
Evidence Hash Algorithm: ${certificate.hashAlgorithm}
Primary SHA-256 Digest: ${certificate.evidenceSha256}

TEMPORAL METADATA:
- Timestamp (IST): ${certificate.incidentTimestampIst}
- Timestamp (UTC): ${certificate.incidentTimestampUtc}

SPATIAL & TELEMETRY LOCK:
- Latitude / Longitude: ${certificate.geoLocationLock.lat.toFixed(5)}° N, ${certificate.geoLocationLock.lng.toFixed(5)}° E
- Spatial Accuracy: ±${certificate.geoLocationLock.accuracyMeters} meters
- Address: ${certificate.geoLocationLock.address}
- Device Metadata Hash: ${certificate.deviceMetadataHash}

CUSTODIAN DECLARATION:
${certificate.custodianDeclaration}

LEGAL ADMISSIBILITY:
${certificate.legalAdmissibilityStatement}
================================================================================
`;
    navigator.clipboard.writeText(text);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleCopyOfflineSms = () => {
    if (erssPacket?.offlineSmsPayload) {
      navigator.clipboard.writeText(erssPacket.offlineSmsPayload);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bsa-print-target bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-7 max-w-2xl w-full text-slate-100 shadow-2xl relative my-6">
        {/* Top Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-red-950 text-red-300 border border-red-800/60 px-2 py-0.5 rounded">
                  Legal Forensic Evidence
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{certificate.certificateId}</span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                Court Admissible Forensic & ERSS-112 Dossier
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

        {/* Tab Switcher: BSA Certificate vs ERSS-112 Packet */}
        <div className="mt-3 flex bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('BSA_CERT')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'BSA_CERT'
                ? 'bg-slate-800 text-white shadow border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>BSA 2023 Sec. 63(4) Certificate</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ERSS_PACKET')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'ERSS_PACKET'
                ? 'bg-slate-800 text-white shadow border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-red-400" />
            <span>ERSS-112 National Packet & SMS Fallback</span>
          </button>
        </div>

        {/* CONTENT TAB 1: BSA 2023 SECTION 63(4) CERTIFICATE */}
        {activeTab === 'BSA_CERT' ? (
          <div className="mt-4 space-y-3 text-xs">
            {/* Legal Certificate Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-[11px] text-slate-300 space-y-2.5 max-h-[340px] overflow-y-auto">
              <div className="text-center pb-2 border-b border-slate-800 text-slate-400 font-sans">
                <span className="font-extrabold text-white text-xs block">
                  GOVERNMENT OF INDIA • JUDICIAL ADMISSIBILITY
                </span>
                <span className="text-[10px] text-emerald-400">
                  Section 63(4) of Bharatiya Sakshya Adhiniyam, 2023
                </span>
              </div>

              {/* SHA-256 Digest Display */}
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] font-sans font-semibold text-slate-400 uppercase tracking-wider block">
                  SHA-256 Tamper-Proof Cryptographic Digest:
                </span>
                <div className="text-emerald-400 break-all select-all font-mono font-bold text-[10px] bg-slate-950 p-1.5 rounded border border-emerald-900/50">
                  {certificate.evidenceSha256}
                </div>
                <span className="text-[9px] text-slate-500 font-sans block">
                  Calculated natively via Web Cryptography API (SubtleCrypto SHA-256).
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">IST TIMESTAMP:</span>
                  <span className="text-slate-200">{certificate.incidentTimestampIst}</span>
                </div>
                <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">UTC TIMESTAMP:</span>
                  <span className="text-slate-200">{certificate.incidentTimestampUtc}</span>
                </div>
              </div>

              <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800 text-[10px]">
                <span className="text-slate-500 block">SPATIAL GPS LOCK:</span>
                <span className="text-amber-300">
                  {certificate.geoLocationLock.lat.toFixed(5)}° N, {certificate.geoLocationLock.lng.toFixed(5)}° E (±{certificate.geoLocationLock.accuracyMeters}m)
                </span>
                <span className="text-slate-400 block mt-0.5 truncate">{certificate.geoLocationLock.address}</span>
              </div>

              <div className="bg-slate-900/40 p-2 rounded-lg border border-slate-800/80 text-[10px]">
                <span className="text-slate-500 block font-semibold mb-0.5">STATUTORY CUSTODIAN ATTESTATION:</span>
                <p className="text-slate-400 font-sans leading-relaxed text-[10px]">
                  "{certificate.custodianDeclaration}"
                </p>
              </div>

              <div className="text-[9px] text-emerald-300/90 font-sans bg-emerald-950/30 p-2 rounded border border-emerald-800/30">
                ⚖️ <strong>Legal Validity:</strong> Eliminates reliance on oral testimony under Section 63(4). Meets standard requirements for police charge-sheets and judicial proceedings.
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyCertificate}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-slate-700"
              >
                {copiedHash ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedHash ? 'Certificate Copied!' : 'Copy Full Legal Certificate'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Dossier</span>
              </button>
            </div>
          </div>
        ) : (
          /* CONTENT TAB 2: ERSS-112 NATIONAL PACKET & OFFLINE SMS */
          <div className="mt-4 space-y-3 text-xs">
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-red-400" />
                  MHA Unified 112 Protocol (Police, Ambulance, Fire, Women Helpline)
                </span>
                <span className="text-[10px] bg-red-950 text-red-300 px-2 py-0.5 rounded font-mono">
                  112 ERSS
                </span>
              </div>

              {/* Victim ICE & Medical Tag */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-slate-500 text-[10px] block">CITIZEN NAME & PHONE:</span>
                  <span className="text-slate-100 font-semibold">{erssPacket?.victimDetails.name}</span>
                  <span className="text-slate-400 block text-[10px]">{erssPacket?.victimDetails.phone}</span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-slate-500 text-[10px] block">ICE BLOOD GROUP & MEDICAL:</span>
                  <span className="text-red-400 font-bold">{erssPacket?.victimDetails.iceBloodGroup}</span>
                  <span className="text-slate-400 block text-[10px] truncate">{erssPacket?.victimDetails.emergencyNotes}</span>
                </div>
              </div>

              {/* OFFLINE SMS / DTMF FALLBACK PROTOCOL */}
              <div className="bg-slate-900 p-2.5 rounded-xl border border-amber-800/40 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                    Offline SMS / DTMF Gateway Fallback (Tunnel & Rural Highways)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyOfflineSms}
                    className="text-[10px] text-amber-400 hover:text-amber-200 underline flex items-center gap-1"
                  >
                    {copiedSms ? '✓ Copied' : 'Copy SMS'}
                  </button>
                </div>
                <div className="font-mono text-[10px] bg-black/60 p-2 rounded text-slate-300 break-all select-all border border-slate-800">
                  {erssPacket?.offlineSmsPayload || 'ERSS112*LOC:18.5204,73.8567*ICE:B+*TRG:VOICE'}
                </div>
                <span className="text-[9px] text-slate-500 block leading-tight">
                  When mobile data drops in underpasses or remote roads, Niswara auto-dispatches this compact string via standard SMS to 112 gateway.
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex gap-2 pt-1">
              <a
                href="tel:112"
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-lg shadow-red-950/50"
              >
                <span>Dial 112 ERSS National Helpline</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(erssPacket, null, 2));
                  setCopiedPacket(true);
                  setTimeout(() => setCopiedPacket(false), 2000);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium border border-slate-700"
              >
                {copiedPacket ? '✓ JSON Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
