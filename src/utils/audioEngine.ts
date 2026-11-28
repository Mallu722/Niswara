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
   */
  async startVoiceRecording(): Promise<boolean> {
    try {
      this.recordedChunks = [];
      this.recordingStartTime = Date.now();

      let stream = this.micStream;
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        this.micStream = stream;
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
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
      return true;
    } catch (err) {
      console.warn('MediaRecorder error:', err);
      return false;
    }
  }

  /**
   * Stops recording and returns the recorded Audio Blob along with duration
   */
  async stopVoiceRecording(): Promise<{ blob: Blob; durationSec: number } | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        resolve(null);
        return;
      }

      const durationSec = Math.max(1, Math.round((Date.now() - this.recordingStartTime) / 1000));

      this.mediaRecorder.onstop = () => {
        const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
        const blob = new Blob(this.recordedChunks, { type: mimeType });
        this.recordedChunks = [];
        resolve({ blob, durationSec });
      };

      try {
        this.mediaRecorder.stop();
      } catch {
        resolve(null);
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
   * Plays an immediate alert chime on the Family Responder side
   */
  playResponderAlertChime() {
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // First beep
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now); // A5
      gain1.gain.setValueAtTime(0.2, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      // Second higher emergency beep
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1174.66, now + 0.28); // D6
      gain2.gain.setValueAtTime(0.3, now + 0.28);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.28);
      osc2.stop(now + 0.65);
    } catch (e) {
      console.warn('Audio chime playback blocked:', e);
    }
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
   * Generates a realistic radio/police dispatch audio playback simulation
   * when playing pre-seeded evidence clips that do not yet have user mic blobs.
   */
  playEvidenceSimulation(onEnd?: () => void) {
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // Squawk radio burst
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.setValueAtTime(840, now + 0.08);
      osc.frequency.setValueAtTime(580, now + 0.16);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.2);
      gain.gain.linearRampToValueAtTime(0.001, now + 1.8);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.8);

      if (onEnd) {
        setTimeout(onEnd, 2000);
      }
    } catch {
      if (onEnd) setTimeout(onEnd, 1500);
    }
  }
}

export const audioEngine = new AudioEngine();
