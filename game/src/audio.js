// Verdania — synthesized sound with the Web Audio API: no audio files, so
// the game stays fully offline. The context resumes on the first user
// gesture, effects pan toward the side of the garden where they happened,
// and a soft music-box loop can be toggled from the lobby settings.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
    if (muted) this.stopMusic();
    else if (this.musicOn) this.startMusic();
  }

  tone(freq, dur, type, vol, pan, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); osc.connect(gain); gain.connect(panner); panner.connect(this.master); }
    else { osc.connect(gain); gain.connect(this.master); }
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  play(name, pan = 0) {
    if (!this.ensure()) return;
    if (name === 'plant') { this.tone(300, 0.12, 'sine', 0.25, pan, 0, 520); }
    else if (name === 'water') { for (let i = 0; i < 5; i += 1) this.tone(700 + i * 90, 0.09, 'sine', 0.1, pan, i * 0.05, 420); }
    else if (name === 'harvest') { this.tone(523, 0.1, 'triangle', 0.22, pan); this.tone(784, 0.16, 'triangle', 0.22, pan, 0.08); }
    else if (name === 'coin') { this.tone(988, 0.08, 'square', 0.08, pan); this.tone(1319, 0.14, 'square', 0.08, pan, 0.07); }
    else if (name === 'bump') { this.tone(160, 0.09, 'sine', 0.15, pan); }
    else if (name === 'click') { this.tone(620, 0.05, 'sine', 0.12, pan); }
    else if (name === 'sleep') { this.tone(392, 0.3, 'sine', 0.15, pan); this.tone(330, 0.4, 'sine', 0.15, pan, 0.22); }
    else if (name === 'goal') { this.tone(659, 0.12, 'triangle', 0.2, pan); this.tone(880, 0.2, 'triangle', 0.2, pan, 0.1); }
  }

  startMusic() {
    if (!this.ensure() || this.musicTimer || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
    const tick = () => {
      if (this.muted || !this.musicOn) return;
      const note = scale[this.musicStep % scale.length];
      this.tone(note, 0.5, 'sine', 0.045, 0);
      if (this.musicStep % 2 === 0) this.tone(note / 2, 0.7, 'sine', 0.03, 0);
      this.musicStep += 1;
    };
    tick();
    this.musicTimer = setInterval(tick, 460);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
