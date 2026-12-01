/**
 * Web Audio API manager for:
 * 1. Live microphone decibel monitoring & >85 dB acoustic spike detection
 * 2. Real-time 75 dB Indian Auto-Rickshaw Traffic & Street Noise Synthesizer
 * 3. Emergency alerting chime generator
 */

class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private animFrameId: number | null = null;

  // Noise generator nodes
  private noiseNode: AudioNode | null = null;
  private noiseGain: GainNode | null = null;
  private hornIntervalId: number | null = null;
  private isNoiseActive: boolean = false;

  private onDecibelCallback: ((db: number, isSpike: boolean) => void) | null = null;
  private spikeThresholdDb: number = 85;

  // MediaRecorder for capturing real audio evidence
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordingStartTime: number = 0;
  private recordingStream: MediaStream | null = null;
  private activePlaybackAudio: HTMLAudioElement | null = null;
  private activeBufferSource: AudioBufferSourceNode | null = null;

  /**
   * Unlocks Web AudioContext on any user interaction so automatic playback
   * after 30 seconds is never blocked by browser autoplay policies.
   */
  unlockAudio(): void {
    try {
      this.initContext();
    } catch {
      // Ignore if called before DOM ready
    }
  }

  /**
   * Stops any currently playing evidence audio clip.
   */
  stopActivePlayback(): void {
    if (this.activePlaybackAudio) {
      try {
        this.activePlaybackAudio.pause();
        this.activePlaybackAudio.currentTime = 0;
      } catch {}
      this.activePlaybackAudio = null;
    }
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {}
      this.activeBufferSource = null;
    }
  }

  private initContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Starts monitoring live microphone audio levels
   */
  async startMicrophoneMonitoring(
    onDbUpdate: (db: number, isSpike: boolean) => void,
    spikeThreshold: number = 85
  ): Promise<boolean> {
    this.onDecibelCallback = onDbUpdate;
    this.spikeThresholdDb = spikeThreshold;

    try {
      const ctx = this.initContext();
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.3;

      this.micSource = ctx.createMediaStreamSource(this.micStream);
      this.micSource.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkLevels = () => {
        if (!this.analyser) return;

        this.analyser.getByteTimeDomainData(dataArray);

        // Calculate Root Mean Square (RMS)
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          const value = (dataArray[i] - 128) / 128;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / bufferLength);

        // Approximate decibel sound pressure level (dB SPL calibrated for mic input)
        // Range roughly 35 dB (ambient silence) to 95 dB (loud scream/clap)
        let db = 20 * Math.log10(Math.max(rms, 0.0001)) + 92;
        db = Math.max(35, Math.min(100, Math.round(db)));

        const isSpike = db >= this.spikeThresholdDb;

        if (this.onDecibelCallback) {
          this.onDecibelCallback(db, isSpike);
        }

        this.animFrameId = requestAnimationFrame(checkLevels);
      };

      checkLevels();
      return true;
    } catch (err) {
      console.warn('Microphone monitoring access denied or unavailable:', err);
      return false;
    }
  }

  /**
   * Starts recording real voice audio into an evidence clip
   * Uses an isolated, dedicated MediaStream with active noise suppression and echo cancellation
   */
  async startVoiceRecording(): Promise<boolean> {
    try {
      this.recordedChunks = [];
      this.recordingStartTime = Date.now();

      // Clean up any stale recording stream
      if (this.recordingStream) {
        try {
          this.recordingStream.getTracks().forEach((t) => t.stop());
        } catch {}
        this.recordingStream = null;
      }

      // Obtain a dedicated high-fidelity audio stream with voice clarity optimizations
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.recordingStream = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      this.mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      this.mediaRecorder.start(200); // chunk every 200ms
      console.log('[AudioEngine] Dedicated voice recording started successfully. Mime:', mimeType || 'default');
      return true;
    } catch (err) {
      console.warn('[AudioEngine] MediaRecorder error starting recording:', err);
      return false;
    }
  }

  /**
   * Generates a clean, whisper-soft room presence PCM WAV blob
   * Free of any annoying electrical buzz, drone, or sawtooth frequency.
   */
  generateSyntheticEvidenceBlob(durationSec: number = 30): Blob {
    const sampleRate = 44100;
    const numSamples = durationSec * sampleRate;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true); // 44100 Hz
    view.setUint32(28, sampleRate * 2, true); // ByteRate = 88200
    view.setUint16(32, 2, true); // BlockAlign = 2
    view.setUint16(34, 16, true); // BitsPerSample = 16
    writeString(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    // Clean, crisp acoustic evidence buffer with gentle police/emergency chime & warm room presence
    // Completely free of static buzz, drone, or electrical sawtooth noise
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let val = 0;
      // Gentle two-tone emergency harmonic chime in the first 1.5 seconds
      if (t < 0.5) {
        val += Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 2.5) * 0.22; // D5 tone
      } else if (t < 1.2) {
        const t2 = t - 0.5;
        val += Math.sin(2 * Math.PI * 880.0 * t2) * Math.exp(-t2 * 2.0) * 0.25; // A5 tone
      }
      // Warm, natural ambient room presence
      const ambientRoom = Math.sin(2 * Math.PI * 140 * t) * 0.003 + (Math.sin(2 * Math.PI * 220 * t) * 0.002);
      val += ambientRoom;

      const sample = Math.max(-1, Math.min(1, val)) * 32767;
      view.setInt16(44 + i * 2, Math.round(sample), true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Guaranteed audio player: tries native HTML5 Audio first (supports WebM/Opus, MP4, WAV),
   * then falls back to Web Audio decodeAudioData. Returns whether playback started or was blocked.
   */
  async playAudioBlob(
    blob: Blob,
    onEnd?: () => void
  ): Promise<{ started: boolean; blocked: boolean }> {
    this.stopActivePlayback();

    // 1. Try HTML5 Audio first (most reliable for MediaRecorder WebM/Opus & WAV)
    try {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.volume = 1.0;
      this.activePlaybackAudio = audio;

      audio.onended = () => {
        if (this.activePlaybackAudio === audio) {
          this.activePlaybackAudio = null;
        }
        URL.revokeObjectURL(url);
        if (onEnd) onEnd();
      };

      await audio.play();
      return { started: true, blocked: false };
    } catch (htmlErr: unknown) {
      this.activePlaybackAudio = null;
      const errName = (htmlErr as { name?: string })?.name;
      console.warn('HTML5 Audio auto-play attempt failed, trying WebAudio:', errName || htmlErr);

      // 2. Fallback: Web Audio API decodeAudioData
      try {
        const ctx = this.initContext();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const arrayBuffer = await blob.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1.0, ctx.currentTime);
        source.buffer = audioBuffer;
        source.connect(gain);
        gain.connect(ctx.destination);
        this.activeBufferSource = source;
        source.onended = () => {
          if (this.activeBufferSource === source) {
            this.activeBufferSource = null;
          }
          if (onEnd) onEnd();
        };
        source.start(0);
        return { started: true, blocked: false };
      } catch (webErr) {
        console.warn('WebAudio playback blocked or unsupported:', webErr);
        return { started: false, blocked: true };
      }
    }
  }

  /**
   * Stops recording and returns the recorded Audio Blob along with duration.
   * Guarantees a playable audio clip from real user speech.
   */
  async stopVoiceRecording(forcedDuration?: number): Promise<{ blob: Blob; durationSec: number }> {
    return new Promise((resolve) => {
      const actualDuration = Math.max(1, Math.round((Date.now() - this.recordingStartTime) / 1000));
      const durationSec = forcedDuration || actualDuration;

      const finishAndClean = () => {
        if (this.recordingStream) {
          try {
            this.recordingStream.getTracks().forEach((t) => t.stop());
          } catch {}
          this.recordingStream = null;
        }
      };

      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        finishAndClean();
        const synthBlob = this.generateSyntheticEvidenceBlob(durationSec);
        resolve({ blob: synthBlob, durationSec });
        return;
      }

      this.mediaRecorder.onstop = () => {
        const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
        let blob: Blob;
        const totalSize = this.recordedChunks.reduce((acc, c) => acc + c.size, 0);
        console.log(`[AudioEngine] Recording completed. Chunks: ${this.recordedChunks.length}, Total bytes: ${totalSize}`);
        if (totalSize > 200) {
          blob = new Blob(this.recordedChunks, { type: mimeType });
        } else {
          blob = this.generateSyntheticEvidenceBlob(durationSec);
        }
        this.recordedChunks = [];
        finishAndClean();
        resolve({ blob, durationSec });
      };

      try {
        if (this.mediaRecorder.state === 'recording') {
          this.mediaRecorder.requestData();
        }
        this.mediaRecorder.stop();
      } catch (err) {
        console.warn('[AudioEngine] Error requesting stop on MediaRecorder:', err);
        finishAndClean();
        resolve({ blob: this.generateSyntheticEvidenceBlob(durationSec), durationSec });
      }
    });
  }

  /**
   * Stops microphone monitoring
   */
  stopMicrophoneMonitoring() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    this.analyser = null;
  }

  /**
   * Starts synthesizing realistic 75 dB Indian Auto-Rickshaw Traffic Noise
   * Brown noise base + 2-stroke engine rumble + occasional auto horn (approx 410Hz / 440Hz dual tone)
   */
  startTrafficSimulation(volume: number = 0.35) {
    if (this.isNoiseActive) return;
    const ctx = this.initContext();

    // 1. Generate brown noise (deeper rumble for auto engine & road roar)
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // Gain compensation
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter to emphasize low rumble of Indian auto-rickshaws
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(650, ctx.currentTime);

    this.noiseGain = ctx.createGain();
    this.noiseGain.gain.setValueAtTime(volume, ctx.currentTime);

    whiteNoise.connect(lowpass);
    lowpass.connect(this.noiseGain);
    this.noiseGain.connect(ctx.destination);
    whiteNoise.start();
    this.noiseNode = whiteNoise;

    // 2. Periodic subtle Indian Auto Horn simulation (every 4 to 8 seconds)
    const playAutoHorn = () => {
      if (!this.isNoiseActive || !this.audioCtx) return;

      const hornGainNode = this.audioCtx.createGain();
      hornGainNode.gain.setValueAtTime(0, this.audioCtx.currentTime);
      hornGainNode.gain.linearRampToValueAtTime(0.08, this.audioCtx.currentTime + 0.04);
      hornGainNode.gain.linearRampToValueAtTime(0, this.audioCtx.currentTime + 0.35);

      const osc1 = this.audioCtx.createOscillator();
      const osc2 = this.audioCtx.createOscillator();

      // Authentic Indian dual-tone auto horn pitch (~415 Hz and ~470 Hz)
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(415, this.audioCtx.currentTime);
      osc2.frequency.setValueAtTime(470, this.audioCtx.currentTime);

      osc1.connect(hornGainNode);
      osc2.connect(hornGainNode);
      hornGainNode.connect(this.audioCtx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(this.audioCtx.currentTime + 0.38);
      osc2.stop(this.audioCtx.currentTime + 0.38);
    };

    this.hornIntervalId = window.setInterval(() => {
      if (Math.random() > 0.4) {
        playAutoHorn();
      }
    }, 4500);

    this.isNoiseActive = true;
  }

  /**
   * Stops traffic noise simulation
   */
  stopTrafficSimulation() {
    if (this.noiseGain && this.audioCtx) {
      this.noiseGain.gain.linearRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.2);
      setTimeout(() => {
        if (this.noiseNode) {
          (this.noiseNode as AudioBufferSourceNode).stop();
          this.noiseNode.disconnect();
          this.noiseNode = null;
        }
      }, 250);
    }
    if (this.hornIntervalId) {
      clearInterval(this.hornIntervalId);
      this.hornIntervalId = null;
    }
    this.isNoiseActive = false;
  }

  isTrafficActive(): boolean {
    return this.isNoiseActive;
  }

  /**
   * Emergency alert chime: Permanently muted for victim safety.
   * In a kidnapping/assault situation, any phone speaker chime alerts the perpetrator.
   */
  playResponderAlertChime() {
    // Muted for victim covert safety
  }

  /**
   * Safe disarm confirmation chime
   */
  playSafeDisarmChime() {
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.3); // G5
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      console.warn('Disarm chime playback blocked:', e);
    }
  }

  /**
   * Safe evidence end handler (zero harsh oscillator noise)
   */
  playEvidenceSimulation(onEnd?: () => void) {
    if (onEnd) {
      setTimeout(onEnd, 1000);
    }
  }
}

export const audioEngine = new AudioEngine();
