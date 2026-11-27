import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Shield,
  Sparkles,
  Heart,
  GitBranch,
  ExternalLink,
} from 'lucide-react';
import type {
  IncidentLog,
  LanguageCode,
  ShieldState,
  TranscriptItem,
  TriggerSource,
  TrustedContact,
} from './types';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PhoneSimulator } from './components/PhoneSimulator';
import { FamilyDashboard } from './components/FamilyDashboard';
import { HowItWorks } from './components/HowItWorks';
import { CompetitorTable } from './components/CompetitorTable';
import { audioEngine } from './utils/audioEngine';
import { extractThreatKeywords } from './utils/phoneticMatcher';

export function App() {
  // Shield & Alert States
  const [shieldState, setShieldState] = useState<ShieldState>('ARMED_CAMOUFLAGE');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>('hi-IN');
  const [secretPhrase, setSecretPhrase] = useState('Papa, laal wali chabi table pe rakhi hai');
  const [safePhrase, setSafePhrase] = useState('Sab theek hai, main ghar pahunch gayi');
  const [safePin, setSafePin] = useState('1234');

  // Audio & Noise State
  const [currentDb, setCurrentDb] = useState(42);
  const [isTrafficNoiseOn, setIsTrafficNoiseOn] = useState(false);
  const [preBufferCountdown, setPreBufferCountdown] = useState(15);

  // Trusted Contacts
  const [trustedContacts] = useState<TrustedContact[]>([
    { id: '1', name: 'Maa', phone: '+91 98231 XXXXX', relation: 'Mother' },
    { id: '2', name: 'Aarav', phone: '+91 97120 XXXXX', relation: 'Brother / Emergency Contact' },
  ]);

  // Transcripts & Incident Logs
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([
    {
      id: 'init-1',
      timestamp: '23:41:50',
      text: 'Auto me baith gayi hoon, ghar nikal rahi hoon.',
      isThreat: false,
      threatKeywords: [],
      confidence: 0.94,
      speaker: 'user',
    },
  ]);

  const [incidentLogs, setIncidentLogs] = useState<IncidentLog[]>([]);

  // Pre-buffer 15-second countdown timer
  const preBufferIntervalRef = useRef<number | null>(null);

  // Start live microphone decibel monitoring on mount
  useEffect(() => {
    let unmounted = false;
    audioEngine.startMicrophoneMonitoring((db, isSpike) => {
      if (unmounted) return;
      setCurrentDb(db);
      if (isSpike && shieldState !== 'EMERGENCY_TRIGGERED') {
        triggerEmergency('ACOUSTIC_SPIKE', 'Acoustic scream / crash spike (>85 dB)', 0.98);
      }
    });

    return () => {
      unmounted = true;
      audioEngine.stopMicrophoneMonitoring();
    };
  }, [shieldState]);

  // Handle 15-second Pre-Buffer countdown
  useEffect(() => {
    if (shieldState === 'PRE_BUFFER') {
      setPreBufferCountdown(15);
      if (preBufferIntervalRef.current) clearInterval(preBufferIntervalRef.current);

      preBufferIntervalRef.current = window.setInterval(() => {
        setPreBufferCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(preBufferIntervalRef.current!);
            // Silent clearing: no distress words heard -> return to armed state
            setShieldState('ARMED_CAMOUFLAGE');
            return 15;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (preBufferIntervalRef.current) {
        clearInterval(preBufferIntervalRef.current);
        preBufferIntervalRef.current = null;
      }
    }

    return () => {
      if (preBufferIntervalRef.current) clearInterval(preBufferIntervalRef.current);
    };
  }, [shieldState]);

  // Add transcript record
  const handleTranscriptRecorded = (text: string, isUser: boolean) => {
    if (!text) return;
    const threats = extractThreatKeywords(text);
    const hasThreat = threats.length > 0;

    const newItem: TranscriptItem = {
      id: `tr-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      text,
      isThreat: hasThreat,
      threatKeywords: threats,
      confidence: 0.92,
      speaker: isUser ? 'user' : 'surroundings',
    };

    setTranscripts((prev) => [...prev.slice(-30), newItem]);

    // If pre-buffer was active and a distress word is heard, escalate to full emergency!
    if (shieldState === 'PRE_BUFFER' && hasThreat) {
      triggerEmergency('VOICE_PHRASE', text, 0.95);
    }
  };

  // Trigger Emergency Action
  const triggerEmergency = (source: TriggerSource, text?: string, confidence?: number) => {
    if (shieldState === 'EMERGENCY_TRIGGERED') return;

    setShieldState('EMERGENCY_TRIGGERED');
    audioEngine.playResponderAlertChime();

    const newLog: IncidentLog = {
      id: `INC-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      triggerSource: source,
      confidenceScore: confidence || 0.95,
      triggerText: text || secretPhrase,
      acousticLevel: currentDb,
      status: 'ACTIVE',
      coordinates: {
        lat: 18.5204,
        lng: 73.8567,
        locationName: 'Shivaji Nagar, Pune',
      },
    };

    setIncidentLogs((prev) => [newLog, ...prev]);
  };

  // Resolve Emergency Action
  const resolveEmergency = () => {
    setShieldState('ARMED_CAMOUFLAGE');
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });

    if (incidentLogs.length > 0) {
      setIncidentLogs((prev) =>
        prev.map((log, i) =>
          i === 0
            ? {
                ...log,
                status: 'RESOLVED',
                deactivatedAt: new Date().toLocaleTimeString(),
              }
            : log
        )
      );
    }
  };

  // Acknowledge Rescue Action
  const handleAcknowledgeRescue = () => {
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.5 },
    });
    alert(
      'Rescue Acknowledged! Police PCR Van MH-12-PA-402 and Family Contacts notified. Rescue protocol in progress.'
    );
  };

  const scrollToSimulator = () => {
    const el = document.getElementById('try-live');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-gray-100 selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Top Navigation Bar */}
      <Navbar
        onLaunchStealth={() => {
          setShieldState('ARMED_CAMOUFLAGE');
          scrollToSimulator();
        }}
        isArmed={shieldState !== 'DISARMED'}
      />

      <main className="flex-1">
        {/* Section 1: Hero & Impact Banner */}
        <Hero onTryClick={scrollToSimulator} />

        {/* Section 2: Core Interactive Split-Screen Simulator */}
        <section id="try-live" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Interactive Split-Screen Testbed
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Experience Niswara Live: Victim vs. Family Responder
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-400">
              Test end-to-end covert safety in real-time. Speak into your microphone or use the{' '}
              <span className="text-emerald-400 font-medium">Demo Voice Injector</span> below the
              phone to test with zero friction.
            </p>
          </div>

          {/* SPLIT-SCREEN CONTAINER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT PANEL: User Mobile Simulator (4 cols on desktop) */}
            <div className="lg:col-span-5 w-full flex justify-center">
              <PhoneSimulator
                shieldState={shieldState}
                setShieldState={setShieldState}
                selectedLanguage={selectedLanguage}
                setSelectedLanguage={setSelectedLanguage}
                secretPhrase={secretPhrase}
                setSecretPhrase={setSecretPhrase}
                safePhrase={safePhrase}
                setSafePhrase={setSafePhrase}
                safePin={safePin}
                setSafePin={setSafePin}
                trustedContacts={trustedContacts}
                currentDb={currentDb}
                isTrafficNoiseOn={isTrafficNoiseOn}
                setIsTrafficNoiseOn={setIsTrafficNoiseOn}
                preBufferCountdown={preBufferCountdown}
                triggerEmergency={triggerEmergency}
                resolveEmergency={resolveEmergency}
                onTranscriptRecorded={handleTranscriptRecorded}
              />
            </div>

            {/* RIGHT PANEL: Live Family Responder Command Dashboard (7 cols on desktop) */}
            <div className="lg:col-span-7 w-full">
              <FamilyDashboard
                shieldState={shieldState}
                incidentLogs={incidentLogs}
                transcripts={transcripts}
                trustedContacts={trustedContacts}
                onAcknowledgeRescue={handleAcknowledgeRescue}
              />
            </div>
          </div>
        </section>

        {/* Section 3: Engineering Pipeline (How It Works) */}
        <HowItWorks />

        {/* Section 4: Competitive Comparison Matrix */}
        <CompetitorTable />

        {/* Section 5: National Mission & Impact in India */}
        <section id="impact" className="py-16 bg-[#0B0F19] border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-800/40">
                A Mission For Bharat
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-3">
                Built to Protect India’s Vulnerable Citizens
              </h2>
              <p className="mt-2 text-slate-400 text-sm">
                No app can protect you if reaching for your phone triggers violence. Niswara is
                crafted specifically for Indian realities.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">5.4 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Night-Shift & BPO Workers</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Tech parks in Bengaluru, Pune, Gurugram, Hyderabad, Noida, and Chennai where
                  late-night cab and auto travel carries real safety anxieties.
                </p>
              </div>

              <div className="p-6 rounded-2xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">1.2 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Gig Delivery & Transit Partners</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Zomato, Swiggy, Blinkit, and Uber/Ola drivers navigating poorly lit roads after
                  midnight with zero defense during robbery or harassment.
                </p>
              </div>

              <div className="p-6 rounded-2xl glass-card border border-slate-800 hover:border-emerald-500/40 transition">
                <div className="text-emerald-400 font-extrabold text-3xl mb-1">4.8 Crore+</div>
                <h4 className="font-bold text-slate-100 text-sm">Senior Citizens Living Alone</h4>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Elderly parents who cannot navigate complex touchscreen apps during a home
                  intruder or sudden medical collapse. Simple spoken words summon rescue.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-10 px-4 sm:px-6 lg:px-8 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-200 text-sm">Niswara (निःस्वर)</span>
              <p className="text-[11px] text-slate-500">
                AI Covert Voice-Trigger Personal Safety Shield for India
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span className="text-[11px]">100% Client-Side React 19 + Vite + Tailwind CSS</span>
            <span>•</span>
            <span className="text-[11px]">Zero Server Dependency</span>
            <span>•</span>
            <a
              href="https://github.com/Mallu722/niswara"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-slate-300 hover:text-emerald-400 transition"
            >
              <GitBranch className="w-4 h-4" />
              <span>Mallu722/niswara</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
            <span>Crafted with</span>
            <Heart className="w-3 h-3 text-red-500 fill-current" />
            <span>for Bharat's Safety</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
