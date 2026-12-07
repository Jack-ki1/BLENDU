/** Procedural sound design (WebAudio, no files): motor whine that follows RPM, noise for pouring/crunching, plop + chime. */
type Ctx = AudioContext;
export class Sound {
  enabled = true; private ctx?: Ctx; private mo?: { o1: OscillatorNode; o2: OscillatorNode; g: GainNode; f: BiquadFilterNode }; private po?: { g: GainNode; f: BiquadFilterNode }; private noise?: AudioBuffer; private on = false;
  start() {
    if (!this.enabled || this.on) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!this.ctx) this.ctx = new AC(); const c = this.ctx; void c.resume();
      const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(c.destination); o1.start(); o2.start(); this.mo = { o1, o2, g, f };
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
      const ns = c.createBufferSource(); ns.buffer = b; ns.loop = true; const pf = c.createBiquadFilter(), pg = c.createGain(); pf.type = 'bandpass'; pf.frequency.value = 1400; pf.Q.value = 0.7; pg.gain.value = 0; ns.connect(pf); pf.connect(pg); pg.connect(c.destination); ns.start(); this.po = { g: pg, f: pf }; this.on = true;
    } catch { /* audio blocked */ }
  }
  stop() { if (!this.on) return; try { this.mo?.o1.stop(); this.mo?.o2.stop(); if (this.po) this.po.g.gain.value = 0; } catch { /* already stopped */ } this.mo = undefined; this.on = false; }
  set(speed: number, flow: number, kind: string, proc: number) {
    if (!this.on || !this.ctx || !this.mo || !this.po) return; const t = this.ctx.currentTime, hi = kind === 'jar' ? 520 : 300, base = kind === 'press' ? 0 : 1;
    this.mo.o1.frequency.setTargetAtTime(70 + speed * hi, t, 0.08); this.mo.o2.frequency.setTargetAtTime(35 + speed * hi * 0.5, t, 0.08); this.mo.f.frequency.setTargetAtTime(300 + speed * 1800, t, 0.1); this.mo.g.gain.setTargetAtTime(0.045 * speed * base * (1 - proc * 0.2), t, 0.08);
    this.po.g.gain.setTargetAtTime(0.05 * flow + (kind === 'jar' ? 0.03 * speed : 0.02 * speed), t, 0.06); this.po.f.frequency.setTargetAtTime(900 + flow * 900 + speed * 1500, t, 0.1);
  }
  private tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine') {
    if (!this.ctx || !this.enabled) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, c.currentTime); o.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  plop() { this.tone(420, 90, 0.18, 0.12); this.tone(180, 60, 0.12, 0.08, 'triangle'); }
  chime() { this.tone(880, 880, 0.9, 0.09); this.tone(1318, 1318, 1.1, 0.06); this.tone(1760, 1760, 1.2, 0.03); }
}
