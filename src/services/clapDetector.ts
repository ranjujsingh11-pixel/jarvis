export interface ClapDetectorOptions {
  sensitivity: number; // 15 - 95 (higher = more sensitive)
  cooldownMs: number;
  onClapDetected: () => void;
  onLevelChange?: (level: number) => void;
  onError?: (message: string) => void;
}

export class SingleClapDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private running = false;
  private noiseFloor = 0.015;
  private prevRms = 0;
  private lastClapAt = 0;
  private spikeStartAt = 0;
  private options: ClapDetectorOptions;

  constructor(options: ClapDetectorOptions) {
    this.options = options;
  }

  updateOptions(partial: Partial<ClapDetectorOptions>) {
    this.options = { ...this.options, ...partial };
  }

  isRunning(): boolean {
    return this.running;
  }

  async start(): Promise<void> {
    if (this.running) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.options.onError?.("Microphone access is not supported in this browser.");
      return;
    }

    try {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.15;
      source.connect(this.analyser);

      this.running = true;
      this.noiseFloor = 0.018;
      this.prevRms = 0;
      this.monitorLoop();
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access in browser settings."
          : "Unable to initialize microphone for clap detection.";
      this.options.onError?.(msg);
      this.stop();
    }
  }

  private monitorLoop = () => {
    if (!this.running || !this.analyser || !this.audioCtx) return;

    const timeData = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(timeData);

    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < timeData.length; i++) {
      const v = Math.abs(timeData[i]);
      sumSq += v * v;
      if (v > peak) peak = v;
    }
    const rms = Math.sqrt(sumSq / timeData.length);

    // Emit normalized UI level (0-100)
    const normalizedLevel = Math.min(100, Math.round(rms * 380));
    this.options.onLevelChange?.(normalizedLevel);

    // Frequency check: claps contain substantial mid-high transient energy (>1kHz)
    const freqBins = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(freqBins);
    const sampleRate = this.audioCtx.sampleRate;
    const binHz = sampleRate / this.analyser.fftSize;
    const highStart = Math.max(1, Math.floor(1000 / binHz));
    const highEnd = Math.min(freqBins.length - 1, Math.floor(6500 / binHz));
    let highEnergySum = 0;
    for (let b = highStart; b <= highEnd; b++) {
      highEnergySum += freqBins[b];
    }
    const avgHighEnergy = highEnergySum / Math.max(1, highEnd - highStart + 1);

    // Sensitivity maps 15..95 -> threshold multiplier from 5.8x down to 2.2x noise floor
    const clampedSens = Math.max(15, Math.min(95, this.options.sensitivity));
    const factor = 6.2 - (clampedSens / 100) * 4.1;
    const minPeakThreshold = 0.14 - (clampedSens / 100) * 0.085;
    const dynamicRmsThreshold = Math.max(0.032, this.noiseFloor * factor);

    const now = performance.now();
    const sharpOnset = rms - this.prevRms > Math.max(0.02, this.noiseFloor * 1.4);
    const isTransientPeak =
      peak >= minPeakThreshold &&
      rms >= dynamicRmsThreshold &&
      sharpOnset &&
      avgHighEnergy >= 22;

    if (isTransientPeak) {
      if (this.spikeStartAt === 0) {
        this.spikeStartAt = now;
      }
      const cooldownOk = now - this.lastClapAt >= this.options.cooldownMs;
      if (cooldownOk && now - this.spikeStartAt < 180) {
        this.lastClapAt = now;
        this.spikeStartAt = 0;
        this.options.onClapDetected();
      }
    } else {
      if (rms < dynamicRmsThreshold * 0.75) {
        this.spikeStartAt = 0;
      }
      // Slowly adapt ambient noise floor when not clapping
      this.noiseFloor = this.noiseFloor * 0.96 + rms * 0.04;
    }

    this.prevRms = rms;
    this.rafId = requestAnimationFrame(this.monitorLoop);
  };

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.options.onLevelChange?.(0);
  }
}
