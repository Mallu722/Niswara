import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  ShieldAlert,
  Mic,
  Volume2,
  VolumeX,
  Lock,
  Unlock,
  Battery,
  Wifi,
  Sparkles,
  UserCheck,
  AlertTriangle,
  Radio,
  Zap,
  Plus,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import type { LanguageCode, ShieldState, TriggerSource, TrustedContact, UserProfile } from '../types';
import { SUPPORTED_LANGUAGES, speechEngine } from '../utils/speechEngine';
import { evaluateSecretPhraseMatch } from '../utils/phoneticMatcher';
import { audioEngine } from '../utils/audioEngine';
import { scorePhraseStrength, type PhraseStrengthResult } from '../utils/phraseStrengthScorer';

interface PhoneSimulatorProps {
  shieldState: ShieldState;
  setShieldState: (state: ShieldState) => void;
  currentUser: UserProfile | null;
  onUpdateUser: (updates: Partial<UserProfile>) => void;
  selectedLanguage: LanguageCode;
  setSelectedLanguage: (lang: LanguageCode) => void;
  secretPhrase: string;
  setSecretPhrase: (phrase: string) => void;
  safePhrase: string;
  setSafePhrase: (phrase: string) => void;
  safePin: string;
  setSafePin: (pin: string) => void;
  trustedContacts: TrustedContact[];
  currentDb: number;
  isTrafficNoiseOn: boolean;
  setIsTrafficNoiseOn: (on: boolean) => void;
  preBufferCountdown: number;
  triggerEmergency: (source: TriggerSource, text?: string, confidence?: number) => void;
  resolveEmergency: () => void;
  onTranscriptRecorded: (text: string, isUser: boolean, isFinal?: boolean) => void;
  onEvidenceRecorded?: (blob: Blob, durationSec: number, snippet?: string) => void;
  recordingCountdown?: number | null;
  onRecordingCountdown?: (sec: number | null) => void;
}

export const PhoneSimulator: React.FC<PhoneSimulatorProps> = ({
  shieldState,
  setShieldState,
  currentUser,
  onUpdateUser,
  selectedLanguage,
  setSelectedLanguage,
  secretPhrase,
  setSecretPhrase,
  safePhrase,
  setSafePhrase,
  safePin,
  setSafePin,
  trustedContacts,
  currentDb,
  isTrafficNoiseOn,
  setIsTrafficNoiseOn,
  preBufferCountdown,
  triggerEmergency,
  resolveEmergency,
  onTranscriptRecorded,
  onEvidenceRecorded,
  recordingCountdown,
  onRecordingCountdown,
}) => {
  const [activeTab, setActiveTab] = useState<'SETUP' | 'CAMOUFLAGE'>('CAMOUFLAGE');
  const [isRecordingPhrase, setIsRecordingPhrase] = useState(false);
  const [liveHeardText, setLiveHeardText] = useState('');
  const [lastMatchScore, setLastMatchScore] = useState<number | null>(null);
  const [showDisarmModal, setShowDisarmModal] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [enteredSafeWord, setEnteredSafeWord] = useState('');
  const [disarmError, setDisarmError] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [micStatus, setMicStatus] = useState<'STANDBY' | 'LISTENING' | 'ERROR' | 'UNSUPPORTED'>('STANDBY');
  const [phraseStrength, setPhraseStrength] = useState<PhraseStrengthResult | null>(null);
  const [isBlackoutMode, setIsBlackoutMode] = useState(false);

  // Contact add drawer state
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRelation, setNewContactRelation] = useState('Family');

  const preBufferTimerRef = useRef<number | null>(null);
  const recordingTimerIdRef = useRef<number | null>(null);
  const recordingTimeoutRef = useRef<number | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const currentTriggerTranscriptRef = useRef<string>('');

  // Keep clock updated for realistic lock screen
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
      );
      setCurrentDate(
        now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // When state transitions to ARMED or EMERGENCY, switch phone display to CAMOUFLAGE
  useEffect(() => {
    if (shieldState === 'ARMED_CAMOUFLAGE' || shieldState === 'EMERGENCY_TRIGGERED' || shieldState === 'PRE_BUFFER') {
      setActiveTab('CAMOUFLAGE');
    }
    // Unlock recording when armed or in normal standby
    if (shieldState === 'ARMED_CAMOUFLAGE' || shieldState === 'DISARMED') {
      isRecordingLockedRef.current = false;
    }
  }, [shieldState]);

  // Strict Single-Trigger Lock: Guarantees exactly ONE 30-second recording per emergency
  const isRecordingLockedRef = useRef(false);

  // 100% Hands-Free Continuous Voice Guard
  // Listens continuously in RAM while armed. Zero touch required.
  const handleTriggerWith30sAudio = (triggerTranscript: string, score: number) => {
    // PREVENT MULTIPLE / LOOP RECORDINGS: If already recording or triggered, reject duplicate calls
    if (isRecordingLockedRef.current || shieldState === 'EMERGENCY_TRIGGERED') {
      return;
    }
    isRecordingLockedRef.current = true;
    currentTriggerTranscriptRef.current = triggerTranscript;
    recordingStartTimeRef.current = Date.now();

    triggerEmergency('VOICE_PHRASE', triggerTranscript, score);

    // EXACTLY ONE 30-SECOND POST-TRIGGER AMBIENT AUDIO EVIDENCE (Zero-Touch):
    // Captures all audio & conversation spoken for 30 seconds after the trigger phrase,
    // then automatically dispatches the 30-second audio clip to parents' numbers!
    if (onRecordingCountdown) onRecordingCountdown(30);

    audioEngine.startVoiceRecording().then((recStarted) => {
      if (recStarted) {
        let secondsLeft = 30;
        const timerId = window.setInterval(() => {
          secondsLeft -= 1;
          if (onRecordingCountdown) onRecordingCountdown(secondsLeft > 0 ? secondsLeft : null);
          if (secondsLeft <= 0) {
            clearInterval(timerId);
            recordingTimerIdRef.current = null;
          }
        }, 1000);
        recordingTimerIdRef.current = timerId;

        recordingTimeoutRef.current = window.setTimeout(async () => {
          if (recordingTimerIdRef.current) {
            clearInterval(recordingTimerIdRef.current);
            recordingTimerIdRef.current = null;
          }
          recordingTimeoutRef.current = null;
          if (onRecordingCountdown) onRecordingCountdown(null);
          const full30sRec = await audioEngine.stopVoiceRecording(30);
          if (full30sRec && onEvidenceRecorded) {
            onEvidenceRecorded(
              full30sRec.blob,
              30,
              `${triggerTranscript} (30s Post-Trigger Ambient Conversation)`
            );
          }
        }, 30000);
      }
    }).catch((e) => {
      console.warn('Auto 30s voice recording error:', e);
      isRecordingLockedRef.current = false;
    });
  };

  // Demo Video Fast-Forward: Finish recording immediately and dispatch without waiting 30s
  const handleFastForwardRecording = async () => {
    if (recordingTimerIdRef.current) {
      clearInterval(recordingTimerIdRef.current);
      recordingTimerIdRef.current = null;
    }
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
      recordingTimeoutRef.current = null;
    }
    if (onRecordingCountdown) onRecordingCountdown(null);

    const elapsed = Math.max(2, Math.round((Date.now() - recordingStartTimeRef.current) / 1000));
    const rec = await audioEngine.stopVoiceRecording(elapsed);
    if (rec && onEvidenceRecorded) {
      onEvidenceRecorded(
        rec.blob,
        rec.durationSec,
        `${currentTriggerTranscriptRef.current || secretPhrase} (Post-Trigger Ambient Evidence)`
      );
    }
  };

  useEffect(() => {
    const shouldListen =
      shieldState === 'ARMED_CAMOUFLAGE' || shieldState === 'PRE_BUFFER';

    if (shouldListen) {
      speechEngine.setLanguage(selectedLanguage);
      const started = speechEngine.start(
        (transcript, isFinal) => {
          setLiveHeardText(transcript);
          onTranscriptRecorded(transcript, true, Boolean(isFinal));

          // Evaluate with Indian Phonetic Engine
          const match = evaluateSecretPhraseMatch(transcript, secretPhrase);
          setLastMatchScore(match.score);

          if (match.status === 'TRIGGER') {
            handleTriggerWith30sAudio(transcript, match.score);
          } else if (match.status === 'PRE_BUFFER' && shieldState !== 'PRE_BUFFER') {
            setShieldState('PRE_BUFFER');
          }
        },
        (status) => {
          if (status === 'LISTENING') setMicStatus('LISTENING');
          else if (status === 'ERROR') setMicStatus('ERROR');
        }
      );

      if (started) setMicStatus('LISTENING');

      return () => {
        speechEngine.stop();
        setMicStatus('STANDBY');
      };
    } else {
      speechEngine.stop();
      setMicStatus('STANDBY');
    }
  }, [shieldState, selectedLanguage, secretPhrase, onTranscriptRecorded, triggerEmergency, setShieldState, onEvidenceRecorded]);

  const handleRequestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());

      setMicStatus('LISTENING');
      speechEngine.start(
        (transcript, isFinal) => {
          setLiveHeardText(transcript);
          onTranscriptRecorded(transcript, true, Boolean(isFinal));
          const match = evaluateSecretPhraseMatch(transcript, secretPhrase);
          setLastMatchScore(match.score);
          if (match.status === 'TRIGGER') {
            handleTriggerWith30sAudio(transcript, match.score);
          } else if (match.status === 'PRE_BUFFER' && shieldState !== 'PRE_BUFFER') {
            setShieldState('PRE_BUFFER');
          }
        },
        (status) => {
          if (status === 'LISTENING') setMicStatus('LISTENING');
          else if (status === 'ERROR') setMicStatus('ERROR');
          else if (status === 'UNSUPPORTED') setMicStatus('UNSUPPORTED');
        }
      );
    } catch (err) {
      console.warn('Microphone permission request failed:', err);
      setMicStatus('ERROR');
      alert('Microphone permission was blocked. Please tap the lock 🔒 or site settings icon in your browser address bar and enable Microphone.');
    }
  };
  useEffect(() => {
    if (shieldState === 'PRE_BUFFER') {
      if (preBufferTimerRef.current) clearInterval(preBufferTimerRef.current);
    } else {
      if (preBufferTimerRef.current) {
        clearInterval(preBufferTimerRef.current);
        preBufferTimerRef.current = null;
      }
    }
    return () => {
      if (preBufferTimerRef.current) clearInterval(preBufferTimerRef.current);
    };
  }, [shieldState]);

  // Handle Live Mic phrase recording in setup wizard
  const handleToggleRecordPhrase = () => {
    if (isRecordingPhrase) {
      speechEngine.stop();
      setIsRecordingPhrase(false);
    } else {
      speechEngine.setLanguage(selectedLanguage);
      setIsRecordingPhrase(true);
      speechEngine.start((text) => {
        if (text) {
          setSecretPhrase(text);
          onUpdateUser({ secretPhrase: text });
          setIsRecordingPhrase(false);
          speechEngine.stop();
        }
      });
    }
  };

  // Add trusted contact handler (persistent)
  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;

    const newContact: TrustedContact = {
      id: `cnt_${Date.now()}`,
      name: newContactName.trim(),
      phone: newContactPhone.trim(),
      relation: newContactRelation,
    };

    const updated = [...trustedContacts, newContact];
    onUpdateUser({ trustedContacts: updated });
    setNewContactName('');
    setNewContactPhone('');
    setShowAddContact(false);
  };

  const handleDeleteContact = (id: string) => {
    const updated = trustedContacts.filter((c) => c.id !== id);
    onUpdateUser({ trustedContacts: updated });
  };

  // Verbal voice confirmation on saving setup
  const handleSaveAndArm = async () => {
    onUpdateUser({
      secretPhrase,
      safePhrase,
      safePin,
      language: selectedLanguage,
    });
    setShieldState('ARMED_CAMOUFLAGE');
    setActiveTab('CAMOUFLAGE');
    setIsBlackoutMode(true);

    const confirmationText =
      'Aapka secret phrase save ho gaya hai. Bina kisi awaaz ya screen light ke aapke family contacts ko live location aur audio chala jayega.';
    await speechEngine.speakIndianConfirmation(confirmationText, selectedLanguage);
  };

  // Safe disarm handler (with Anti-Hostage Duress PIN support)
  const handleDisarmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pinMatches = enteredPin.trim() === safePin.trim();
    const isDuressPin = enteredPin.trim() === '9999' || enteredPin.trim() === '0000';
    const safeWordSim = evaluateSecretPhraseMatch(enteredSafeWord, safePhrase).score >= 0.7;
    const isCoercedSafeWord = evaluateSecretPhraseMatch(enteredSafeWord, 'Sab theek hai sir').score >= 0.7;

    // Duress PIN entered: Pretend to disarm peacefully to fool the attacker,
    // but secretly escalate silent SOS to family dashboard!
    if (isDuressPin || isCoercedSafeWord) {
      audioEngine.playSafeDisarmChime();
      setShowDisarmModal(false);
      setEnteredPin('');
      setEnteredSafeWord('');
      setDisarmError('');
      // Trigger silent forced hostage SOS
      triggerEmergency('VOICE_PHRASE', '🚨 DURESS ALERT: Hostage entered forced disarm PIN (9999)', 0.99);
      return;
    }

    if (pinMatches || safeWordSim) {
      audioEngine.playSafeDisarmChime();
      resolveEmergency();
      setShowDisarmModal(false);
      setEnteredPin('');
      setEnteredSafeWord('');
      setDisarmError('');
      setShieldState('ARMED_CAMOUFLAGE');
    } else {
      setDisarmError('Galat PIN ya Safe-word. Kripya dobara koshish karein (Duress PIN: 9999).');
    }
  };

  // Traffic noise simulation toggle
  const toggleTrafficNoise = () => {
    if (isTrafficNoiseOn) {
      audioEngine.stopTrafficSimulation();
      setIsTrafficNoiseOn(false);
    } else {
      audioEngine.startTrafficSimulation(0.35);
      setIsTrafficNoiseOn(true);
    }
  };

  // Judge Demo Injections
  const handleDemoTest = (type: 1 | 2 | 3 | 4) => {
    if (type === 1) {
      const sample = 'Meri table par chabi nahi mil rahi';
      setLiveHeardText(sample);
      onTranscriptRecorded(sample, false);
      const match = evaluateSecretPhraseMatch(sample, secretPhrase);
      setLastMatchScore(match.score);
    } else if (type === 2) {
      const sample = 'Papa chabi table pe hai';
      setLiveHeardText(sample);
      onTranscriptRecorded(sample, true);
      const match = evaluateSecretPhraseMatch(sample, secretPhrase);
      setLastMatchScore(match.score);
      setShieldState('PRE_BUFFER');
    } else if (type === 3) {
      const sample = secretPhrase || 'Papa, laal wali chabi table pe rakhi hai';
      setLiveHeardText(sample);
      onTranscriptRecorded(sample, true);
      const match = evaluateSecretPhraseMatch(sample, secretPhrase);
      setLastMatchScore(match.score);
      handleTriggerWith30sAudio(sample, match.score);
    } else if (type === 4) {
      onTranscriptRecorded('⚡ [ACOUSTIC CRASH SPIKE: 88.4 dB DETECTED]', true);
      triggerEmergency('ACOUSTIC_SPIKE', 'Acoustic scream / impact spike (>88 dB)', 0.99);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Device Simulator Header */}
      <div className="w-full flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800 rounded-t-2xl mb-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-semibold text-slate-200">
            {currentUser ? `${currentUser.name}’s Device` : 'User Mobile Simulator'}
          </span>
          <span className="text-slate-400 text-[10px] bg-slate-800 px-1.5 py-0.5 rounded">
            Edge Guard
          </span>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('SETUP')}
            className={`px-2 py-1 rounded text-xs transition ${
              activeTab === 'SETUP'
                ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => {
              setActiveTab('CAMOUFLAGE');
              setIsBlackoutMode(false);
            }}
            className={`px-2 py-1 rounded text-xs transition ${
              activeTab === 'CAMOUFLAGE' && !isBlackoutMode
                ? 'bg-slate-800 text-slate-200 border border-slate-700 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Interactive
          </button>
          <button
            onClick={() => {
              setActiveTab('CAMOUFLAGE');
              setIsBlackoutMode(true);
            }}
            className={`px-2 py-1 rounded text-xs transition flex items-center gap-1 ${
              activeTab === 'CAMOUFLAGE' && isBlackoutMode
                ? 'bg-purple-900/60 text-purple-200 border border-purple-500/50 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="OLED Screen Off Blackout (matches video demo script)"
          >
            <span>🌙</span>
            <span>Blackout</span>
          </button>
        </div>
      </div>

      {/* Realistic Mobile Device Frame */}
      <div className="relative w-full max-w-[340px] h-[640px] bg-[#030712] rounded-[44px] p-3 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700/50 flex flex-col justify-between overflow-hidden">
        {/* Phone Notch & Sensor Bar */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-5 bg-black rounded-b-xl z-30 flex items-center justify-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800"></div>
          <div className="w-10 h-1 bg-slate-800 rounded-full"></div>
          {/* Subtle 3px Stealth Dot */}
          <div
            className={`w-1.5 h-1.5 rounded-full transition-colors ${
              shieldState === 'ARMED_CAMOUFLAGE'
                ? 'bg-emerald-500/80 shadow-[0_0_6px_#10B981]'
                : shieldState === 'PRE_BUFFER'
                ? 'bg-amber-400 shadow-[0_0_6px_#F59E0B]'
                : shieldState === 'EMERGENCY_TRIGGERED'
                ? 'bg-emerald-950/20'
                : 'bg-slate-700'
            }`}
            title="Stealth Guard Sensor"
          ></div>
        </div>

        {/* Status Bar */}
        <div className="flex items-center justify-between px-6 pt-3 text-[11px] font-medium text-slate-400 z-20">
          <span>{currentTime || '23:42'}</span>
          <div className="flex items-center gap-1.5">
            <Wifi className="w-3 h-3" />
            <span className="text-[10px]">5G</span>
            <div className="flex items-center gap-0.5">
              <span className="text-[10px]">88%</span>
              <Battery className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
            </div>
          </div>
        </div>

        {/* SCREEN CONTENT AREA */}
        <div className="flex-1 w-full flex flex-col overflow-y-auto px-4 py-2 z-10 scrollbar-none">
          {activeTab === 'SETUP' ? (
            /* WIZARD SETUP VIEW */
            <div className="flex flex-col gap-3 pt-1 text-xs">
              <div className="text-center pb-1">
                <div className="inline-flex p-2 rounded-xl bg-emerald-500/10 text-emerald-400 mb-1 border border-emerald-500/20">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-100">
                  {currentUser?.name || 'Personal'} Safety Settings
                </h3>
                <p className="text-[11px] text-slate-400">Customized phrases & ICE medical tags saved</p>
              </div>

              {/* Editable Citizen Profile Fields */}
              <div className="grid grid-cols-2 gap-2 p-2 bg-slate-900/60 rounded-xl border border-slate-800">
                <div>
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-0.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={currentUser?.name || ''}
                    onChange={(e) => onUpdateUser({ name: e.target.value })}
                    placeholder="Citizen Name"
                    className="w-full bg-slate-900 text-slate-100 border border-slate-700/80 rounded px-2 py-1 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-0.5">
                    Phone / Emergency ID
                  </label>
                  <input
                    type="tel"
                    value={currentUser?.phone || ''}
                    onChange={(e) => onUpdateUser({ phone: e.target.value })}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full bg-slate-900 text-slate-100 border border-slate-700/80 rounded px-2 py-1 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-1">
                  Vernacular Language
                </label>
                <select
                  value={selectedLanguage}
                  onChange={(e) => {
                    const lang = e.target.value as LanguageCode;
                    setSelectedLanguage(lang);
                    onUpdateUser({ language: lang });
                    const opt = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
                    if (opt) {
                      setSecretPhrase(opt.defaultPhrase);
                      setSafePhrase(opt.deactivationPhrase);
                      onUpdateUser({
                        secretPhrase: opt.defaultPhrase,
                        safePhrase: opt.deactivationPhrase,
                      });
                    }
                  }}
                  className="w-full bg-slate-900/90 text-slate-200 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native} ({lang.label})
                    </option>
                  ))}
                </select>
              </div>

              {/* Secret Covert Phrase */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                    Secret Trigger Phrase
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleRecordPhrase}
                    className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded transition ${
                      isRecordingPhrase
                        ? 'bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse'
                        : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                    }`}
                  >
                    <Mic className="w-3 h-3" />
                    {isRecordingPhrase ? 'Listening...' : 'Record via Mic'}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={secretPhrase}
                  onChange={(e) => {
                    setSecretPhrase(e.target.value);
                    onUpdateUser({ secretPhrase: e.target.value });
                    setPhraseStrength(scorePhraseStrength(e.target.value));
                  }}
                  placeholder="e.g. Papa, laal wali chabi table pe rakhi hai"
                  className="w-full bg-slate-900/90 text-slate-100 border border-slate-700/80 rounded-lg p-2 text-xs focus:outline-none focus:border-emerald-500 resize-none"
                />
                {/* Phrase Strength Meter */}
                {secretPhrase && (() => {
                  const strength = phraseStrength || scorePhraseStrength(secretPhrase);
                  const colorMap: Record<string, string> = {
                    emerald: 'bg-emerald-500',
                    teal: 'bg-teal-400',
                    sky: 'bg-sky-400',
                    amber: 'bg-amber-400',
                    red: 'bg-red-500',
                  };
                  const textColorMap: Record<string, string> = {
                    emerald: 'text-emerald-400',
                    teal: 'text-teal-400',
                    sky: 'text-sky-400',
                    amber: 'text-amber-400',
                    red: 'text-red-400',
                  };
                  const barColor = colorMap[strength.color] ?? 'bg-slate-500';
                  const textColor = textColorMap[strength.color] ?? 'text-slate-400';
                  return (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Phrase Strength:</span>
                        <span className={`font-bold ${textColor}`}>
                          {strength.label} ({strength.score}/100)
                        </span>
                      </div>
                      {/* Bar */}
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${strength.score}%` }}
                        />
                      </div>
                      {/* Score breakdown micro-pills */}
                      <div className="flex gap-1 flex-wrap">
                        {[
                          { label: 'Length', val: strength.details.lengthScore, max: 25 },
                          { label: 'Covert', val: strength.details.uniquenessScore, max: 25 },
                          { label: 'Phonetic', val: strength.details.phoneticScore, max: 25 },
                          { label: 'Hinglish', val: strength.details.diversityScore, max: 25 },
                        ].map((d) => (
                          <span
                            key={d.label}
                            className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700"
                          >
                            {d.label}: {d.val}/{d.max}
                          </span>
                        ))}
                      </div>
                      {/* First tip */}
                      {strength.tips[0] && (
                        <p className={`text-[9px] leading-tight ${textColor} opacity-80`}>
                          💡 {strength.tips[0]}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Safe-Word & PIN */}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-1">
                    Safe-Word Deactivation
                  </label>
                  <input
                    type="text"
                    value={safePhrase}
                    onChange={(e) => {
                      setSafePhrase(e.target.value);
                      onUpdateUser({ safePhrase: e.target.value });
                    }}
                    className="w-full bg-slate-900/90 text-slate-200 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-1">
                    4-Digit PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={safePin}
                    onChange={(e) => {
                      setSafePin(e.target.value);
                      onUpdateUser({ safePin: e.target.value });
                    }}
                    className="w-full text-center tracking-widest bg-slate-900/90 text-slate-200 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* ICE Blood Group & Medical Tag (ERSS-112 Standard) */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-red-400 block mb-1">
                    ICE Blood
                  </label>
                  <select
                    value={currentUser?.bloodGroup || 'B+'}
                    onChange={(e) => onUpdateUser({ bloodGroup: e.target.value })}
                    className="w-full bg-slate-900/90 text-red-300 font-bold border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-red-500"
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
                <div className="col-span-2">
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block mb-1">
                    Medical / Allergy Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Diabetic, Asthma, None"
                    value={currentUser?.emergencyNotes || ''}
                    onChange={(e) => onUpdateUser({ emergencyNotes: e.target.value })}
                    className="w-full bg-slate-900/90 text-slate-200 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Trusted Contacts Manager */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                    Trusted Responders ({trustedContacts.length})
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAddContact(!showAddContact)}
                    className="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>

                {showAddContact && (
                  <form onSubmit={handleAddContact} className="p-2 bg-slate-950 border border-slate-800 rounded-lg mb-2 space-y-1.5">
                    <input
                      type="text"
                      placeholder="Contact Name (e.g. Papa)"
                      value={newContactName}
                      onChange={(e) => setNewContactName(e.target.value)}
                      className="w-full bg-slate-900 text-slate-100 text-[11px] p-1.5 rounded border border-slate-700 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        type="tel"
                        placeholder="Phone (+91 98XXX XXXXX)"
                        value={newContactPhone}
                        onChange={(e) => setNewContactPhone(e.target.value)}
                        className="w-full bg-slate-900 text-slate-100 text-[11px] p-1.5 rounded border border-slate-700 focus:outline-none"
                      />
                      <select
                        value={newContactRelation}
                        onChange={(e) => setNewContactRelation(e.target.value)}
                        className="w-full bg-slate-900 text-slate-100 text-[11px] p-1.5 rounded border border-slate-700 focus:outline-none"
                      >
                        <option value="Family">Family</option>
                        <option value="Friend">Friend</option>
                        <option value="Colleague">Colleague</option>
                        <option value="Emergency">Emergency</option>
                      </select>
                    </div>
                    <div className="flex gap-1 pt-1">
                      <button
                        type="submit"
                        className="flex-1 bg-emerald-600 text-white text-[10px] font-semibold py-1 rounded"
                      >
                        Save Contact
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddContact(false)}
                        className="px-2 bg-slate-800 text-slate-400 text-[10px] rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {trustedContacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between px-2 py-1 bg-slate-900/60 border border-slate-800 rounded text-[11px]"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="text-slate-200 font-medium truncate">{c.name}</span>
                        <span className="text-slate-500 text-[10px]">({c.relation})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400 text-[10px] font-mono">{c.phone}</span>
                        {trustedContacts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(c.id)}
                            className="text-slate-500 hover:text-red-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Save & Arm Button */}
              <button
                onClick={handleSaveAndArm}
                className="w-full mt-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl shadow-lg shadow-emerald-900/40 flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" />
                Save & Arm Stealth Shield
              </button>
            </div>
          ) : (
            /* STEALTH LOCK SCREEN CAMOUFLAGE */
            <div className="flex-1 flex flex-col justify-between py-6 select-none relative">
              {/* Top Lock Indicator */}
              <div className="flex flex-col items-center">
                <Lock className="w-4 h-4 text-slate-600 mb-2" />
                <span className="text-5xl font-extralight tracking-tight text-slate-300">
                  {currentTime || '23:42'}
                </span>
                <span className="text-xs text-slate-500 mt-1">{currentDate || 'Fri, 27 Nov'}</span>
              </div>

              {/* Center Area: True Zero-Light Camouflage / Tap-to-Talk */}
              <div className="flex flex-col items-center justify-center my-auto text-center px-2">
                {shieldState === 'PRE_BUFFER' ? (
                  <div className="p-3 rounded-2xl bg-amber-950/30 border border-amber-600/40 text-amber-300 animate-pulse w-full max-w-[260px]">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold mb-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      Silent Pre-Buffer Active
                    </div>
                    <p className="text-[10px] text-amber-200/80 leading-tight">
                      Borderline match. Silently monitoring for 15s distress cues before notifying family.
                    </p>
                    <div className="mt-2 text-lg font-bold text-amber-400">
                      00:{preBufferCountdown.toString().padStart(2, '0')}
                    </div>
                  </div>
                ) : shieldState === 'EMERGENCY_TRIGGERED' ? (
                  <div className="flex flex-col items-center w-full py-4 text-center">
                    {typeof recordingCountdown === 'number' && recordingCountdown > 0 ? (
                      <div className="w-full max-w-[260px] p-3.5 rounded-2xl bg-gradient-to-r from-red-950 via-rose-950 to-slate-900 border-2 border-red-500 shadow-2xl text-center animate-pulse">
                        <div className="flex items-center justify-center gap-1.5 text-red-200 text-xs font-black uppercase">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                          <span>Recording 30s Ambient Evidence</span>
                        </div>
                        <p className="text-[10px] text-red-300 mt-1 leading-snug">
                          Mic is recording post-trigger conversations for police &amp; parents:
                        </p>
                        <div className="mt-2 text-lg font-black font-mono text-white bg-red-900/90 px-3 py-1 rounded-lg border border-red-500/60 inline-block shadow-inner">
                          00:{recordingCountdown.toString().padStart(2, '0')}
                        </div>
                        <span className="text-[10px] text-emerald-300 font-bold block mt-1.5">
                          ⚡ Auto-dispatching 30s audio to parents at 00:00
                        </span>
                        {/* Demo Fast-Forward Button for Video Presentations */}
                        <button
                          type="button"
                          onClick={handleFastForwardRecording}
                          className="mt-2.5 w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] rounded-xl shadow transition flex items-center justify-center gap-1.5 cursor-pointer hover:scale-102"
                          title="Finish 30s recording immediately for fast demo presentation"
                        >
                          <Zap className="w-3.5 h-3.5 fill-current text-amber-300" />
                          <span>⏩ Fast-Forward: Dispatch Evidence Now</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center opacity-70">
                        <div className="w-12 h-1 bg-slate-800 rounded-full mb-3"></div>
                        <span className="text-xs text-rose-300 font-bold tracking-wider uppercase">
                          ● Stealth Emergency Active
                        </span>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          30s Evidence preserved &amp; Dispatched to Parents
                        </span>
                      </div>
                    )}
                  </div>
                ) : isBlackoutMode ? (
                  /* OLED SCREEN-OFF CAMOUFLAGE (Matches Video Demo Script 100%) */
                  <div className="flex flex-col items-center justify-between w-full h-[380px] py-4 text-center select-none">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 shadow-[0_0_8px_#10B981] mb-2 animate-pulse" />
                      <span className="text-[11px] font-mono text-slate-600 uppercase tracking-widest font-bold">
                        ● OLED Stealth Guard Active
                      </span>
                    </div>

                    <div className="flex flex-col items-center px-4 my-auto">
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        Screen turned completely black for covert protection.
                      </p>
                      <p className="text-[10px] text-slate-600 mt-1">
                        Continuous hands-free mic listening in air...
                      </p>

                      <div className="mt-3 px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-rose-300 font-mono">
                        "{secretPhrase}"
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTriggerWith30sAudio(secretPhrase, 0.98)}
                        className="mt-4 px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95"
                      >
                        <Zap className="w-3.5 h-3.5 fill-current text-amber-300" />
                        <span>Tap to Trigger Secret Phrase</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsBlackoutMode(false)}
                      className="text-[10px] text-slate-600 hover:text-slate-400 underline"
                    >
                      Show Interactive Lockscreen Controls
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center w-full py-2 relative">
                    {/* Ambient pulsing ripple shield */}
                    <div className="relative group flex items-center justify-center my-1">
                      <span className="absolute w-28 h-28 rounded-full bg-rose-500/15 animate-ping duration-1000"></span>
                      <span className="absolute w-24 h-24 rounded-full bg-purple-500/20 animate-pulse"></span>

                      <div className="w-22 h-22 rounded-full flex flex-col items-center justify-center bg-gradient-to-tr from-purple-950/70 via-rose-950/50 to-slate-900/90 border-2 border-rose-500/60 shadow-2xl relative z-10">
                        <ShieldCheck className="w-8 h-8 text-rose-300 animate-pulse" />
                        <span className="text-[9px] font-extrabold mt-1 text-rose-200 uppercase tracking-widest">
                          Hands-Free
                        </span>
                      </div>
                    </div>

                    {/* Mic Status & Guard Indicator */}
                    {typeof recordingCountdown === 'number' && recordingCountdown > 0 ? (
                      <div className="mt-2 w-full max-w-[260px] p-2 rounded-xl bg-red-950/70 border border-red-500/70 text-center animate-pulse">
                        <span className="text-[10px] font-bold text-red-200 flex items-center justify-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                          <span>Recording 30s Evidence: 00:{recordingCountdown.toString().padStart(2, '0')}</span>
                        </span>
                      </div>
                    ) : !speechEngine.isSupported() || micStatus === 'UNSUPPORTED' ? (
                      <div className="mt-2 w-full max-w-[260px] p-2.5 bg-amber-950/80 border border-amber-500/60 rounded-2xl text-center shadow-lg">
                        <span className="text-[11px] text-amber-200 block font-bold leading-tight">
                          📱 Mobile / In-App Browser Detected
                        </span>
                        <span className="text-[10px] text-amber-300/90 block mt-1 leading-snug">
                          Continuous voice listening works best in <strong>Chrome Android</strong>. To test emergency dispatch now:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTriggerWith30sAudio(secretPhrase, 0.98)}
                          className="mt-2 w-full py-2 px-3 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-extrabold rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 hover:scale-105 active:scale-95"
                        >
                          <Zap className="w-3.5 h-3.5 fill-current" />
                          <span>Tap to Test Covert Trigger (SOS)</span>
                        </button>
                      </div>
                    ) : micStatus === 'LISTENING' ? (
                      <div className="mt-2 flex flex-col items-center gap-0.5">
                        <span className="text-[11px] font-bold text-rose-200 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                          <span>Hands-Free Mic Active (Listening in Air)</span>
                        </span>
                        <span className="text-[9px] text-emerald-400 font-mono">
                          ● Guard Armed — Speak phrase into phone
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestMic}
                        className="mt-2 w-full max-w-[260px] py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-600 to-purple-600 hover:from-amber-400 hover:to-rose-500 text-white text-xs font-extrabold shadow-lg shadow-rose-950/60 flex items-center justify-center gap-2 transition hover:scale-105 active:scale-95 animate-pulse cursor-pointer border border-amber-300/40"
                      >
                        <Mic className="w-4 h-4 text-white animate-bounce" />
                        <span>Tap to Activate Microphone Guard</span>
                      </button>
                    )}

                    <p className="text-[10px] text-slate-300 max-w-[240px] text-center mt-1.5 leading-snug">
                      <strong>Zero-touch automatic protection.</strong> Speak your covert phrase naturally into the room:
                    </p>

                    <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-[11px] text-rose-200 font-medium max-w-[250px] truncate text-center italic shadow-inner">
                      "{secretPhrase}"
                    </div>

                    {/* Quick Trigger Button for Instant Device Testing */}
                    <button
                      type="button"
                      onClick={() => handleTriggerWith30sAudio(secretPhrase, 0.98)}
                      className="mt-1.5 px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-850 border border-rose-500/40 text-[10px] text-rose-300 font-bold hover:text-white transition flex items-center gap-1.5 cursor-pointer shadow-sm hover:scale-105"
                      title="Simulate speaking the trigger phrase immediately"
                    >
                      <Zap className="w-3 h-3 text-amber-400 fill-current" />
                      <span>Quick Test: Simulate Spoken Phrase</span>
                    </button>

                    {/* Live Speech Recognition Feed */}
                    <div className="mt-2 w-full max-w-[250px] px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-center shadow-inner">
                      <span className="text-[9px] text-slate-400 block font-medium">Live Heard Feed:</span>
                      <p className="text-xs text-emerald-300 font-mono mt-0.5 truncate">
                        {liveHeardText ? `"${liveHeardText}"` : 'Listening for covert phrase...'}
                      </p>
                    </div>

                    {/* Quick User & Blood Group Badge with Settings Shortcut */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('SETUP')}
                      className="mt-2.5 px-3 py-1 rounded-full bg-slate-900/95 border border-rose-500/20 text-[10px] text-slate-300 hover:text-white hover:border-rose-400/50 flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                      title="Click to edit name, blood group, phrase or contacts"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                      <span className="font-medium">{currentUser?.name || 'Protected User'}</span>
                      <span className="text-rose-400 font-bold font-mono">({currentUser?.bloodGroup || 'B+'})</span>
                      <span className="text-slate-400 text-[9px] underline ml-0.5">Settings</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom Subtle Sensor Indicators & Disarm Drawer */}
              <div className="flex flex-col items-center gap-2 pt-2">
                {/* Real-time Decibel Bar */}
                <div className="w-full flex items-center justify-between px-2 text-[10px] text-slate-600">
                  <div className="flex items-center gap-1">
                    <Radio
                      className={`w-3 h-3 ${
                        micStatus === 'LISTENING' ? 'text-emerald-500 animate-pulse' : 'text-slate-600'
                      }`}
                    />
                    <span>{currentDb} dB SPL</span>
                    {currentDb >= 85 && (
                      <span className="text-red-400 font-bold text-[9px] bg-red-950/60 px-1 rounded">
                        SPIKE!
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span>Traffic Sim:</span>
                    <button
                      onClick={toggleTrafficNoise}
                      className={`p-1 rounded transition ${
                        isTrafficNoiseOn ? 'text-amber-400' : 'text-slate-600'
                      }`}
                      title="Toggle 75 dB Auto-Rickshaw Noise"
                    >
                      {isTrafficNoiseOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Level Meter Progress Line */}
                <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      currentDb >= 85
                        ? 'bg-red-500 w-full'
                        : currentDb >= 70
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(10, currentDb))}%` }}
                  ></div>
                </div>

                {/* Disarm Drawer Trigger */}
                <button
                  onClick={() => setShowDisarmModal(true)}
                  className="mt-2 text-[10px] text-slate-500 hover:text-slate-300 underline tracking-wide flex items-center gap-1"
                >
                  <Unlock className="w-3 h-3" />
                  Disarm Shield / I Am Safe
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Mic Speech-To-Text Feedback Ribbon */}
        <div className="bg-slate-950/95 border-t border-slate-900 px-3 py-1.5 rounded-b-[36px] text-[10px]">
          <div className="flex items-center justify-between text-slate-400 mb-0.5">
            <span className="flex items-center gap-1 font-medium text-slate-300">
              <Mic className="w-2.5 h-2.5 text-emerald-400 animate-pulse" />
              Live Edge Speech-to-Text:
            </span>
            {lastMatchScore !== null && (
              <span
                className={`font-mono text-[9px] px-1 rounded ${
                  lastMatchScore >= 0.8
                    ? 'bg-red-950 text-red-300 border border-red-800'
                    : lastMatchScore >= 0.65
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-emerald-950 text-emerald-300'
                }`}
              >
                Match: {Math.round(lastMatchScore * 100)}%
              </span>
            )}
          </div>
          <p className="text-slate-300 truncate italic">
            "{liveHeardText || 'Listening for your covert phrase...'}"
          </p>
        </div>
      </div>

      {/* DEMO VOICE INJECTOR TOOLBAR (For Judges & Evaluators) */}
      <div className="w-full mt-3 p-3 bg-slate-900/90 border border-slate-800 rounded-xl text-xs">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Judge Demo Audio Injector</span>
          </div>
          <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
            1-Click Live Test
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => handleDemoTest(1)}
            className="p-1.5 text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-300 transition flex flex-col"
          >
            <span className="font-semibold text-emerald-400 text-[10px]">1. Safe Chatter (0% Alert)</span>
            <span className="text-[9px] text-slate-400 truncate">"Meri table par chabi..."</span>
          </button>

          <button
            onClick={() => handleDemoTest(2)}
            className="p-1.5 text-left bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-300 transition flex flex-col"
          >
            <span className="font-semibold text-amber-400 text-[10px]">2. 15s Pre-Buffer Shield</span>
            <span className="text-[9px] text-slate-400 truncate">"Papa chabi table pe hai"</span>
          </button>

          <button
            onClick={() => handleDemoTest(3)}
            className="p-1.5 text-left bg-slate-800/80 hover:bg-slate-800 border border-red-900/50 hover:border-red-600 rounded-lg text-slate-300 transition flex flex-col"
          >
            <span className="font-semibold text-red-400 text-[10px]">3. Covert Phrase Trigger</span>
            <span className="text-[9px] text-slate-400 truncate">"{secretPhrase.substring(0, 24)}..."</span>
          </button>

          <button
            onClick={() => handleDemoTest(4)}
            className="p-1.5 text-left bg-slate-800/80 hover:bg-slate-800 border border-red-900/50 hover:border-red-600 rounded-lg text-slate-300 transition flex flex-col"
          >
            <span className="font-semibold text-red-400 text-[10px]">4. 88 dB Scream / Impact</span>
            <span className="text-[9px] text-slate-400 truncate">Instant acoustic crash alert</span>
          </button>
        </div>
      </div>

      {/* DISARM / I AM SAFE MODAL */}
      {showDisarmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-sm">Disarm Emergency Shield</h4>
              </div>
              <button
                onClick={() => setShowDisarmModal(false)}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDisarmSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1">
                  Enter Safe-Word Phrase or Speak:
                </label>
                <input
                  type="text"
                  placeholder={safePhrase || 'Sab theek hai, main ghar pahunch gayi'}
                  value={enteredSafeWord}
                  onChange={(e) => setEnteredSafeWord(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Or 4-Digit Deactivation PIN:</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder={safePin || '1234'}
                  value={enteredPin}
                  onChange={(e) => setEnteredPin(e.target.value)}
                  className="w-full tracking-widest text-center bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  🛡️ <strong>Hostage / Forced Disarm:</strong> Enter <strong>9999</strong> to simulate a peaceful disarm while secretly alerting family.
                </span>
              </div>

              {disarmError && <p className="text-red-400 text-xs">{disarmError}</p>}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowDisarmModal(false)}
                  className="w-1/2 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition"
                >
                  Confirm Safe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
