'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Camera, Check, Eye, Minus, Pause, Play, Plus, RotateCcw, ShoppingBag, Sparkles, Volume2, VolumeX } from 'lucide-react';
import Navbar from '@/components/Navbar';
import NutritionGauge from '@/components/NutritionGauge';
import CheckoutModal from '@/components/CheckoutModal';
import StudioCanvas, { StudioHandle } from '@/components/studio/StudioCanvas';
import { CATALOG } from '@/lib/catalog';
import { QuoteResponse } from '@/lib/pricing';
import type { MachineType, StudioDesign } from '@/lib/studio/engine';

type Manifest = { fruit: Record<string, { file: string; w: number; h: number }[]> };
type Tab = 'fruits' | 'machine' | 'finish' | 'boost';
const STEPS = ['Loading fruit', 'Process', 'Pour', 'Sealing', 'Ready'];
const stepOf = (p: string) => (p === 'Preparing' ? -1 : p === 'Loading fruit' ? 0 : ['Blending', 'Pressing', 'Extracting'].includes(p) ? 1 : ['Pouring', 'Filling bottle'].includes(p) ? 2 : p === 'Sealing' ? 3 : 4);
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const tint = (hex: string, t: number) => '#' + rgb(hex).map((v) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join('');
function mixColors(hexes: string[]) {
  if (!hexes.length) return '#f3da8a';
  const a = hexes.map(rgb).reduce((s, c) => [s[0] + c[0], s[1] + c[1], s[2] + c[2]], [0, 0, 0]).map((v) => v / hexes.length), g = (a[0] + a[1] + a[2]) / 3;
  return '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, g + (v - g) * 1.35))).toString(16).padStart(2, '0')).join('');
}
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const card = (on: boolean) => `border-2 transition ${on ? 'border-[#2b2233] shadow-md' : 'border-transparent shadow-sm'}`;

function StudioContent() {
  const sp = useSearchParams(); const preset = CATALOG.signatureRecipes.find((r) => r.id === sp.get('preset'));
  const [manifest, setManifest] = useState<Manifest | null>(null); const [tab, setTab] = useState<Tab>('fruits');
  const [fruitIds, setFruitIds] = useState<string[]>(preset?.fruits ?? ['strawberry', 'banana', 'mango']);
  const [machineId, setMachineId] = useState(preset?.machine ?? 'vortex'); const [colourId, setColourId] = useState(preset?.colourway ?? CATALOG.colourways[0].id);
  const [programId, setProgramId] = useState(preset?.program ?? CATALOG.programs[0].id); const [sizeId, setSizeId] = useState(preset?.size ?? CATALOG.sizes[1].id);
  const [boosterIds, setBoosterIds] = useState<string[]>([]); const [name, setName] = useState(preset?.name ?? 'My Signature Mix');
  const [quote, setQuote] = useState<QuoteResponse | null>(null); const [phase, setPhase] = useState<'build' | 'run' | 'done'>('build'); const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0); const [total, setTotal] = useState(20); const [label, setLabel] = useState('Preparing'); const [sound, setSound] = useState(true); const [speed, setSpeed] = useState(1);
  const [manual, setManual] = useState(false); const [err, setErr] = useState(''); const [checkout, setCheckout] = useState(false); const [qty, setQty] = useState(1);
  const h = useRef<StudioHandle>(null);

  useEffect(() => { fetch('/assets/fruit3d/manifest.json').then((r) => r.json()).then(setManifest).catch(() => setErr('Could not load fruit images.')); }, []);
  const fruits = useMemo(() => CATALOG.fruits.filter((f) => manifest?.fruit[f.id]), [manifest]);
  const machine = CATALOG.machines.find((m) => m.id === machineId)!, colour = CATALOG.colourways.find((c) => c.id === colourId)!, program = CATALOG.programs.find((p) => p.id === programId)!, size = CATALOG.sizes.find((s) => s.id === sizeId)!;
  const selected = fruitIds.map((id) => CATALOG.fruits.find((f) => f.id === id)!).filter(Boolean);
  const mix = useMemo(() => mixColors(selected.map((f) => f.color)), [fruitIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const design: StudioDesign | null = useMemo(() => {
    if (!manifest || selected.length < 2) return null;
    return { name, machine: machine.type as MachineType, finish: colour.hex, fruits: selected.map((f) => ({ id: f.id, color: f.color, pieces: manifest.fruit[f.id] })), programName: program.name, programSecs: program.secs, ml: size.ml, mix, bg: tint(mix, 0.72) };
  }, [manifest, fruitIds, machineId, colourId, programId, sizeId, name, mix]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // prices always come from the server
    if (selected.length < 2) { setQuote(null); return; }
    const ctl = new AbortController();
    fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ fruits: fruitIds, machine: machineId, colourway: colourId, program: programId, size: sizeId, boosters: boosterIds, qty: 1, name }) })
      .then((r) => r.json()).then((q) => { if (q && !q.error) setQuote(q); }).catch(() => undefined);
    return () => ctl.abort();
  }, [fruitIds, machineId, colourId, programId, sizeId, boosterIds]); // eslint-disable-line react-hooks/exhaustive-deps

  const touch = useCallback(() => { if (phase !== 'build') { h.current?.reset(); setPhase('build'); setT(0); setPaused(false); } }, [phase]);
  const toggleFruit = (id: string) => { touch(); setFruitIds((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 5 ? [...c, id] : c)); };
  const start = () => { if (!design) return; setPhase('run'); setPaused(false); setManual(false); h.current?.setView('auto'); h.current?.play(); };
  const togglePlay = () => { if (phase !== 'run') { start(); return; } if (paused) { h.current?.play(); setPaused(false); } else { h.current?.pause(); setPaused(true); } };
  const save = () => { const u = h.current?.snapshot(); if (!u) return; const a = document.createElement('a'); a.href = u; a.download = `blendu-${name.replace(/\W+/g, '-').toLowerCase()}.png`; a.click(); };
  const stepIdx = stepOf(label), running = phase === 'run';
  const tabBtn = (k: Tab, text: string) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition ${tab === k ? 'bg-[#2b2233] text-white' : 'bg-white text-[#2b2233]/70'}`}>{text}</button>;

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-[#fffcf6] flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col lg:flex-row-reverse min-h-0 lg:pt-20">
        <section className="relative flex-1 min-h-[64dvh] lg:min-h-0 overflow-hidden" style={{ background: `radial-gradient(120% 90% at 55% 35%, #fffaf0, ${tint(mix, 0.72)})` }}>
          <StudioCanvas ref={h} design={design} onError={setErr} onProgress={(a, b, p) => { setT(a); setTotal(b); setLabel(p); }} onDone={() => { setPhase('done'); setPaused(false); }} onManual={() => setManual(true)} />
          <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none px-2">
            <ol className="flex gap-1 bg-white/70 backdrop-blur-md rounded-full px-1.5 py-1.5 shadow-sm text-[11px] sm:text-xs font-semibold">
              {STEPS.map((s, i) => <li key={s} className={`px-2.5 py-1 rounded-full transition ${phase !== 'build' && i === stepIdx ? 'bg-[#2b2233] text-white' : phase !== 'build' && i < stepIdx ? '' : 'text-[#2b2233]/40'}`}>{phase !== 'build' && i < stepIdx ? <Check className="inline w-3 h-3 mr-1" /> : null}{s}</li>)}
            </ol>
          </div>
          {selected.length < 2 && <div className="absolute inset-0 grid place-items-center pointer-events-none"><span className="bg-white/85 px-5 py-3 rounded-2xl font-semibold shadow">Pick at least 2 fruits to begin</span></div>}
          {err && <div className="absolute inset-x-4 top-16 bg-red-50 text-red-700 text-sm rounded-xl px-4 py-3 shadow">{err.includes('WebGL') ? 'Your browser could not start 3D graphics. Enable hardware acceleration or try Chrome, Edge or Safari.' : err}</div>}
          {manual && running && <button onClick={() => { h.current?.setView('auto'); setManual(false); }} className="absolute top-16 right-3 bg-white/85 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold shadow flex items-center gap-1"><Eye className="w-3.5 h-3.5" />Auto camera</button>}
          <div className="absolute left-2 right-2 sm:left-4 sm:right-4 bottom-2 sm:bottom-4 bg-white/80 backdrop-blur-md rounded-2xl shadow-lg px-3 py-2 flex items-center gap-2 sm:gap-3">
            <button onClick={togglePlay} disabled={!design} className="w-10 h-10 shrink-0 rounded-full bg-[#2b2233] text-white grid place-items-center disabled:opacity-30" aria-label={running && !paused ? 'Pause' : 'Play'}>{running && !paused ? <Pause className="w-4 h-4" /> : phase === 'done' ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}</button>
            <span className="text-[11px] font-mono tabular-nums w-[34px]">{fmt(t)}</span>
            <input type="range" min={0} max={total} step={0.01} value={t} disabled={phase === 'build'} aria-label="Timeline" className="flex-1 min-w-0 accent-[#ff4e74] h-1" onChange={(e) => { const v = +e.target.value; h.current?.pause(); setPaused(true); h.current?.seek(v); setT(v); }} />
            <span className="text-[11px] font-mono tabular-nums w-[34px] text-right">{fmt(total)}</span>
            <button onClick={() => { const n = speed === 1 ? 2 : speed === 2 ? 0.5 : 1; setSpeed(n); h.current?.setSpeed(n); }} className="text-xs font-bold px-2 py-1 rounded-lg bg-white" aria-label="Playback speed">{speed}×</button>
            <div className="hidden sm:flex gap-1">{(['front', 'close', 'top'] as const).map((v) => <button key={v} onClick={() => { h.current?.setView(v); setManual(true); }} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-white capitalize">{v}</button>)}</div>
            <button onClick={() => { setSound(!sound); h.current?.setSound(!sound); }} className="w-8 h-8 grid place-items-center rounded-lg bg-white" aria-label="Sound">{sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}</button>
            <button onClick={save} className="w-8 h-8 grid place-items-center rounded-lg bg-white" aria-label="Save image"><Camera className="w-4 h-4" /></button>
          </div>
          {phase === 'done' && quote && (
            <div className="absolute lg:top-1/2 lg:-translate-y-1/2 right-3 left-3 lg:left-auto bottom-20 lg:bottom-auto lg:w-[340px] bg-white/92 backdrop-blur-xl rounded-3xl shadow-2xl p-5 anim-fade-up max-h-[58%] lg:max-h-[80%] overflow-auto">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#ff4e74]"><Sparkles className="w-3.5 h-3.5" />YOUR CREATION IS READY</div>
              <input value={name} maxLength={26} onChange={(e) => setName(e.target.value)} className="mt-1 w-full font-display text-2xl font-extrabold bg-transparent border-b border-dashed border-[#2b2233]/25 focus:outline-none focus:border-[#2b2233]" aria-label="Juice name" />
              <p className="text-xs text-[#2b2233]/65 mt-2">{selected.map((f) => f.name).join(' · ')} — {machine.name}, {program.name}, {size.ml} ml, {colour.name}.</p>
              <div className="mt-3"><NutritionGauge selectedFruits={selected} sizeMl={size.ml} /></div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm"><button className="w-7 h-7 rounded-full bg-[#fff7ec] grid place-items-center" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Fewer"><Minus className="w-3.5 h-3.5" /></button><b>{qty}</b><button className="w-7 h-7 rounded-full bg-[#fff7ec] grid place-items-center" onClick={() => setQty(Math.min(CATALOG.maxQty, qty + 1))} aria-label="More"><Plus className="w-3.5 h-3.5" /></button></div>
                <div className="text-right"><div className="text-[11px] text-[#2b2233]/55">Total incl. delivery</div><div className="font-extrabold text-lg">{quote.currency} {(quote.unit * qty + quote.delivery).toLocaleString()}</div></div>
              </div>
              <button onClick={() => setCheckout(true)} className="mt-3 w-full rounded-full bg-[#ff4e74] text-white font-bold py-3 flex items-center justify-center gap-2 shadow-lg hover:brightness-105"><ShoppingBag className="w-4 h-4" />Order &amp; deliver</button>
              <div className="mt-2 flex gap-2"><button onClick={() => { h.current?.reset(); setPhase('build'); setT(0); }} className="flex-1 rounded-full border border-[#2b2233]/25 py-2 text-sm font-semibold">Remix</button><button onClick={start} className="flex-1 rounded-full border border-[#2b2233]/25 py-2 text-sm font-semibold">Replay</button></div>
            </div>
          )}
        </section>

        <aside className="lg:w-[400px] shrink-0 bg-[#fffcf6] border-t lg:border-t-0 lg:border-r border-black/5 flex flex-col min-h-0">
          <div className="px-4 pt-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">{tabBtn('fruits', `Fruits · ${fruitIds.length}/5`)}{tabBtn('machine', 'Machine')}{tabBtn('finish', 'Finish')}{tabBtn('boost', 'Boosters')}</div>
          <div className="flex-1 overflow-y-auto px-4 pb-4 min-h-0">
            {tab === 'fruits' && <div className="grid grid-cols-3 gap-2.5 pt-1">{fruits.map((f) => { const on = fruitIds.includes(f.id); return (
              <button key={f.id} onClick={() => toggleFruit(f.id)} className={`relative rounded-2xl p-2 text-center bg-white hover:-translate-y-0.5 ${card(on)}`}>
                {on && <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#2b2233] text-white grid place-items-center"><Check className="w-3 h-3" /></span>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/assets/fruit3d/${manifest!.fruit[f.id][0].file}`} alt={f.name} loading="lazy" className="w-full h-16 object-contain drop-shadow" />
                <div className="text-[11px] font-bold mt-1 leading-tight">{f.name}</div><div className="text-[10px] text-[#2b2233]/55">+{CATALOG.currency} {f.price}</div></button>); })}</div>}
            {tab === 'machine' && <div className="grid gap-2.5 pt-1">{CATALOG.machines.map((m) => (
              <button key={m.id} onClick={() => { touch(); setMachineId(m.id); }} className={`text-left rounded-2xl p-3.5 bg-white ${card(machineId === m.id)}`}>
                <div className="flex items-center justify-between"><b className="text-sm">{m.name}</b><span className="text-[10px] font-bold bg-[#fff0f3] text-[#ff4e74] rounded-full px-2 py-0.5">{m.badge}</span></div>
                <div className="text-[11px] text-[#ff4e74] font-semibold">{m.subtitle}</div><p className="text-xs text-[#2b2233]/65 mt-1">{m.desc}</p>
                <div className="text-[11px] mt-1.5 flex gap-3 text-[#2b2233]/70"><span>Nutrients kept: <b>{m.nutrientRetention}%</b></span><span>{m.pulpLevel}</span><span className="ml-auto font-semibold">{m.price ? `+${CATALOG.currency} ${m.price}` : 'included'}</span></div></button>))}</div>}
            {tab === 'finish' && <div className="pt-1 space-y-5">
              <div><h4 className="text-xs font-bold tracking-wider text-[#2b2233]/55 mb-2">MACHINE FINISH</h4><div className="flex gap-3">{CATALOG.colourways.map((c) => <button key={c.id} onClick={() => { touch(); setColourId(c.id); }} title={c.name} aria-label={c.name} className={`w-10 h-10 rounded-full border-2 transition ${colourId === c.id ? 'border-[#2b2233] scale-110' : 'border-white shadow'}`} style={{ background: c.hex }} />)}</div></div>
              <div><h4 className="text-xs font-bold tracking-wider text-[#2b2233]/55 mb-2">PROGRAM</h4><div className="grid gap-2">{CATALOG.programs.map((p) => <button key={p.id} onClick={() => { touch(); setProgramId(p.id); }} className={`flex items-center text-left rounded-xl p-3 bg-white ${card(programId === p.id)}`}><div><b className="text-sm">{p.name}</b><div className="text-[11px] text-[#2b2233]/60">{p.desc} · {fmt(p.secs)}</div></div><span className="ml-auto text-xs font-semibold">{p.price ? `+${p.price}` : 'incl.'}</span></button>)}</div></div>
              <div><h4 className="text-xs font-bold tracking-wider text-[#2b2233]/55 mb-2">BOTTLE SIZE</h4><div className="flex gap-2">{CATALOG.sizes.map((s) => <button key={s.id} onClick={() => { touch(); setSizeId(s.id); }} className={`flex-1 rounded-full py-2 text-sm font-semibold bg-white ${card(sizeId === s.id)}`}>{s.ml} ml</button>)}</div></div></div>}
            {tab === 'boost' && <div className="grid gap-2 pt-1">{CATALOG.boosters.map((b) => { const on = boosterIds.includes(b.id); return (
              <button key={b.id} onClick={() => setBoosterIds((c) => (c.includes(b.id) ? c.filter((x) => x !== b.id) : [...c, b.id]))} className={`flex items-center gap-3 text-left rounded-xl p-3 bg-white ${card(on)}`}><span className="w-3 h-3 rounded-full shrink-0" style={{ background: b.color }} /><div><b className="text-sm">{b.name}</b><div className="text-[11px] text-[#2b2233]/60">{b.benefit}</div></div><span className="ml-auto text-xs font-semibold">+{b.price}</span></button>); })}</div>}
          </div>
          <div className="px-4 py-3 border-t border-black/5 bg-white/80 backdrop-blur pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-3">
              <input value={name} maxLength={26} onChange={(e) => setName(e.target.value)} aria-label="Juice name" className="min-w-0 flex-1 bg-[#fff7ec] rounded-xl px-3 py-2 text-sm font-semibold" placeholder="Name your juice" />
              <div className="text-right leading-tight shrink-0"><div className="text-[10px] text-[#2b2233]/55">Per bottle</div><b className="text-base">{quote ? `${quote.currency} ${quote.unit}` : '—'}</b></div>
            </div>
            <button onClick={start} disabled={!design || running} className="mt-2 w-full rounded-full bg-[#2b2233] text-white font-bold py-3 disabled:opacity-40 hover:brightness-110 transition">{running ? 'Making your juice…' : phase === 'done' ? 'Make it again' : 'Start the process'}</button>
          </div>
        </aside>
      </div>
      {quote && <CheckoutModal quote={{ ...quote, qty, sub: quote.unit * qty, total: quote.unit * qty + quote.delivery }} juiceName={name} isOpen={checkout} onClose={() => setCheckout(false)} onQuantityChange={setQty} />}
    </div>
  );
}

export default function StudioPage() { return <Suspense fallback={<div className="min-h-screen grid place-items-center">Loading studio…</div>}><StudioContent /></Suspense>; }
