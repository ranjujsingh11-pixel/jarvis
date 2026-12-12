interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function playActivationChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc2.frequency.setValueAtTime(880, now + 0.08); // A5

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.14);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.36);
    setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // Ignore audio context chime errors
  }
}

export class VoiceAssistantController {
  private commandRec: SpeechRecognitionInstance | null = null;
  private wakeRec: SpeechRecognitionInstance | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private wakeActive = false;

  startCommandCapture(params: {
    language?: string;
    onInterim?: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (msg: string) => void;
    onEnd?: () => void;
  }): boolean {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      params.onError("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      return false;
    }

    this.stopCommandCapture();

    try {
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = mapLanguageToBcp47(params.language || "English");

      let finalTranscript = "";

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalTranscript += chunk + " ";
          } else {
            interim += chunk;
          }
        }
        if (interim.trim()) {
          params.onInterim?.(interim.trim());
        }
        if (finalTranscript.trim()) {
          const resolved = finalTranscript.trim();
          finalTranscript = "";
          params.onFinal(resolved);
        }
      };

      rec.onerror = (event) => {
        if (event.error === "no-speech") {
          params.onError("No speech detected. Try speaking closer to the microphone.");
        } else if (event.error === "not-allowed") {
          params.onError("Microphone permission denied.");
        } else if (event.error !== "aborted") {
          params.onError(`Voice recognition error: ${event.error}`);
        }
      };

      rec.onend = () => {
        this.commandRec = null;
        params.onEnd?.();
      };

      rec.start();
      this.commandRec = rec;
      return true;
    } catch {
      params.onError("Unable to start voice capture.");
      return false;
    }
  }

  stopCommandCapture() {
    if (this.commandRec) {
      try {
        this.commandRec.abort();
      } catch {
        // Ignore
      }
      this.commandRec = null;
    }
  }

  startWakeWordListener(params: {
    wakePhrase: string;
    language?: string;
    onWakeDetected: (trailingCommand?: string) => void;
    onError?: (msg: string) => void;
  }): boolean {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      params.onError?.("Continuous wake-phrase recognition requires a SpeechRecognition-compatible browser (e.g. Chrome/Edge).");
      return false;
    }

    this.stopWakeWordListener();
    this.wakeActive = true;

    const launch = () => {
      if (!this.wakeActive) return;
      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = mapLanguageToBcp47(params.language || "English");

        const defaultPhrases = ["hey mylife", "hello mylife", "hey my life", "hello my life"];
        const customPhrase = params.wakePhrase.trim().toLowerCase();
        const wakeCandidates = Array.from(
          new Set(customPhrase ? [customPhrase, ...defaultPhrases] : defaultPhrases)
        );

        rec.onresult = (event) => {
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = (event.results[i][0]?.transcript || "").trim().toLowerCase();
            for (const phrase of wakeCandidates) {
              const idx = transcript.indexOf(phrase);
              if (idx !== -1) {
                const after = transcript.slice(idx + phrase.length).trim();
                this.stopWakeWordListener();
                params.onWakeDetected(after && event.results[i].isFinal ? after : undefined);
                return;
              }
            }
          }
        };

        rec.onerror = (event) => {
          if (event.error === "not-allowed") {
            this.wakeActive = false;
            params.onError?.("Microphone permission denied for wake-word detection.");
          }
        };

        rec.onend = () => {
          this.wakeRec = null;
          if (this.wakeActive) {
            setTimeout(() => launch(), 350);
          }
        };

        rec.start();
        this.wakeRec = rec;
      } catch {
        this.wakeActive = false;
      }
    };

    launch();
    return true;
  }

  stopWakeWordListener() {
    this.wakeActive = false;
    if (this.wakeRec) {
      try {
        this.wakeRec.abort();
      } catch {
        // Ignore
      }
      this.wakeRec = null;
    }
  }

  stopSpeaking() {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  async speakText(params: {
    text: string;
    voiceName: string;
    style: string;
    language?: string;
    useCloudTts: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }): Promise<void> {
    this.stopSpeaking();
    const clean = params.text.replace(/[*_`#]/g, "").trim();
    if (!clean) return;

    params.onStart?.();

    if (params.useCloudTts) {
      try {
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            voiceName: params.voiceName,
            style: params.style,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { audioBase64?: string };
          if (data.audioBase64) {
            const played = await new Promise<boolean>((resolve) => {
              const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
              this.activeAudio = audio;
              let settled = false;
              const finish = (ok: boolean) => {
                if (settled) return;
                settled = true;
                this.activeAudio = null;
                resolve(ok);
              };
              audio.onended = () => finish(true);
              audio.onerror = () => finish(false);
              audio.play().catch(() => finish(false));
            });
            if (played) {
              params.onEnd?.();
              return;
            }
          }
        }
      } catch {
        // Fall through to Web Speech API fallback
      }
    }

    // Native browser SpeechSynthesis fallback
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      await new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        try {
          const utterance = new SpeechSynthesisUtterance(clean.slice(0, 600));
          utterance.lang = mapLanguageToBcp47(params.language || "English");
          utterance.rate = 1.02;
          utterance.pitch = 0.96;
          utterance.onend = finish;
          utterance.onerror = finish;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utterance);
          window.speechSynthesis.resume();
          setTimeout(finish, 15000);
        } catch {
          finish();
        }
      });
    }

    params.onEnd?.();
  }
}

function mapLanguageToBcp47(lang: string): string {
  const map: Record<string, string> = {
    English: "en-US",
    Spanish: "es-ES",
    French: "fr-FR",
    German: "de-DE",
    Hindi: "hi-IN",
    Japanese: "ja-JP",
  };
  return map[lang] || "en-US";
}
