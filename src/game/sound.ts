import { TAMBOLA_CALLS } from './tambolaEngine';

class SoundController {
  private ctx: AudioContext | null = null;
  private muted = false;
  private speechPrimed = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private speakTimer: number | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.cancelSpeech();
    } else if (!next) {
      this.unlock();
    }
  }

  /**
   * Unlocks Web Audio and primes Web Speech Synthesis inside a user gesture
   * so asynchronous PeerJS broadcasts are audible on mobile & desktop browsers.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;

    // 1. Unlock Web AudioContext with a silent 1-sample buffer
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
      }
    } catch {
      // Ignore AudioContext unlock errors
    }

    // 2. Prime SpeechSynthesis inside user gesture (critical for iOS Safari & mobile Chrome)
    if (!this.speechPrimed && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
        const primer = new SpeechSynthesisUtterance(' ');
        primer.volume = 0;
        primer.rate = 10;
        this.currentUtterance = primer;
        window.speechSynthesis.speak(primer);
        this.speechPrimed = true;
      } catch {
        // Ignore speech primer errors
      }
    }
  }

  private withAudioContext(fn: (ctx: AudioContext) => void): void {
    if (this.muted || typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!this.muted) fn(ctx);
        })
        .catch(() => {});
    } else {
      fn(ctx);
    }
  }

  private cancelSpeech(): void {
    if (this.speakTimer !== null) {
      window.clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.currentUtterance = null;
  }

  /** Warm wooden token click + subtle brass resonance when a new number is drawn */
  public playCoinDraw(): void {
    this.withAudioContext((ctx) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(880, now + 0.03);
      chimeGain.gain.setValueAtTime(0.1, now + 0.03);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now + 0.03);
      chime.stop(now + 0.25);
    });
  }

  /** Crisp ink stamp dab on a ticket cell */
  public playTicketDab(marking: boolean): void {
    this.withAudioContext((ctx) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(marking ? 420 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(marking ? 640 : 190, now + 0.065);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    });
  }

  /** Celebratory brass triad on verified prize claim */
  public playPrizeWin(isFullHouse = false): void {
    this.withAudioContext((ctx) => {
      const now = ctx.currentTime;
      const notes = isFullHouse
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99];

      notes.forEach((freq, index) => {
        const start = now + index * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (isFullHouse ? 0.42 : 0.28));

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + (isFullHouse ? 0.45 : 0.3));
      });
    });
  }

  /** Low muted tone for invalid / bogey claim */
  public playBogey(): void {
    this.withAudioContext((ctx) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.22);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  /** Optional Web Speech API voice caller for drawn numbers */
  public speakNumber(num: number, withNickname: boolean): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (this.speakTimer !== null) {
        window.clearTimeout(this.speakTimer);
        this.speakTimer = null;
      }

      const callText =
        withNickname && TAMBOLA_CALLS[num]
          ? `${TAMBOLA_CALLS[num]}, number ${num}`
          : `Number ${num}`;

      const doSpeak = () => {
        if (this.muted) return;
        try {
          if (synth.paused) {
            synth.resume();
          }
          const utterance = new SpeechSynthesisUtterance(callText);
          utterance.lang = 'en-US';
          utterance.rate = 0.96;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;

          const voices = synth.getVoices();
          const preferredVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.localService) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('en'));
          if (preferredVoice) {
            utterance.voice = preferredVoice;
          }

          // Keep strong reference so Chrome does not GC mid-speech
          this.currentUtterance = utterance;
          utterance.onend = () => {
            if (this.currentUtterance === utterance) {
              this.currentUtterance = null;
            }
          };
          utterance.onerror = () => {
            if (this.currentUtterance === utterance) {
              this.currentUtterance = null;
            }
          };

          synth.speak(utterance);
        } catch {
          // Ignore speech synthesis errors on restricted browsers
        }
      };

      // Avoid Chrome/Safari bug where synchronous cancel() + speak() drops the new utterance
      if (synth.speaking || synth.pending) {
        synth.cancel();
        this.speakTimer = window.setTimeout(doSpeak, 60);
      } else {
        doSpeak();
      }
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }
}

export const soundFX = new SoundController();
