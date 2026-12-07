import * as THREE from 'three';

export const V3 = THREE.Vector3;
export type V3 = THREE.Vector3;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** seeded random so every replay of the same design is identical */
export const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export type P2 = [number, number];
export const lathe = (pts: P2[], seg = 72) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
/** smooth Catmull-Rom profile through control points (radius, y) */
export const spline = (pts: P2[], n = 56): P2[] => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(n).map((v) => [Math.max(v.x, 0), v.y] as P2);

/* ---------------- textures ---------------- */
function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, srgb = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const brushedTex = () => canvasTex(256, 256, (x) => {
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) { const v = 90 + Math.random() * 150 | 0; x.fillStyle = `rgba(${v},${v},${v},.32)`; x.fillRect(0, Math.random() * 256, 256, 1 + Math.random()); }
});
export const knurlTex = () => canvasTex(128, 16, (x) => { x.fillStyle = '#777'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#eee'; for (let i = 0; i < 32; i++) x.fillRect(i * 4, 0, 2, 16); });

export interface Mats { body: THREE.MeshPhysicalMaterial; steel: THREE.MeshStandardMaterial; chrome: THREE.MeshStandardMaterial; rubber: THREE.MeshStandardMaterial; gloss: THREE.MeshPhysicalMaterial; glass: THREE.MeshStandardMaterial; pedestal: THREE.MeshStandardMaterial }
export function makeMats(finish: string): Mats {
  const br = brushedTex();
  return {
    body: new THREE.MeshPhysicalMaterial({ color: finish, roughness: 0.28, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xdfe2e6, metalness: 1, roughness: 0.34, bumpMap: br, bumpScale: 0.6, roughnessMap: br, envMapIntensity: 1.2 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.82, metalness: 0 }),
    gloss: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }),
    glass: glassMat(),
    pedestal: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.05 }),
  };
}

/** Additive, fresnel-weighted glass: reflections strongest at grazing angles, background stays visible.
 *  Not a transmission material, so liquid/fruit inside sort correctly and it runs on phones. */
export function glassMat(a0 = 0.02, a1 = 0.3) {
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 0.025, transparent: true, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.25 });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquation = THREE.AddEquation;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
      diffuseColor.a = mix(${a0.toFixed(3)}, ${a1.toFixed(3)}, fr);
      outgoingLight *= 1.0 + fr * 0.9;
      #include <opaque_fragment>`);
  };
  return m;
}

/* ---------------- liquid ---------------- */
const LQ_V = `varying vec3 vW; varying vec3 vN;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const LQ_F = `uniform vec3 uC1; uniform vec3 uC2; uniform float uLevel; uniform float uTime; uniform float uSwirl; uniform float uOpacity; uniform float uFoam; uniform vec2 uAxis; uniform vec3 uKey; uniform float uFlecks;
varying vec3 vW; varying vec3 vN;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){
  if (vW.y > uLevel) discard;
  vec3 V = normalize(cameraPosition - vW); vec3 col;
  if (gl_FrontFacing) {
    vec3 N = normalize(vN); float fr = pow(1.0 - max(dot(N,V),0.0), 2.4);
    float depth = clamp((uLevel - vW.y) / 3.0, 0.0, 1.0);
    col = mix(uC1, uC2, 0.3 + 0.55 * depth);
    col += fr * 0.2 + pow(max(dot(reflect(-uKey,N),V),0.0), 28.0) * 0.4;
    float fl = n(vW.xy*13.0 + uTime*0.6) * n(vW.zy*11.0 - uTime*0.5); col *= 0.93 + uFlecks * 0.2 * fl;
    float foam = smoothstep(0.26, 0.0, uLevel - vW.y) * uFoam; col = mix(col, uC1*1.2 + 0.14, foam * (0.55 + 0.45*n(vW.xz*10.0 + uTime)));
  } else {
    vec3 rd = normalize(vW - cameraPosition); float t = (uLevel - cameraPosition.y) / rd.y; vec3 P = cameraPosition + rd * t;
    vec2 q = P.xz - uAxis; float r = length(q); float a = atan(q.y, q.x);
    float sp = n(vec2(a*2.0 + uTime*3.0*uSwirl + r*8.0*uSwirl, r*6.0 - uTime*uSwirl*2.0));
    col = mix(uC1*1.12 + 0.08, uC2, sp * 0.55);
    col = mix(col, uC2 * 0.3, uSwirl * exp(-r*r*5.0) * 0.9);
    col = mix(col, vec3(1.0), uFoam * 0.3 * n(P.xz*13.0));
  }
  gl_FragColor = vec4(col, uOpacity);
}`;
export function liquidMat(c1: string, c2: string) {
  return new THREE.ShaderMaterial({
    vertexShader: LQ_V, fragmentShader: LQ_F, side: THREE.DoubleSide, transparent: true,
    uniforms: { uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uLevel: { value: -9 }, uTime: { value: 0 }, uSwirl: { value: 0 }, uOpacity: { value: 0.93 }, uFoam: { value: 0.5 }, uAxis: { value: new THREE.Vector2() }, uKey: { value: new THREE.Vector3(0.4, 0.8, 0.5).normalize() }, uFlecks: { value: 1 } },
  });
}
export const setLiquidColor = (m: THREE.ShaderMaterial, hex: string) => { const c = new THREE.Color(hex); m.uniforms.uC1.value.copy(c).lerp(new THREE.Color(0xffffff), 0.1); m.uniforms.uC2.value.copy(c).multiplyScalar(0.72); };

/** Pour / drip stream: a tapered tube whose spine is a falling arc from a to b */
export class Stream {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; N = 22; M = 10; pos: Float32Array;
  constructor(mat: THREE.ShaderMaterial) {
    this.mat = mat; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.N * (this.M + 1) * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.pos.length), 3));
    const idx: number[] = []; for (let i = 0; i < this.N - 1; i++) for (let j = 0; j < this.M; j++) { const a = i * (this.M + 1) + j, b = a + 1, c = a + this.M + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  set(a: THREE.Vector3, b: THREE.Vector3, r: number, time: number, vertical = false) {
    this.mesh.visible = r > 0.004; if (!this.mesh.visible) return;
    const nrm = this.mesh.geometry.attributes.normal as THREE.BufferAttribute, p: THREE.Vector3[] = [];
    for (let i = 0; i < this.N; i++) { const s = i / (this.N - 1); p.push(vertical ? new V3(lerp(a.x, b.x, s) + Math.sin(time * 9 + s * 5) * 0.004, lerp(a.y, b.y, s), a.z) : new V3(lerp(a.x, b.x, 1 - (1 - s) * (1 - s)), lerp(a.y, b.y, s * s), lerp(a.z, b.z, s))); }
    for (let i = 0; i < this.N; i++) {
      const t = p[Math.min(i + 1, this.N - 1)].clone().sub(p[Math.max(i - 1, 0)]).normalize(), n1 = new V3().crossVectors(t, new V3(0, 0, 1)); if (n1.lengthSq() < 1e-4) n1.set(1, 0, 0); n1.normalize(); const n2 = new V3().crossVectors(t, n1);
      const rr = r * (1 - 0.35 * (i / this.N)) * (1 + Math.sin(time * 14 + i * 0.7) * 0.06);
      for (let j = 0; j <= this.M; j++) { const th = (j / this.M) * Math.PI * 2, d = n1.clone().multiplyScalar(Math.cos(th)).add(n2.clone().multiplyScalar(Math.sin(th))), k = (i * (this.M + 1) + j) * 3; this.pos[k] = p[i].x + d.x * rr; this.pos[k + 1] = p[i].y + d.y * rr; this.pos[k + 2] = p[i].z + d.z * rr; nrm.setXYZ(i * (this.M + 1) + j, d.x, d.y, d.z); }
    }
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; nrm.needsUpdate = true;
  }
}

/* ---------------- fruit: real photo cut-outs ---------------- */
export interface FruitSpec { id: string; color: string; pieces: { file: string; w: number; h: number }[] }
const loader = new THREE.TextureLoader(); const cache = new Map<string, THREE.Texture>();
export const photo = (file: string) => { let t = cache.get(file); if (!t) { t = loader.load(`/assets/fruit3d/${file}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(file, t); } return t; };

export function makeFruitSprite(f: FruitSpec, h = 1.5) {
  const pc = f.pieces[0], m = new THREE.SpriteMaterial({ map: photo(pc.file), transparent: true, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.set(h * (pc.w / pc.h), h, 1); s.userData.h = h; s.userData.asp = pc.w / pc.h; return s;
}

const FR_V = `attribute vec4 aRect; attribute float aRot; attribute float aSize; uniform float uScale; varying vec4 vRect; varying float vRot;
void main(){ vRect = aRect; vRot = aRot; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const FR_F = `uniform sampler2D map; uniform vec3 uTint; uniform float uTintAmt; varying vec4 vRect; varying float vRot;
void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vRot), s = sin(vRot); p = vec2(c*p.x - s*p.y, s*p.x + c*p.y) + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
  vec4 t = texture2D(map, vRect.xy + vec2(p.x, 1.0 - p.y) * vRect.zw); if (t.a < 0.45) discard;
  float edge = smoothstep(0.0, 0.12, min(min(p.x, 1.0-p.x), min(p.y, 1.0-p.y)));
  gl_FragColor = vec4(mix(t.rgb, uTint, uTintAmt) * (0.78 + 0.22 * edge), 1.0); }`;

/** Chopped fruit pieces: each point shows a random crop of the real photo, positions are a pure function of time */
export class FragField {
  pts: THREE.Points; n: number; base: Float32Array; par: Float32Array; mat: THREE.ShaderMaterial; seed: number;
  constructor(f: FruitSpec, n = 34, seed = 1) {
    const r = rng(seed * 977 + 13); this.n = n; this.seed = seed; this.base = new Float32Array(n * 3); this.par = new Float32Array(n * 5);
    const rect = new Float32Array(n * 4), rot = new Float32Array(n), size = new Float32Array(n);
    for (let i = 0; i < n; i++) { const w = 0.16 + r() * 0.2, h = w * (0.8 + r() * 0.4); rect.set([0.12 + r() * (0.76 - w), 0.12 + r() * (0.76 - h), w, h], i * 4); rot[i] = r() * 6.28; size[i] = 0.2 + r() * 0.2; this.par.set([r() * 6.28, 0.15 + r() * 0.85, r(), 0.6 + r() * 1.2, r()], i * 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.base, 3)); g.setAttribute('aRect', new THREE.BufferAttribute(rect, 4)); g.setAttribute('aRot', new THREE.BufferAttribute(rot, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    this.mat = new THREE.ShaderMaterial({ vertexShader: FR_V, fragmentShader: FR_F, uniforms: { map: { value: photo(f.pieces[Math.min(1, f.pieces.length - 1)].file) }, uScale: { value: 600 }, uTint: { value: new THREE.Color(f.color) }, uTintAmt: { value: 0 } } });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.visible = false;
  }
  /** appear 0..1, spin (rad/s-ish accumulated angle), proc 0..1 (blended away), region in local coords */
  update(appear: number, ang: number, proc: number, vortex: number, c: { x: number; z: number; r: number; y0: number; y1: number }, tint: number) {
    this.pts.visible = appear > 0.01; if (!this.pts.visible) return;
    const g = this.pts.geometry, pos = g.attributes.position as THREE.BufferAttribute, sz = g.attributes.aSize as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i++) {
      const [th0, rr, hh, sp, ph] = [this.par[i * 5], this.par[i * 5 + 1], this.par[i * 5 + 2], this.par[i * 5 + 3], this.par[i * 5 + 4]];
      const th = th0 + ang * sp, rad = c.r * rr * (1 - 0.35 * proc), rest = c.y0 + 0.12 + hh * 0.55, lift = c.y0 + 0.2 + hh * (c.y1 - c.y0 - 0.4);
      const y = lerp(rest, lift + Math.sin(ang * 0.7 + ph * 9) * 0.12, vortex);
      pos.setXYZ(i, c.x + Math.cos(th) * rad * (0.4 + 0.6 * vortex), y, c.z + Math.sin(th) * rad * (0.4 + 0.6 * vortex));
      const keep = 1 - sstep(0.15 + ph * 0.5, 0.75 + ph * 0.25, proc); sz.setX(i, (0.2 + ((i * 7919) % 100) / 100 * 0.2) * appear * keep * (1 - 0.5 * proc));
    }
    pos.needsUpdate = true; sz.needsUpdate = true; this.mat.uniforms.uTintAmt.value = tint;
  }
}

/* ---------------- bottle ---------------- */
export interface BottleRig { group: THREE.Group; liquid: THREE.Mesh; lmat: THREE.ShaderMaterial; cap: THREE.Group; label: THREE.Mesh; setFill(f: number): void; setCap(c: number): void }
const BOTTLE: P2[] = spline([[0, 0.02], [0.82, 0.02], [1.0, 0.16], [1.06, 0.7], [1.06, 2.3], [0.98, 2.85], [0.72, 3.3], [0.6, 3.5], [0.58, 3.78]], 48);
export async function makeBottle(name: string, fruits: FruitSpec[], mix: string, mlLabel: string, cap: THREE.Material, glass: THREE.Material): Promise<BottleRig> {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(lathe([...BOTTLE, [0.5, 3.78], [0.5, 3.5], ...BOTTLE.slice().reverse().map((p) => [Math.max(p[0] - 0.07, 0), p[1] - 0.0] as P2).slice(1)], 72), glass); shell.renderOrder = 10; g.add(shell);
  const inner: P2[] = BOTTLE.map((p) => [Math.max(p[0] - 0.08, 0), p[1]] as P2).filter((p) => p[1] < 3.45);
  const lmat = liquidMat(mix, mix); setLiquidColor(lmat, mix); lmat.uniforms.uAxis.value.set(0, 0);
  const liquid = new THREE.Mesh(lathe([...inner, [0, inner[inner.length - 1][1]]], 72), lmat); liquid.renderOrder = 5; g.add(liquid);
  const capG = new THREE.Group(); const cm = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.56, 72), cap); cm.position.y = 0.28; capG.add(cm);
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.655, 0.655, 0.36, 72, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, bumpMap: knurlTex(), bumpScale: 1.4, transparent: true, opacity: 0.001 })); rib.position.y = 0.28; capG.add(rib);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 12, 64), cap); lip.rotation.x = Math.PI / 2; lip.position.y = 0.02; capG.add(lip); g.add(capG);
  const lab = await labelTexture(name, fruits, mix, mlLabel);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.075, 1.075, 1.75, 80, 1, true, -1.3, 2.6), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.6, transparent: true, side: THREE.DoubleSide })); label.position.y = 1.45; g.add(label);
  const top = 3.2;
  return {
    group: g, liquid, lmat, cap: capG, label,
    setFill(f) { lmat.uniforms.uLevel.value = g.position.y + (0.12 + f * (top - 0.12)) * g.scale.y; lmat.uniforms.uAxis.value.set(g.position.x, g.position.z); },
    setCap(c) { capG.visible = c > 0.001; capG.position.y = 3.78 + (1 - sstep(0, 0.7, c)) * 2.2 - sstep(0.6, 1, c) * 0.04; capG.rotation.y = (1 - c) * 12; },
  };
}
export async function labelTexture(name: string, fruits: FruitSpec[], mix: string, ml: string) {
  await Promise.all([document.fonts.load('800 80px "Baloo 2"'), document.fonts.load('600 28px Poppins'), document.fonts.load('700 60px "Dancing Script"')].map((p) => p.catch(() => null)));
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d')!;
  const col = new THREE.Color(mix); const hsl = { h: 0, s: 0, l: 0 }; col.getHSL(hsl); const ac = '#' + new THREE.Color().setHSL(hsl.h, Math.min(0.75, hsl.s + 0.1), 0.36).getHexString();
  x.clearRect(0, 0, 1024, 640); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(30, 14, 964, 612, 150); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 3; x.stroke(); x.textAlign = 'center'; x.fillStyle = ac;
  x.font = '800 150px "Baloo 2", sans-serif'; x.fillText('Blendu', 512, 170); x.fillStyle = '#5a4a38'; x.font = '600 30px Poppins, sans-serif';
  try { (x as unknown as { letterSpacing: string }).letterSpacing = '12px'; } catch { /* older browsers */ } x.fillText('SMOOTHIE', 512, 222); x.font = '500 19px Poppins, sans-serif'; x.fillText('REAL FRUIT · NO ADDED SUGAR', 512, 254);
  const imgs = await Promise.all(fruits.slice(0, 4).map((f) => new Promise<HTMLImageElement>((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(i); i.src = `/assets/fruit3d/${f.pieces[0].file}`; })));
  const H = 150, tw = imgs.reduce((a, i) => a + H * ((i.width || H) / (i.height || H)) + 8, -8); let px = 512 - tw / 2;
  imgs.forEach((i) => { if (!i.width) return; const w = H * (i.width / i.height); x.drawImage(i, px, 272, w, H); px += w + 8; });
  let fs = 74; x.font = `700 ${fs}px "Dancing Script", cursive`; while (x.measureText(name).width > 760 && fs > 36) { fs -= 4; x.font = `700 ${fs}px "Dancing Script", cursive`; }
  x.fillStyle = ac; x.fillText(name, 512, 500); x.fillStyle = '#6b5a45'; x.font = '600 20px Poppins, sans-serif';
  x.fillText(fruits.map((f) => f.id.toUpperCase()).join(' · ').slice(0, 44), 512, 546); x.fillText(ml, 512, 582);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
