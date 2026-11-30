import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Zap,
  Download,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react';
import { dispatchService } from '../services/dispatchService';
import { API_BASE } from '../config/api';

interface N8nSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const N8nSettingsModal: React.FC<N8nSettingsModalProps> = ({ isOpen, onClose }) => {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [testStatus, setTestStatus] = useState<{
    loading: boolean;
    success?: boolean;
    message?: string;
  }>({ loading: false });

  useEffect(() => {
    if (isOpen) {
      const settings = dispatchService.getSettings();
      setWebhookUrl(settings.n8nWebhookUrl || '');
      setTestStatus({ loading: false });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    const settings = dispatchService.getSettings();
    dispatchService.saveSettings({
      ...settings,
      n8nWebhookUrl: webhookUrl.trim(),
    });
    alert('n8n Webhook URL saved successfully! All future emergency alerts will auto-forward to your n8n WhatsApp workflow.');
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim()) {
      alert('Please enter your n8n Webhook URL first.');
      return;
    }

    setTestStatus({ loading: true });
    try {
      const res = await fetch(`${API_BASE}/dispatch/n8n`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          victimName: 'Ananya Sharma (Test Emergency)',
          victimPhone: '+91 98231 44521',
          recipientName: 'Family Responder',
          recipientPhone: '919823100000',
          covertTriggerPhrase: 'Papa, laal wali chabi table pe rakhi hai',
          location: {
            lat: 18.5204,
            lng: 73.8567,
            address: 'Shivaji Nagar, Pune, Maharashtra',
          },
          cellTower: {
            carrierName: 'Jio 5G / Airtel 4G',
            towerName: 'BTS-PUN-CENTRAL-7281',
            distanceMeters: 280,
          },
          bloodGroup: 'B+',
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setTestStatus({
          loading: false,
          success: true,
          message: `✅ Webhook Connected! Status ${data.statusCode}. n8n acknowledged the payload.`,
        });
      } else {
        setTestStatus({
          loading: false,
          success: false,
          message: `⚠️ Connected with note: ${data.message || data.error || 'Check n8n is active'}`,
        });
      }
    } catch (err: any) {
      setTestStatus({
        loading: false,
        success: false,
        message: `❌ Failed to connect: ${err.message}. Make sure your n8n instance is running.`,
      });
    }
  };

  const handleDownloadWorkflow = () => {
    window.open(`${API_BASE}/dispatch/n8n-workflow-download`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl p-6 sm:p-8 max-w-xl w-full text-slate-100 shadow-2xl relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white text-lg w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
            <MessageSquare className="w-6 h-6 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-extrabold text-white">
                n8n Automated WhatsApp Script
              </h3>
              <span className="text-[10px] bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                Plug &amp; Play Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Pre-built scripts ready for WhatsApp Cloud API, Twilio, or n8n Webhook
            </p>
          </div>
        </div>

        {/* Explainer Box */}
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 mb-5 text-xs text-slate-300 leading-relaxed">
          <p className="flex items-start gap-2">
            <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Ready for Paid or Free Tier:</strong> Because official WhatsApp API requires Meta business verification / balance, this script is <strong>100% written and pre-wired</strong>. As soon as you add your webhook or API key, messages dispatch automatically with zero code changes!
            </span>
          </p>
        </div>

        {/* 1-Click Workflow Download */}
        <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-950 to-slate-900 border border-emerald-500/30 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-white block">
              Download Pre-Built n8n Workflow JSON
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Contains: Webhook Node $\rightarrow$ Clean GPS Formatter $\rightarrow$ Meta WhatsApp Cloud API Node
            </span>
          </div>
          <button
            onClick={handleDownloadWorkflow}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-lg shadow-emerald-950/50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download JSON</span>
          </button>
        </div>

        {/* Webhook Input Field */}
        <div className="space-y-3 mb-5">
          <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
            Your n8n Webhook URL
          </label>
          <div className="relative">
            <input
              type="url"
              placeholder="e.g. http://localhost:5678/webhook/niswara-sos or https://n8n.yourdomain.com/webhook/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>
          <p className="text-[10px] text-slate-500">
            If you don't have n8n running right now, you can leave this blank. Niswara automatically handles simulated dispatch and 1-click WhatsApp links!
          </p>
        </div>

        {/* Test Status feedback */}
        {testStatus.message && (
          <div className={`mb-4 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
            testStatus.success
              ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-200'
              : 'bg-amber-950/60 border border-amber-800 text-amber-200'
          }`}>
            <span>{testStatus.message}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={handleTestWebhook}
            disabled={testStatus.loading}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{testStatus.loading ? 'Testing...' : 'Test Webhook'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-950/40 transition flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save &amp; Arm n8n</span>
          </button>
        </div>
      </div>
    </div>
  );
};
