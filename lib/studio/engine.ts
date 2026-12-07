import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FragField, FruitSpec, Stream, V3, BottleRig, clamp, lerp, makeBottle, makeFruitSprite, makeMats, Mats, liquidMat, setLiquidColor, sstep } from './gfx';
import { Rig, S, blenderRig, centrifugalRig, coldpressRig, pressRig } from './rigs';
import { Sound } from './audio';

export type MachineType = 'vortex' | 'bullet' | 'coldpress' | 'centrifugal' | 'press';
export interface StudioDesign { name: string; machine: MachineType; finish: string; fruits: FruitSpec[]; programName: string; programSecs: number; ml: number; mix: string; bg: string }
export interface StudioEvents { onProgress?(t: number, total: number, phase: string): void; onDone?(): void; onManual?(): void; onError?(msg: string): void }
type K = [number, number, number, number, number, number, number];

export class JuiceStudio {
  r!: THREE.WebGLRenderer; sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120); ctl!: OrbitControls; dl = new THREE.DirectionalLight(0xffffff, 2.6);
  mats!: Mats; rig: Rig | null = null; design: StudioDesign | null = null; bottle: BottleRig | null = null; stream!: Stream; smat = liquidMat('#fa0', '#a60');
  sprites: THREE.Sprite[] = []; frags: FragField[] = []; led!: THREE.Mesh; ped!: THREE.Mesh; bgCanvas = document.createElement('canvas'); bgTex: THREE.CanvasTexture;
  t = 0; playing = false; speed = 1; total = 20; cinematic = true; done = false; sound = new Sound(); raf = 0; last = 0; keys: K[] = []; tl = { n: 0, l0: 1.1, gap: 1.05, loadEnd: 0, ps: 0, D: 7, pourStart: 0, fs: 0, fe: 0, capStart: 0, presentStart: 0 };
  dirty = true; frames = 0; ang = 0; fragAng = 0; evAcc = 0; lastEntered = 0; ms = 0; slow = 0; ev: StudioEvents; building = 0; killed = false; dpr = 1;

  constructor(public canvas: HTMLCanvasElement, ev: StudioEvents = {}) {
    this.ev = ev;
    try { this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }); } catch (e) { ev.onError?.('WebGL unavailable'); throw e; }
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); this.dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2);
    this.r.setPixelRatio(this.dpr); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sc.environment = new THREE.PMREMGenerator(this.r).fromScene(this.envScene(), 0.03).texture;
    this.bgCanvas.width = 512; this.bgCanvas.height = 320; this.bgTex = new THREE.CanvasTexture(this.bgCanvas); this.bgTex.colorSpace = THREE.SRGBColorSpace; this.sc.background = this.bgTex; this.paintBg('#f6e6a6');
    this.dl.position.set(5, 11, 8); this.dl.castShadow = true; this.dl.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(this.dl.shadow.camera, { left: -8, right: 8, top: 10, bottom: -4, near: 1, far: 40 }); this.dl.shadow.bias = -0.0003; this.dl.shadow.radius = 5; this.sc.add(this.dl, new THREE.AmbientLight(0xffffff, 0.35), new THREE.HemisphereLight(0xffffff, 0xffe8cc, 0.5));
    this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minDistance: 5, maxDistance: 26, minPolarAngle: 0.9, maxPolarAngle: 1.62, autoRotateSpeed: 1.4 });
    this.ctl.addEventListener('start', () => { if (this.cinematic && this.playing) { this.cinematic = false; ev.onManual?.(); } });
    this.mats = makeMats('#c9ccd1');
    this.ped = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.85, 0.3, 96), this.mats.pedestal); this.ped.position.y = -0.15; this.ped.receiveShadow = true; this.sc.add(this.ped);
    this.led = new THREE.Mesh(new THREE.TorusGeometry(4.72, 0.035, 8, 128), new THREE.MeshBasicMaterial({ color: 0xff4e74 })); this.led.rotation.x = Math.PI / 2; this.led.position.y = 0.0; this.sc.add(this.led);
    this.stream = new Stream(this.smat); this.smat.uniforms.uLevel.value = 1e4; this.sc.add(this.stream.mesh);
    this.cam.position.set(0, 4, 18); this.last = performance.now(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------- environment: soft-boxes for believable glass / steel reflections ---------- */
  private envScene() {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x4a4e57); const box = (w: number, h: number, c: number, p: [number, number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(c === 0xffffff ? 14 : 8), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 3, 0); s.add(m); };
    box(12, 8, 0xffffff, [-9, 8, 6]); box(3, 14, 0xdbe8ff, [10, 5, -5]); box(14, 3, 0xffffff, [0, 13, 0]); box(5, 9, 0xfff0dd, [8, 4, 8]); box(16, 3, 0xffe2c4, [0, -3, 6]); box(4, 10, 0xffffff, [-10, 3, -6]);
    return s;
  }
  paintBg(hex: string) { const x = this.bgCanvas.getContext('2d')!, g = x.createRadialGradient(300, 120, 0, 300, 150, 440); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, hex); x.fillStyle = g; x.fillRect(0, 0, 512, 320); this.bgTex.needsUpdate = true; }

  /* ---------- design -> rig, fruit, bottle, timeline ---------- */
  async setDesign(d: StudioDesign) {
    const id = ++this.building; this.design = d; this.done = false;
    const prev = this.rig; if (prev) { this.sc.remove(prev.group); }
    this.sprites.forEach((s) => this.sc.remove(s)); this.frags.forEach((f) => f.pts.parent?.remove(f.pts)); this.sprites = []; this.frags = [];
    if (this.bottle) { this.sc.remove(this.bottle.group); this.bottle = null; }
    this.mats = makeMats(d.finish); this.ped.material = this.mats.pedestal;
    this.rig = { vortex: () => blenderRig(this.mats, false), bullet: () => blenderRig(this.mats, true), coldpress: () => coldpressRig(this.mats), centrifugal: () => centrifugalRig(this.mats), press: () => pressRig(this.mats) }[d.machine]();
    this.sc.add(this.rig.group); this.paintBg(d.bg); this.rig.lcd.draw(d.programName, d.programSecs, 0);
    setLiquidColor(this.smat, d.mix); if (this.rig.lmat) setLiquidColor(this.rig.lmat, d.mix); (this.led.material as THREE.MeshBasicMaterial).color.set(d.mix);
    d.fruits.forEach((f, i) => { const sp = makeFruitSprite(f, f.id === 'watermelon' || f.id === 'pineapple' ? 1.9 : 1.55); sp.visible = false; this.sc.add(sp); this.sprites.push(sp); const ff = new FragField(f, this.rig!.kind === 'press' ? 0 : 36, i + 3); if (ff.n) { this.rig!.frag.parent.add(ff.pts); } this.frags.push(ff); });
    const capMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(d.mix).lerp(new THREE.Color(0xffffff), 0.35), roughness: 0.35, clearcoat: 0.8, metalness: 0.05 });
    const b = await makeBottle(d.name, d.fruits, d.mix, `${d.ml} ML`, capMat, this.mats.glass); if (id !== this.building) return;
    this.bottle = b; this.sc.add(b.group); this.timeline(); this.t = 0; this.dirty = true; this.resize();
  }
  setName(name: string) { if (this.design) { this.design.name = name; this.rebuildLabel(); } }
  private async rebuildLabel() { const d = this.design, b = this.bottle; if (!d || !b) return; const { labelTexture } = await import('./gfx'); const t = await labelTexture(d.name, d.fruits, d.mix, `${d.ml} ML`); (b.label.material as THREE.MeshStandardMaterial).map = t; (b.label.material as THREE.Material).needsUpdate = true; }

  private timeline() {
    const d = this.design!, rig = this.rig!, tl = this.tl; tl.n = d.fruits.length; tl.l0 = 1.1; tl.gap = rig.kind === 'press' ? 1.0 : 1.05; tl.loadEnd = tl.l0 + tl.n * tl.gap;
    tl.ps = tl.loadEnd + (rig.kind === 'jar' ? 1.3 : 0.9); tl.D = clamp(4.2 + d.programSecs / 14, 5.8, 9.5);
    if (rig.kind === 'jar') { tl.pourStart = tl.ps + tl.D + 0.5; tl.fs = tl.pourStart + 1.0; tl.fe = tl.fs + 3.8; tl.capStart = tl.fe + 1.7; }
    else { tl.pourStart = 0; tl.fs = tl.ps + 0.9; tl.fe = tl.ps + tl.D + 0.7; tl.capStart = tl.fe + 0.7; }
    tl.presentStart = tl.capStart + 1.6; this.total = tl.presentStart + 3.2;
    const cy = rig.kind === 'jar' ? 2.9 : 3.7, dz = rig.kind === 'jar' ? 1 : 1.18, bx = rig.bottleAt.x, T = tl;
    this.keys = rig.kind === 'jar' ? [
      [0, 2, 5.5, 19 * dz, 0, cy, 0], [1.2, 3, 4.3, 14.5, 0.2, cy + 0.4, 0], [T.loadEnd, 0.5, 6, 10.5, 0, cy + 1.6, 0], [T.ps, 1.3, 3.9, 9.6, 0, cy, 0], [T.ps + T.D * 0.55, -0.6, 3.1, 7.4, 0, cy + 0.2, 0], [T.pourStart, 3.8, 3.9, 12, 1.8, 3.1, 0],
      [T.fs + 1.5, 5.2, 2.6, 8.6, bx - 0.2, 2.5, 0.3], [T.fe, 5.4, 3.0, 9.4, bx - 0.4, 2.6, 0.3], [T.capStart, 2.5, 3.4, 8.6, bx - 0.4, 2.4, 0.4], [T.presentStart, 1.2, 3.2, 12.5, 0, 2.3, 0.6], [this.total, 3.2, 3.0, 13.5, 0, 2.3, 0.6]] as K[]
      : [[0, 3, 6, 21 * dz, 0, cy, 0], [1.2, 4, 5, 16 * dz, 0, cy + 0.3, 0], [T.loadEnd, 1.5, 7.5, 13 * dz, 0, cy + 1.6, 0], [T.ps, 3.5, 4.4, 11.5 * dz, 0.8, cy, 0], [T.fs + 1, bx + 3.4, 4.4, 14.5, bx - 0.8, 3.6, 0.2], [T.fe, bx + 3.6, 4.2, 14, bx - 0.8, 3.4, 0.2],
      [T.capStart, bx + 1.6, 3.3, 8.6, bx - 0.4, 2.4, 0.3], [T.presentStart, 1.2, 3.2, 12.5, 0, 2.3, 0.6], [this.total, 3.2, 3.0, 13.5, 0, 2.3, 0.6]] as K[];
  }

  /* ---------- the director: every visual is a pure function of time ---------- */
  scalars(t: number): S & { bFill: number; cap: number; present: number } {
    const { ps, D, fs, fe, pourStart, capStart, presentStart, loadEnd } = this.tl, kind = this.rig!.kind, jar = kind === 'jar';
    const bFill = clamp((t - fs) / (fe - fs)), open = kind === 'press' ? 0 : sstep(0.2, 0.9, t) * (1 - sstep(loadEnd + 0.2, loadEnd + 0.9, t));
    const speed = kind === 'press' ? 0 : sstep(ps, ps + 1.0, t) * (1 - sstep(ps + D - 0.6, ps + D, t)), proc = sstep(ps + 0.3, ps + D - 0.3, t);
    const kk = (t - ps) / D; const plunge = kind === 'press' ? (kk < 0 || kk > 1 ? 0 : Math.pow(Math.sin(Math.PI * 3 * kk), 2)) : kind === 'juicer' ? sstep(loadEnd + 0.3, ps + D * 0.65, t) : 0;
    return { t, open, speed, proc, jarFill: jar ? 0.64 * sstep(ps + 0.4, ps + D * 0.8, t) * (1 - bFill) : 0, tilt: jar ? sstep(pourStart, pourStart + 1.3, t) * (1 - sstep(fe + 0.2, fe + 1.4, t)) : 0, flow: sstep(fs, fs + 0.4, t) * (1 - sstep(fe - 0.3, fe + 0.1, t)), plunge, bFill, cap: sstep(capStart, capStart + 1.5, t), present: sstep(presentStart, presentStart + 2.2, t) };
  }
  phase(t: number) { const T = this.tl, k = this.rig?.kind; return t < 1 ? 'Preparing' : t < T.loadEnd + 0.4 ? 'Loading fruit' : t < T.ps + T.D ? (k === 'jar' ? 'Blending' : k === 'press' ? 'Pressing' : 'Extracting') : t < T.capStart ? (k === 'jar' ? 'Pouring' : 'Filling bottle') : t < T.presentStart ? 'Sealing' : 'Ready'; }

  apply(t: number, dt: number) {
    const rig = this.rig, d = this.design, b = this.bottle; if (!rig || !d || !b) return; const T = this.tl, s = this.scalars(t), press = rig.kind === 'press';
    this.fragAng += s.speed * dt * 14; rig.update(s, t, dt);
    /* fruit flight into the machine */
    d.fruits.forEach((f, i) => {
      const t0 = T.l0 + i * T.gap, k = clamp((t - t0) / 0.95), sp = this.sprites[i], ff = this.frags[i], end = press && rig.fruitRest ? rig.fruitRest(i, d.fruits.length) : rig.mouth.clone();
      const start = rig.mouth.clone().add(new V3(-3.4 + i * 0.5, 2.6, 1.6)), e = k * k * (3 - 2 * k), p = start.clone().lerp(end, e); p.y += Math.sin(Math.PI * k) * 1.0;
      sp.visible = (k > 0 && k < 1) || (press && k >= 1 && t < T.ps + T.D + 0.6); sp.position.copy(p); sp.material.rotation = (1 - k) * 4.4 * (i % 2 ? -1 : 1);
      const h0 = sp.userData.h as number, a0 = sp.userData.asp as number; let sx = 1, sy = 1;
      if (!press) sx = sy = 1 - 0.55 * sstep(0.7, 1, k); else if (k >= 1) { const fade = 1 - sstep(T.ps + T.D - 0.4, T.ps + T.D + 0.5, t); sx = (1 + 0.3 * s.plunge) * fade; sy = (1 - 0.7 * s.plunge) * 0.9 * fade; }
      sp.scale.set(h0 * a0 * sx, h0 * sy, 1);
      if (ff.n) { const appear = sstep(0, 0.35, t - (t0 + 0.9)), c = rig.frag.c, vortex = rig.kind === 'jar' ? sstep(T.ps, T.ps + 1.2, t) : rig.frag.vortex * sstep(T.ps - 0.2, T.ps + 0.8, t); ff.update(appear, this.fragAng, s.proc, vortex, c, s.proc * 0.7); }
      if (this.playing && dt > 0 && k >= 1 && this.lastEntered < i + 1 && t - t0 < 1.4) { this.lastEntered = i + 1; this.sound.plop(); }
    });
    /* stream + bottle */
    const bAt = rig.bottleAt, bs = lerp(0.6, 1.2, s.present), pos = bAt.clone().lerp(new V3(0, 0, 0.7), s.present);
    b.group.position.copy(pos); b.group.scale.setScalar(bs); b.group.rotation.y = s.present * Math.PI * 2.0; b.group.visible = true; b.setFill(s.bFill); b.setCap(s.cap);
    const mouth = new V3(pos.x, pos.y + 3.5 * bs, pos.z); b.lmat.uniforms.uTime.value = t; b.lmat.uniforms.uSwirl.value = 0; b.lmat.uniforms.uFoam.value = 0.3 + s.flow * 0.5;
    const from = rig.spout(), thick = (rig.kind === 'jar' ? 0.085 : rig.kind === 'press' ? 0.035 : 0.05) * s.flow; this.stream.set(from, mouth.clone().setX(rig.kind === 'jar' ? mouth.x : from.x).setZ(rig.kind === 'jar' ? mouth.z : from.z), thick, t, rig.kind !== 'jar');
    this.smat.uniforms.uTime.value = t;
    /* machine bows out for the hero shot */
    const g = rig.group, pr = s.present; g.visible = pr < 0.99; g.scale.setScalar(1 - 0.35 * pr); g.position.set(0, -pr * 1.5, -pr * 5);
    /* LCD (~12 Hz) */
    this.ms += dt; if (this.ms > 0.08 || dt === 0) { this.ms = 0; rig.lcd.draw(d.programName, Math.max(0, d.programSecs * (1 - s.proc)), Math.round(s.speed * 10)); }
    /* audio */
    if (this.playing && dt > 0) this.sound.set(s.speed, s.flow, rig.kind, s.proc);
    /* camera */
    if (this.cinematic && !this.ctl.autoRotate) this.camAt(t, dt);
    if (t >= this.total && !this.done) { this.done = true; this.cinematic = false; this.ctl.autoRotate = false; this.ctl.target.set(0, 2.3, 0.6); this.sound.chime(); this.ev.onDone?.(); }
    this.evAcc += dt; if (this.evAcc > 0.1 || dt === 0) { this.evAcc = 0; this.ev.onProgress?.(t, this.total, this.phase(t)); }
  }

  private camAt(t: number, dt: number) {
    const K = this.keys; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = sstep(a[0], b[0], t), asp = this.cam.aspect, f = asp < 0.8 ? 1.7 : asp < 1.2 ? 1.28 : 1;
    const tg = new V3(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u)), ps = new V3(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
    ps.sub(tg).multiplyScalar(f).add(tg); this.cam.position.copy(ps); this.ctl.target.copy(tg); this.ctl.update(); void dt;
  }
  setView(v: 'auto' | 'front' | 'close' | 'top') {
    this.cinematic = v === 'auto'; this.ctl.autoRotate = false; if (v === 'auto') return; const y = this.rig?.kind === 'jar' ? 3 : 3.8, c = v === 'close' ? 0.55 : 1;
    const dst: Record<string, [number, number, number]> = { front: [0, y + 1.2, 15], close: [0.5, y, 15], top: [0.01, y + 15, 3] }; const p = dst[v]; this.ctl.target.set(0, y, 0); this.cam.position.set(p[0], p[1], p[2] * (v === 'close' ? c : 1) * (this.cam.aspect < 1 ? 1.5 : 1));
  }

  /* ---------- transport ---------- */
  play() { if (this.done || this.t >= this.total) { this.t = 0; this.done = false; this.lastEntered = 0; this.cinematic = true; this.ctl.autoRotate = false; } this.playing = true; this.sound.start(); }
  pause() { this.playing = false; this.sound.stop(); }
  seek(t: number) { this.t = clamp(t, 0, this.total); this.done = this.t >= this.total; this.lastEntered = 0; this.cinematic = !this.done; if (!this.done) this.ctl.autoRotate = false; this.dirty = true; }
  setSpeed(x: number) { this.speed = x; }
  setSound(on: boolean) { this.sound.enabled = on; if (!on) this.sound.stop(); else if (this.playing) this.sound.start(); }
  snapshot() { this.r.render(this.sc, this.cam); return this.canvas.toDataURL('image/png'); }

  resize() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const sc = (h * this.r.getPixelRatio() * 0.5) / Math.tan((this.cam.fov * Math.PI) / 360); this.frags.forEach((f) => (f.mat.uniforms.uScale.value = sc)); }
  private loop(now: number) {
    if (this.killed) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.rig && this.bottle) { if (this.playing && !this.done) { this.t = Math.min(this.total, this.t + dt * this.speed); this.apply(this.t, dt * this.speed); } else if (this.dirty) { this.apply(this.t, 0); this.dirty = false; } }
    if (this.done) this.ctl.autoRotate = true;
    this.ctl.update(); this.r.render(this.sc, this.cam);
    this.frames++; this.slow = this.slow * 0.97 + dt * 0.03; if (this.frames > 150 && this.slow > 0.034 && this.dpr > 1) { this.dpr = 1; this.r.setPixelRatio(1); this.resize(); this.slow = 0.02; } else if (this.frames > 150 && this.slow > 0.04 && this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.dl.castShadow = false; this.slow = 0.02; }
  }
  dispose() { this.killed = true; cancelAnimationFrame(this.raf); this.sound.stop(); this.r.dispose(); this.ctl.dispose(); }
}
