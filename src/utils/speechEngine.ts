import type { LanguageCode, LanguageOption } from '../types';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'hi-IN',
    label: 'Hinglish / Hindi',
    native: 'हिन्दी / Hinglish',
    defaultPhrase: 'Papa, laal wali chabi table pe rakhi hai',
    deactivationPhrase: 'Sab theek hai, main ghar pahunch gayi',
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    native: 'मराठी',
    defaultPhrase: 'Baba, laal rangachi killi tebalavar thevali ahe',
    deactivationPhrase: 'Sarva kahi thik ahe, mi ghari pohachle',
  },
  {
    code: 'kn-IN',
    label: 'Kannada',
    native: 'ಕನ್ನಡ',
    defaultPhrase: 'Appa, kempu baNNada kili mezina mele ide',
    deactivationPhrase: 'Ella sariyagide, naanu manege talupiddene',
  },
  {
    code: 'ta-IN',
    label: 'Tamil',
    native: 'தமிழ்',
    defaultPhrase: 'Appa, sivappu saavi mezai mela irukku',
    deactivationPhrase: 'Ellam sariya irukku, naan veetuku vandhutten',
  },
  {
    code: 'en-IN',
    label: 'Indian English',
    native: 'English (India)',
    defaultPhrase: 'Dad, the red key is kept on the dining table',
    deactivationPhrase: 'Everything is safe, I have reached home safely',
  },
];

type SpeechCallback = (transcript: string, isFinal: boolean) => void;
type StatusCallback = (status: 'LISTENING' | 'STOPPED' | 'ERROR' | 'UNSUPPORTED', error?: string) => void;

class SpeechEngine {
  private recognition: any = null;
  private isListening: boolean = false;
  private shouldRestart: boolean = false;
  private currentLanguage: LanguageCode = 'hi-IN';
  private onTranscript: SpeechCallback | null = null;
  private onStatus: StatusCallback | null = null;
  private restartTimeout: number | null = null;
  private watchdogInterval: number | null = null;

  constructor() {
    this.initRecognition();
  }

  isSupported(): boolean {
    return Boolean(
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
    );
  }

  private initRecognition() {
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      console.warn('Web Speech API is not supported in this browser/webview.');
      return;
    }

    this.recognition = new SpeechRecognitionClass();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;
    this.recognition.lang = this.currentLanguage;

    this.recognition.onstart = () => {
      this.isListening = true;
      if (this.onStatus) this.onStatus('LISTENING');
    };

    this.recognition.onresult = (event: any) => {
      let currentResultText = '';
      let isFinalResult = false;

      // Iterate through current results starting from resultIndex
      const startIdx = event.resultIndex !== undefined ? event.resultIndex : Math.max(0, event.results.length - 4);
      for (let i = startIdx; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item && item[0] && item[0].transcript) {
          currentResultText += ' ' + item[0].transcript;
          if (item.isFinal) isFinalResult = true;
        }
      }

      // Also gather full text if currentResultText is short
      let fullTranscript = '';
      for (let i = 0; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item && item[0] && item[0].transcript) {
          fullTranscript += ' ' + item[0].transcript;
        }
      }

      const activeText = (currentResultText.trim().length > 3 ? currentResultText : fullTranscript).trim();
      if (activeText && this.onTranscript) {
        this.onTranscript(activeText, isFinalResult);
      }
    };

    this.recognition.onerror = (event: any) => {
      // Benign transient errors on mobile (silence, temporary dropped audio chunk)
      if (event.error === 'no-speech' || event.error === 'network' || event.error === 'aborted') {
        if (this.shouldRestart) {
          this.scheduleRestart(500);
        }
        return;
      }
      console.warn('SpeechRecognition error:', event.error);
      if (this.onStatus) this.onStatus('ERROR', event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (this.shouldRestart) {
        this.scheduleRestart(350);
      } else {
        if (this.onStatus) this.onStatus('STOPPED');
      }
    };
  }

  private scheduleRestart(delayMs: number = 350) {
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    this.restartTimeout = window.setTimeout(() => {
      if (this.shouldRestart && !this.isListening && this.recognition) {
        try {
          this.recognition.start();
          this.isListening = true;
          if (this.onStatus) this.onStatus('LISTENING');
        } catch (err: any) {
          if (err && err.name === 'InvalidStateError') {
            this.isListening = true;
            if (this.onStatus) this.onStatus('LISTENING');
          } else {
            console.log('[SpeechEngine] Mobile restart scheduled:', err?.message);
            this.scheduleRestart(1000);
          }
        }
      }
    }, delayMs);
  }

  setLanguage(lang: LanguageCode) {
    this.currentLanguage = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
      if (this.isListening) {
        this.stop();
        setTimeout(() => this.start(this.onTranscript!, this.onStatus!), 200);
      }
    }
  }

  start(onTranscript: SpeechCallback, onStatus?: StatusCallback): boolean {
    if (!this.recognition) {
      if (onStatus) onStatus('UNSUPPORTED', 'Web Speech API not supported on this browser');
      return false;
    }

    this.onTranscript = onTranscript;
    if (onStatus) this.onStatus = onStatus;
    this.shouldRestart = true;

    try {
      this.recognition.start();
      this.isListening = true;
    } catch {
      this.isListening = true;
    }

    // Mobile Watchdog: checks every 4 seconds to ensure listening does not stall
    if (!this.watchdogInterval) {
      this.watchdogInterval = window.setInterval(() => {
        if (this.shouldRestart && !this.isListening && this.recognition) {
          this.scheduleRestart(100);
        }
      }, 4000);
    }

    return true;
  }

  stop() {
    this.shouldRestart = false;
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.watchdogInterval) {
      clearInterval(this.watchdogInterval);
      this.watchdogInterval = null;
    }
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Error stopping speech recognition:', e);
      }
    }
    this.isListening = false;
  }

  getIsListening(): boolean {
    return this.isListening;
  }

  async requestMicPermission(): Promise<boolean> {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Microphone permission request error:', e);
      return false;
    }
  }

  /**
   * Verbal voice confirmation using Indian-accented speech synthesis
   */
  speakIndianConfirmation(text: string, lang: LanguageCode = 'hi-IN'): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel(); // Stop any pending speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.lang = lang;

      const voices = window.speechSynthesis.getVoices();
      // Find Indian accent voice if available
      const indianVoice = voices.find(
        (v) =>
          v.lang.toLowerCase().includes('in') ||
          v.name.toLowerCase().includes('india') ||
          v.name.toLowerCase().includes('hindi')
      );

      if (indianVoice) {
        utterance.voice = indianVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    });
  }
}

export const speechEngine = new SpeechEngine();
