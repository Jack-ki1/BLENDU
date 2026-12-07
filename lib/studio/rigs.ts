import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Mats, V3, P2, lathe, spline, liquidMat, lerp, clamp, sstep } from './gfx';

/** Per-frame scalars the director computes; every rig animates purely from these. */
export interface S { t: number; open: number; speed: number; proc: number; jarFill: number; tilt: number; flow: number; plunge: number }
export interface Lcd { mesh: THREE.Mesh; draw(label: string, secs: number, bars: number): void }
export interface Rig {
  kind: 'jar' | 'juicer' | 'press'; group: THREE.Group; mouth: V3; bottleAt: V3; frag: { parent: THREE.Object3D; c: { x: number; z: number; r: number; y0: number; y1: number }; vortex: number };
  lmat?: THREE.ShaderMaterial; spout(): V3; update(s: S, time: number, dt: number): void; lcd: Lcd; fruitRest?: (i: number, n: number) => V3; squash?: (sp: THREE.Sprite, plunge: number) => void;
}

export function makeLcd(w = 1.0, h = 0.34): Lcd {
  const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * h / w); const x = c.getContext('2d')!; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  return { mesh, draw(label, secs, bars) {
    x.fillStyle = '#03100b'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#4dffb4'; x.textAlign = 'left'; x.font = '600 26px monospace'; x.fillText(label.toUpperCase().slice(0, 15), 14, 36);
    x.textAlign = 'right'; x.font = '700 58px monospace'; x.fillText(`${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, c.width - 14, c.height - 18);
    for (let i = 0; i < 10; i++) { x.globalAlpha = i < bars ? 1 : 0.15; x.fillRect(14 + i * 11, c.height - 56, 8, 34); } x.globalAlpha = 1; t.needsUpdate = true;
  } };
}
const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
const wpos = (o: THREE.Object3D, x: number, y: number, z: number) => { o.updateWorldMatrix(true, false); return o.localToWorld(new V3(x, y, z)); };

/** front control panel: gloss slab + LCD + knob */
function panel(g: THREE.Group, m: Mats, lcd: Lcd, x: number, y: number, z: number, tilt: number) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.x = tilt; g.add(p);
  add(p, new RoundedBoxGeometry(1.5, 0.82, 0.16, 5, 0.06), m.gloss, 0, 0, 0, false);
  lcd.mesh.position.set(0, 0.17, 0.085); p.add(lcd.mesh);
  const knob = add(p, new THREE.CylinderGeometry(0.19, 0.2, 0.12, 48), m.chrome, 0, -0.22, 0.1, false); knob.rotation.x = Math.PI / 2;
  add(p, new THREE.BoxGeometry(0.025, 0.1, 0.02), m.gloss, 0, -0.14, 0.17, false);
  return p;
}

/* ============================ BLENDER / BULLET ============================ */
export function blenderRig(m: Mats, bullet: boolean): Rig {
  const g = new THREE.Group(), lcd = makeLcd(), hs = bullet ? 0.64 : 1, R = bullet ? 1.15 : 1.3;
  add(g, lathe(spline([[0, 0], [1.55, 0], [1.62, 0.1], [1.56, 0.55], [1.38, 1.15], [1.26, 1.55], [1.22, 1.7], [0, 1.7]]), 96), m.body);
  const ring = add(g, new THREE.TorusGeometry(1.2, 0.05, 16, 96), m.chrome, 0, 1.7, 0); ring.rotation.x = Math.PI / 2; panel(g, m, lcd, 0, 0.88, 1.38, -0.14);
  const jar = new THREE.Group(); jar.position.y = 1.7; g.add(jar); const top = 3.62 * hs;
  const outer = spline([[0.55, 0], [0.7, 0.08], [1.0, 0.55 * hs], [R - 0.14, 1.6 * hs], [R - 0.05, 3.1 * hs], [R, top]], 40);
  const innerR = outer.map((p) => [Math.max(p[0] - 0.07, 0), p[1] + (p[1] < 0.2 ? 0.1 : 0)] as P2).slice(1).reverse();
  add(jar, lathe([...outer, [R + 0.02, top + 0.04], [R - 0.06, top + 0.04], ...innerR, [0, 0.16]], 96), m.glass, 0, 0, 0, false).renderOrder = 10;
  const lmat = liquidMat('#ffaa24', '#c87810'); const lq = new THREE.Mesh(lathe([...innerR.slice().reverse().filter((p) => p[1] > 0.15), [0, top]].sort((a, b) => a[1] - b[1]).map((p) => [Math.max(p[0] - 0.015, 0), p[1]] as P2), 72), lmat); lq.renderOrder = 5; jar.add(lq);
  const col = add(jar, new THREE.CylinderGeometry(0.8, 0.9, 0.22, 64), m.chrome, 0, 0.0, 0, false); add(jar, new THREE.CylinderGeometry(0.9, 0.9, 0.12, 64), m.rubber, 0, -0.1, 0, false); void col;
  const blades = new THREE.Group(); blades.position.y = 0.26; jar.add(blades); add(blades, new THREE.CylinderGeometry(0.07, 0.09, 0.4, 24), m.steel, 0, -0.05, 0);
  [0, 1].forEach((k) => { const b = add(blades, new THREE.BoxGeometry(1.7, 0.025, 0.2), m.steel, 0, 0.06 + k * 0.1, 0, false); b.rotation.y = k * Math.PI / 2; b.rotation.z = k ? -0.35 : 0.35; });
  if (!bullet) { const pts = [[-1.12, 0.9], [-1.62, 1.25], [-1.78, 2.2], [-1.45, 3.1], [-1.28, 3.3]].map(([x, y]) => new V3(x, y, 0)); add(jar, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.11, 12), m.gloss); }
  const lid = new THREE.Group(); lid.position.y = top; jar.add(lid);
  add(lid, lathe([[0, 0], [R + 0.0, 0], [R + 0.05, 0.1], [R - 0.15, 0.2], [0.5, 0.26], [0.46, 0.48], [0, 0.48]], 72), m.rubber); add(lid, new THREE.CylinderGeometry(0.3, 0.34, 0.5, 40), m.glass, 0, 0.55, 0, false).renderOrder = 10;
  const lipL = new V3(R, top, 0); const Plip0 = new V3(R, 1.7 + top, 0), PlipPour = new V3(2.95, 3.35, 0.5);
  const rig: Rig = {
    kind: 'jar', group: g, lmat, lcd, mouth: new V3(0, 1.7 + top + 0.6, 0), bottleAt: new V3(3.6, 0, 0.5), frag: { parent: jar, c: { x: 0, z: 0, r: R - 0.3, y0: 0.25, y1: top - 0.3 }, vortex: 0 },
    spout: () => wpos(jar, lipL.x, lipL.y, lipL.z),
    update(s, time, dt) {
      const o = s.open; lid.position.set(-o * 1.7, top + o * 2.4, -o * 0.3); lid.rotation.set(0, 0, o * 0.5);
      blades.rotation.y += s.speed * 38 * dt; jar.position.set(0, 1.7, 0); jar.rotation.set(0, 0, 0);
      const th = -1.75 * s.tilt, pl = Plip0.clone().lerp(PlipPour, sstep(0, 1, s.tilt)), c = Math.cos(th), sn = Math.sin(th);
      jar.rotation.z = th; jar.position.set(pl.x - (lipL.x * c - lipL.y * sn), pl.y - (lipL.x * sn + lipL.y * c), pl.z);
      jar.position.x += Math.sin(time * 50) * 0.012 * s.speed; jar.position.z += Math.cos(time * 43) * 0.012 * s.speed;
      jar.updateMatrixWorld(true); const u = lmat.uniforms, fillY = 0.2 + s.jarFill * (top - 0.5); const axis = jar.localToWorld(new V3(0, fillY, 0)), lip = jar.localToWorld(lipL.clone()), low = jar.localToWorld(new V3(-R + 0.1, 0.2, 0));
      u.uLevel.value = s.jarFill < 0.003 ? -9 : s.tilt > 0.02 ? clamp(Math.min(axis.y, lip.y - 0.02), low.y + 0.02, 99) : axis.y; u.uTime.value = time; u.uSwirl.value = s.speed * (1 - sstep(0.85, 1, s.proc)); u.uAxis.value.set(axis.x, axis.z); u.uFoam.value = 0.25 + s.proc * 0.6;
    },
  };
  return rig;
}

/* ============================ COLD-PRESS JUICER ============================ */
export function coldpressRig(m: Mats): Rig {
  const g = new THREE.Group(), lcd = makeLcd(0.9, 0.3);
  add(g, lathe(spline([[0, 0], [1.5, 0], [1.56, 0.1], [1.5, 1.4], [1.36, 2.5], [1.3, 3.0], [0, 3.0]]), 96), m.body); const r = add(g, new THREE.TorusGeometry(1.28, 0.05, 16, 96), m.chrome, 0, 3.0, 0); r.rotation.x = Math.PI / 2;
  panel(g, m, lcd, 0, 1.35, 1.36, -0.1);
  add(g, new THREE.CylinderGeometry(1.1, 1.1, 1.95, 72, 1, true), m.glass, 0, 3.98, 0, false).renderOrder = 10; add(g, new THREE.CylinderGeometry(1.18, 1.18, 0.12, 72), m.steel, 0, 3.0, 0);
  const aug = new THREE.Group(); aug.position.y = 3.05; g.add(aug); add(aug, new THREE.CylinderGeometry(0.34, 0.58, 1.9, 40), m.rubber, 0, 0.95, 0);
  const pts: V3[] = []; for (let i = 0; i <= 120; i++) { const u = i / 120; pts.push(new V3(Math.cos(u * 6.28 * 3.2) * (0.62 + u * 0.12), 0.1 + u * 1.7, Math.sin(u * 6.28 * 3.2) * (0.62 + u * 0.12))); }
  add(aug, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.17, 10), new THREE.MeshPhysicalMaterial({ color: 0xe8d9b5, roughness: 0.3, clearcoat: 0.6 }));
  const hop = add(g, new THREE.CylinderGeometry(1.2, 1.1, 1.4, 72, 1, true), m.glass, 0, 5.65, 0, false); hop.renderOrder = 10; const hr = add(g, new THREE.TorusGeometry(1.2, 0.05, 12, 72), m.steel, 0, 6.35, 0); hr.rotation.x = Math.PI / 2;
  const cap = add(g, new THREE.CylinderGeometry(1.24, 1.24, 0.16, 72), m.body, 0, 6.45, 0);
  const sp = add(g, new THREE.CylinderGeometry(0.17, 0.2, 1.1, 24), m.steel, 1.55, 3.25, 0); sp.rotation.z = Math.PI / 2 + 0.12; const tip = new V3(2.05, 3.12, 0);
  const pulp = add(g, new RoundedBoxGeometry(0.7, 0.4, 0.5, 3, 0.1), m.rubber, -1.55, 3.2, 0); void pulp;
  const rig: Rig = { kind: 'juicer', group: g, lcd, mouth: new V3(0, 7.2, 0), bottleAt: new V3(2.05, 0, 0), frag: { parent: g, c: { x: 0, z: 0, r: 0.85, y0: 4.6, y1: 6.2 }, vortex: 0.55 }, spout: () => tip.clone(),
    update(s, time, dt) { cap.position.set(-s.open * 1.6, 6.45 + s.open * 1.9, 0); cap.rotation.z = s.open * 0.5; aug.rotation.y -= s.speed * 1.6 * dt; if (s.speed > 0) { g.position.x = Math.sin(time * 40) * 0.004; } } };
  return rig;
}

/* ============================ CENTRIFUGAL EXTRACTOR ============================ */
export function centrifugalRig(m: Mats): Rig {
  const g = new THREE.Group(), lcd = makeLcd(0.9, 0.3);
  add(g, lathe(spline([[0, 0], [1.7, 0], [1.78, 0.1], [1.72, 1.2], [1.62, 2.3], [1.55, 2.9], [0, 2.9]]), 96), m.body); const rr = add(g, new THREE.TorusGeometry(1.56, 0.06, 16, 96), m.chrome, 0, 2.9, 0); rr.rotation.x = Math.PI / 2;
  panel(g, m, lcd, 0, 1.25, 1.62, -0.1);
  const basket = new THREE.Group(); basket.position.y = 2.95; g.add(basket); add(basket, new THREE.ConeGeometry(1.25, 0.8, 64, 1, true), m.steel, 0, 0.4, 0).material = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 1, roughness: 0.25, side: THREE.DoubleSide, wireframe: false });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; const b = add(basket, new THREE.BoxGeometry(0.03, 0.74, 0.14), m.steel, Math.cos(a) * 0.6, 0.38, Math.sin(a) * 0.6, false); b.rotation.y = -a; b.rotation.z = 0.0; b.position.set(Math.cos(a) * 0.62, 0.38, Math.sin(a) * 0.62); }
  add(g, lathe(spline([[1.58, 2.9], [1.55, 3.3], [1.25, 3.78], [0.85, 4.0]]), 72), m.glass, 0, 0, 0, false).renderOrder = 10;
  add(g, new THREE.CylinderGeometry(0.64, 0.64, 2.2, 56, 1, true), m.glass, -0.2, 5.1, 0, false).renderOrder = 10; const cr = add(g, new THREE.TorusGeometry(0.64, 0.05, 12, 56), m.steel, -0.2, 6.2, 0); cr.rotation.x = Math.PI / 2;
  const pusher = add(g, new THREE.CylinderGeometry(0.5, 0.5, 2.4, 40), m.body, -0.2, 7.6, 0); add(pusher, new THREE.SphereGeometry(0.3, 24, 16), m.gloss, 0, 1.3, 0, false);
  const sp = add(g, new THREE.CylinderGeometry(0.16, 0.2, 1.0, 24), m.steel, 1.9, 3.3, 0); sp.rotation.z = Math.PI / 2 + 0.12; const tip = new V3(2.4, 3.2, 0);
  add(g, new RoundedBoxGeometry(1.5, 1.2, 1.2, 4, 0.12), m.glass, 0, 1.0, -2.0, false).renderOrder = 10; add(g, new RoundedBoxGeometry(1.4, 1.0, 1.1, 4, 0.1), new THREE.MeshStandardMaterial({ color: 0xb48e5c, roughness: 0.9 }), 0, 0.9, -2.0, false);
  return { kind: 'juicer', group: g, lcd, mouth: new V3(-0.2, 8.4, 0), bottleAt: new V3(2.4, 0, 0), frag: { parent: g, c: { x: -0.2, z: 0, r: 0.45, y0: 4.2, y1: 6.2 }, vortex: 0.3 }, spout: () => tip.clone(),
    update(s, time, dt) { basket.rotation.y -= s.speed * 60 * dt; pusher.position.y = 7.6 - s.plunge * 2.2 + s.open * 0.0; g.position.x = Math.sin(time * 70) * 0.006 * s.speed; } };
}

/* ============================ HYDRAULIC CITRUS PRESS ============================ */
export function pressRig(m: Mats): Rig {
  const g = new THREE.Group(), lcd = makeLcd(0.9, 0.3), H = 2.8;
  add(g, new RoundedBoxGeometry(4.6, H, 2.6, 6, 0.14), m.steel, 0.4, H / 2, 0); panel(g, m, lcd, 0.4, 1.3, 1.31, 0);
  add(g, new THREE.CylinderGeometry(0.26, 0.3, 4.0, 40), m.chrome, -1.6, H + 2.0, -0.4); add(g, new THREE.CylinderGeometry(0.5, 0.55, 0.3, 40), m.body, -1.6, H + 0.15, -0.4);
  const bowl = add(g, lathe(spline([[0, 0], [1.3, 0.0], [1.45, 0.12], [1.4, 0.7], [1.5, 0.8]]), 72), m.steel, 0.4, H, 0); void bowl; add(g, lathe([[0, 0], [0.2, 0.2], [0.55, 0.45], [0.85, 0.52], [0.85, 0.46]], 64), m.chrome, 0.4, H + 0.05, 0);
  const sp = add(g, new THREE.CylinderGeometry(0.15, 0.18, 1.0, 24), m.steel, 1.85, H + 0.45, 0); sp.rotation.z = Math.PI / 2 + 0.15; const tip = new V3(2.4, H + 0.35, 0);
  const arm = new THREE.Group(); arm.position.set(-1.6, H + 3.9, -0.4); g.add(arm); add(arm, new RoundedBoxGeometry(2.2, 0.42, 0.6, 4, 0.1), m.body, 1.0, 0, 0.4); add(arm, new THREE.CylinderGeometry(0.06, 0.06, 4.2, 12), m.chrome, -1.6, 0, 0.4).rotation.z = Math.PI / 2; add(arm, new THREE.SphereGeometry(0.28, 24, 16), m.gloss, -3.7, 0, 0.4);
  const head = new THREE.Group(); g.add(head); add(head, lathe(spline([[0, 0], [0.5, 0.05], [0.85, 0.3], [0.8, 0.5], [0.4, 0.55]]), 64), m.chrome, 0, 0, 0); add(head, new THREE.CylinderGeometry(0.16, 0.16, 1.7, 20), m.chrome, 0, 0.9, 0);
  const rest = new V3(0.4, H + 1.7, 0);
  return { kind: 'press', group: g, lcd, mouth: new V3(0.4, H + 3.0, 0), bottleAt: new V3(2.4, 0, 0), frag: { parent: g, c: { x: 0.4, z: 0, r: 0.5, y0: H, y1: H + 1 }, vortex: 0 }, spout: () => tip.clone(),
    fruitRest: (i, n) => new V3(0.4 + (i - (n - 1) / 2) * 0.14, H + 0.62 + i * 0.12, 0.05 * i),
    squash: (sp2, pl) => { const h0 = sp2.userData.h as number; sp2.scale.y = h0 * (1 - 0.72 * pl) * 0.55; sp2.scale.x = sp2.scale.x * (1 + 0.25 * pl); },
    update(s) { head.position.set(0.4, lerp(rest.y, H + 0.62 + 0.18, s.plunge), 0); arm.rotation.z = -0.32 * s.plunge; } };
}
