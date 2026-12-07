'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/** Full-viewport flavour slider. Everything is drawn on a 1440×900 design frame scaled by --u.
 *  Piece tuple: [file, x, y, width, rotation, mirror, corner(blurred)] in design px. */
type Piece = [string, number, number, number, number, boolean, boolean];
interface Flavour { key: string; name: string; bg: string; accent: string; bottle: [number, number]; pieces: Piece[]; blurb: string; preset: string }
const P = (f: string) => `/assets/photo/${f}.png`;
const FLAVOURS: Flavour[] = [
  { key: 'berry', name: 'Berry', bg: '#C2B0DC', accent: '#6b4a8e', bottle: [518, 372], preset: 'berry-burst', blurb: 'Berry — tart, deep and antioxidant-rich.', pieces: [[P('berry-2'), 383, 178, 104, 0, false, false], [P('berry-3'), 960, 232, 118, 0, false, false], [P('berry-1'), 295, 478, 129, -8, false, false], [P('berry-1'), 1247, 455, 123, 15, false, false], [P('berry-2'), 968, 590, 110, 30, false, false], [P('berry-1'), -15, 590, 255, 0, false, true], [P('berry-3'), 1282, 40, 200, 0, false, true]] },
  { key: 'kiwi', name: 'Kiwi', bg: '#B4D58A', accent: '#6f9a26', bottle: [504, 403], preset: 'green-detox', blurb: 'Kiwi — bright, tangy and full of vitamin C.', pieces: [[P('kiwi-2'), 376, 170, 144, -150, true, false], [P('kiwi-3'), 960, 228, 152, 0, false, false], [P('kiwi-1'), 303, 460, 168, 0, false, false], [P('kiwi-2'), 1187, 462, 148, -25, false, false], [P('kiwi-2'), 946, 606, 150, 10, true, false], [P('kiwi-1'), -10, 575, 260, 0, false, true], [P('kiwi-3'), 1285, 30, 200, 0, false, true]] },
  { key: 'banana', name: 'Banana', bg: '#F3DA8A', accent: '#d3a63e', bottle: [512, 383], preset: 'tropical-glow', blurb: 'Banana — creamy, mellow and naturally sweet.', pieces: [[P('banana-1'), 387, 147, 123, 0, false, false], [P('banana-2'), 970, 223, 136, -10, true, false], [P('banana-3'), 298, 483, 132, 15, false, false], [P('banana-2'), 1245, 462, 150, 20, false, false], [P('banana-3'), 950, 582, 130, -12, false, false], [P('banana-3'), 0, 585, 235, 0, false, true], [P('banana-1'), 1280, 30, 190, 0, false, true]] },
  { key: 'strawberry', name: 'Strawberry', bg: '#F2AFC0', accent: '#d9486a', bottle: [512, 386], preset: 'ruby-hydrator', blurb: 'Strawberry — juicy, fragrant and summer-pink.', pieces: [[P('strawberry-1'), 372, 142, 128, 0, false, false], [P('strawberry-2'), 955, 225, 117, 20, false, false], [P('strawberry-3'), 290, 455, 140, -10, false, false], [P('strawberry-3'), 1250, 432, 135, 15, false, false], [P('strawberry-2'), 962, 558, 146, -15, false, false], [P('strawberry-1'), -10, 555, 245, 0, false, true], [P('strawberry-1'), 1285, 35, 200, 20, false, true]] },
];
const T = [0, .031, .134, .206, .278, .34, .412, .485, .546, .583, .62, .69, .79, .85, .93, 1];
const C = [0, .006, .012, .023, .047, .07, .105, .158, .246, .55, .825, .9, .94, .956, .975, 1];
const cover = (t: number) => { if (t >= 1) return 1; let i = 0; while (T[i + 1] < t) i++; let k = (t - T[i]) / (T[i + 1] - T[i]); k = k * k * (3 - 2 * k); return C[i] + (C[i + 1] - C[i]) * k; };
const PF = [0.4, 0.3, 0.15, 0.55, 0.75]; // word, shadow, bottle, fruit, corner parallax factors
const SHADOWS = [[345, 650, 170, 24], [720, 708, 320, 30], [1318, 638, 160, 22], [1045, 760, 150, 22]];
const STEPS = ['Pick your fruits', 'Choose the machine', 'Watch it blend in 3D', 'We bottle & deliver'];

export default function HeroSlider() {
  const root = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLElement | null)[]>([]);
  const layers = useRef<HTMLElement[][]>([[], [], [], []]);
  const words = useRef<(HTMLElement | null)[]>([]);
  const [cur, setCur] = useState(0);
  const st = useRef({ cur: 0, busy: false, last: 0, u: 1, mobile: false });

  const layout = () => {
    const el = root.current; if (!el) return; const w = el.clientWidth, h = el.clientHeight, s = st.current;
    s.mobile = w <= 820 || h > w * 1.1; s.u = s.mobile ? Math.max(0.1, Math.min(w / 640, (h - 200) / 620)) : Math.min(w / 1440, h / 900);
    el.style.setProperty('--u', s.u + 'px'); el.style.setProperty('--fy', s.mobile ? '24px' : '0px');
    const cv = document.createElement('canvas').getContext('2d')!;
    FLAVOURS.forEach((f, i) => {
      cv.font = '700 100px Poppins, sans-serif'; const m = cv.measureText(f.name), ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const vis = s.mobile ? Math.min(1440, w / s.u) * 0.92 : 1400; let size = 445, ls = 0.005;
      if (ink * 4.45 > (s.mobile ? vis : 1330)) { ls = -0.035; size = Math.min(445, (vis / ink) * 100); }
      const base = 403.5 + 0.698 * size / 2, el2 = words.current[i]; if (el2) { el2.style.fontSize = `calc(var(--u)*${size})`; el2.style.letterSpacing = ls + 'em'; el2.style.top = `calc(var(--u)*${base - 0.85 * size})`; }
    });
  };

  const go = (to: number, dir: number) => {
    const s = st.current; if (s.busy || to === s.cur) return; s.last = Date.now();
    const a = slides.current[s.cur]!, b = slides.current[to]!, la = layers.current[s.cur], lb = layers.current[to];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { a.style.display = 'none'; b.style.display = 'block'; s.cur = to; setCur(to); return; }
    s.busy = true; setCur(to); b.style.display = 'block'; b.style.zIndex = '1'; a.style.zIndex = '2'; const FW = 1440 * s.u, t0 = performance.now();
    const f = (now: number) => {
      const t = (now - t0) / 970, c = cover(t);
      a.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
      la.forEach((l) => (l.style.transform = `translateX(${-dir * c * 0.14 * FW}px)`));
      const k = Math.min(1, Math.max(0, (t - 0.5) / 0.42)), e = k * (2 - k);
      lb.forEach((l, i) => (l.style.transform = `translateX(${dir * (1 - e) * PF[i] * FW}px)`));
      if (t < 1) requestAnimationFrame(f);
      else { a.style.display = 'none'; a.style.clipPath = ''; la.forEach((l) => (l.style.transform = '')); lb.forEach((l) => (l.style.transform = '')); b.style.zIndex = '2'; s.cur = to; s.busy = false; }
    };
    requestAnimationFrame(f);
  };
  const next = () => go((st.current.cur + 1) % 4, 1), prev = () => go((st.current.cur + 3) % 4, -1);
  const user = (fn: () => void) => () => { st.current.last = Date.now(); fn(); };

  useEffect(() => {
    layout(); document.fonts?.ready.then(layout); const ro = new ResizeObserver(layout); if (root.current) ro.observe(root.current);
    const intro = layers.current[0], FW = 1440 * st.current.u;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) intro.forEach((l, i) => l.animate([{ transform: `translateX(${PF[i] * FW}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.22,.8,.3,1)' }));
    const timer = setInterval(() => { if (!document.hidden && Date.now() - st.current.last > 8000) next(); }, 4200);
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') user(next)(); if (e.key === 'ArrowLeft') user(prev)(); };
    addEventListener('keydown', key); return () => { clearInterval(timer); ro.disconnect(); removeEventListener('keydown', key); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const down = useRef<[number, number] | null>(null);
  const flav = FLAVOURS[cur];
  return (
    <div ref={root} className="hs relative w-full overflow-hidden select-none" style={{ height: '100dvh', minHeight: 560, background: flav.bg, touchAction: 'pan-y', transition: 'background .4s' }}
      onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
      onPointerUp={(e) => { const d = down.current; down.current = null; if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) user(dx < 0 ? next : prev)(); }}>
      <style>{`
        .hs .sl{position:absolute;inset:0;overflow:hidden}.hs .fr{position:absolute;width:calc(var(--u)*1440);height:calc(var(--u)*900);left:calc(50% - var(--u)*720);top:calc(50% - var(--u)*450 + var(--fy))}
        .hs .L{position:absolute;inset:0}.hs .wd{position:absolute;left:0;width:100%;text-align:center;font-family:Poppins,sans-serif;font-weight:700;line-height:1;white-space:nowrap;color:#fff}
        .hs .it{position:absolute}.hs .it img{width:100%;height:auto;display:block;pointer-events:none;-webkit-user-drag:none}.hs .cn{filter:blur(calc(var(--u)*9))}
        .hs .bob{animation:hsbob var(--d,4s) ease-in-out var(--dl,0s) infinite alternate}@keyframes hsbob{from{transform:translateY(calc(var(--u)*-7)) rotate(calc(var(--r)*1deg - 3deg))}to{transform:translateY(calc(var(--u)*7)) rotate(calc(var(--r)*1deg + 3deg))}}
        .hs .sh{position:absolute;background:radial-gradient(closest-side,rgba(60,40,80,.22),transparent);border-radius:50%;filter:blur(calc(var(--u)*4))}
        @media (prefers-reduced-motion:reduce){.hs .bob{animation:none;transform:rotate(calc(var(--r)*1deg))}}`}</style>
      {FLAVOURS.map((f, n) => {
        const L = layers.current[n]; return (
          <section key={f.key} ref={(e) => { slides.current[n] = e; }} className="sl" style={{ background: f.bg, display: n === 0 ? 'block' : 'none', zIndex: n === 0 ? 2 : 0 }} aria-hidden={n !== cur}>
            <div className="fr">
              <div className="L" ref={(e) => { if (e) L[0] = e; }}><div className="wd" ref={(e) => { words.current[n] = e; }}>{f.name}</div></div>
              <div className="L" ref={(e) => { if (e) L[1] = e; }}>{SHADOWS.map(([cx, cy, w, h], i) => <div key={i} className="sh" style={{ left: `calc(var(--u)*${cx - w / 2})`, top: `calc(var(--u)*${cy - h / 2})`, width: `calc(var(--u)*${w})`, height: `calc(var(--u)*${h})` }} />)}</div>
              <div className="L" ref={(e) => { if (e) L[2] = e; }}>{/* eslint-disable-next-line @next/next/no-img-element */}
                <div className="it" style={{ left: `calc(var(--u)*${f.bottle[0]})`, top: `calc(var(--u)*135)`, width: `calc(var(--u)*${f.bottle[1]})` }}><img src={`/assets/photo/${f.key}-0.png`} alt={`${f.name} smoothie bottle`} /></div></div>
              {[false, true].map((corner, li) => (
                <div key={li} className="L" ref={(e) => { if (e) L[3 + li] = e; }}>
                  {f.pieces.filter((p) => p[6] === corner).map((p, i) => (
                    <div key={i} className={`it ${corner ? 'cn' : ''}`} style={{ left: `calc(var(--u)*${p[1]})`, top: `calc(var(--u)*${p[2]})`, width: `calc(var(--u)*${p[3]})`, transform: p[5] ? 'scaleX(-1)' : undefined }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="bob" src={p[0]} alt="" style={{ ['--r' as string]: p[4], ['--d' as string]: `${3.2 + ((i * 37 + n * 11) % 18) / 10}s`, ['--dl' as string]: `${-((i * 13 + n * 7) % 40) / 10}s` }} loading={n === 0 ? 'eager' : 'lazy'} />
                    </div>))}
                </div>))}
            </div>
          </section>);
      })}

      {/* about sidebar: small black text, desktop only */}
      <aside className="hidden md:block absolute z-10 text-[#111] border-l-2 border-[#111] pl-4 pointer-events-none" style={{ left: 'clamp(24px,3.6vw,52px)', top: 'clamp(150px,18vh,200px)', width: 'clamp(190px,16vw,236px)', fontSize: 'clamp(11.5px,.95vw,13.5px)', lineHeight: 1.55 }}>
        <small className="block font-semibold tracking-[.2em] text-[10px] mb-2">BLENDU · DESIGN-A-JUICE STUDIO</small>
        <p className="mb-2.5">We’re an online juice studio. You design the blend — fruits, machine, finish — watch it made in 3D, and we bottle it fresh and deliver it to your door.</p>
        <ol className="grid gap-1 list-none p-0 m-0">{STEPS.map((s, i) => <li key={s}><b className="inline-block w-6">0{i + 1}</b>{s}</li>)}</ol>
        <em key={cur} className="block not-italic font-medium border-t border-[#111] mt-3 pt-2 anim-fade-up">{flav.blurb}</em>
      </aside>

      {/* flavour tabs */}
      <nav className="absolute z-10 left-1/2 -translate-x-1/2 flex gap-5 sm:gap-10 text-white font-medium text-[13px] sm:text-base" style={{ top: 'clamp(84px,11vh,112px)', textShadow: '0 1px 6px rgba(90,70,40,.25)' }} aria-label="Flavours">
        {FLAVOURS.map((f, i) => <button key={f.key} onClick={user(() => go(i, i > st.current.cur ? 1 : -1))} aria-current={i === cur} className={`relative pb-1 transition-opacity ${i === cur ? 'opacity-100' : 'opacity-75 hover:opacity-100'}`}>{f.name}<span className="absolute left-0 right-0 bottom-0 h-0.5 bg-white rounded transition-transform duration-500 origin-left" style={{ transform: `scaleX(${i === cur ? 1 : 0})` }} /></button>)}
      </nav>
      <Link href={`/studio?preset=${flav.preset}`} className="absolute z-10 left-1/2 -translate-x-1/2 bottom-8 sm:bottom-9 px-7 py-3 rounded-full bg-white/90 text-[#2b2233] font-bold tracking-[.18em] text-xs sm:text-sm shadow-lg hover:bg-white transition" style={{ textShadow: 'none' }}>BUILD YOUR OWN</Link>
      <button onClick={user(prev)} aria-label="Previous flavour" className="absolute z-10 left-3 sm:left-8 bottom-6 sm:bottom-8 w-12 h-12 grid place-items-center text-white"><ArrowLeft /></button>
      <button onClick={user(next)} aria-label="Next flavour" className="absolute z-10 right-3 sm:right-8 bottom-6 sm:bottom-8 w-12 h-12 grid place-items-center text-white"><ArrowRight /></button>
    </div>
  );
}
