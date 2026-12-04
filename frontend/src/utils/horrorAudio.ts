/**
 * Minimal horror audio engine for AuditRooms.
 * Uses real audio files for footsteps and scream, Web Audio API for victory chime.
 */

class HorrorAudioEngine {
  private isMuted: boolean = false;
  private audioElements: Map<string, HTMLAudioElement> = new Map();

  /**
   * Initialize audio context. Must be called after user interaction.
   */
  async start(): Promise<void> {
    // Preload audio files
    this.preloadAudio('/audio/footstep.ogg');
    this.preloadAudio('/audio/scream.mp3');
  }

  /**
   * Preload an audio file
   */
  private preloadAudio(src: string): void {
    const audio = new Audio(src);
    audio.preload = 'auto';
    this.audioElements.set(src, audio);
  }

  /**
   * Stop all audio and clean up resources.
   */
  stop(): void {
    this.audioElements.forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
    });
    this.audioElements.clear();
  }

  /**
   * Mute or unmute all audio.
   */
  setMuted(muted: boolean): void {
    this.isMuted = muted;
  }

  /**
   * Play footstep sound at walking cadence
   */
  playFootstep(): void {
    if (this.isMuted) return;
    
    const audio = this.audioElements.get('/audio/footstep.ogg');
    if (audio) {
      // Clone audio to allow overlapping playback
      const footstep = audio.cloneNode() as HTMLAudioElement;
      footstep.volume = 0.6;
      footstep.play().catch(() => {});
    }
  }

  /**
   * Play jumpscare scream at full volume
   */
  playJumpscareScream(): void {
    if (this.isMuted) return;
    
    const audio = this.audioElements.get('/audio/scream.mp3');
    if (audio) {
      audio.currentTime = 0;
      audio.volume = 1.0;
      audio.play().catch(() => {});
    }
  }

  /**
   * Play victory chime - warm major chord using Web Audio API
   */
  playVictoryChime(): void {
    if (this.isMuted) return;

    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioContext.currentTime;
      const duration = 2.0;

      // Master gain
      const masterGain = audioContext.createGain();
      masterGain.connect(audioContext.destination);
      masterGain.gain.setValueAtTime(0.3, now);

      // C major chord (C4, E4, G4, C5)
      const frequencies = [261.63, 329.63, 392.00, 523.25];

      frequencies.forEach((freq, i) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(now + i * 0.05);
        osc.stop(now + duration);
      });
    } catch (error) {
      console.error('Failed to play victory chime:', error);
    }
  }

  /**
   * Legacy method aliases (kept for compatibility)
   */
  playChime(): void {
    this.playVictoryChime();
  }

  playKeyPickup(): void {
    // Silence on key pickup (or reuse footstep for feedback)
    this.playFootstep();
  }

  setHeartbeatRate(_rate: number): void {
    // No-op (heartbeat removed)
  }
}

// Singleton instance
export const horrorAudio = new HorrorAudioEngine();
