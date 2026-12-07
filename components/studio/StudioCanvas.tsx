'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { JuiceStudio, StudioDesign } from '@/lib/studio/engine';

export interface StudioHandle {
  play(): void; pause(): void; seek(t: number): void; setSpeed(x: number): void; setView(v: 'auto' | 'front' | 'close' | 'top'): void;
  setSound(on: boolean): void; snapshot(): string | null; setName(n: string): void; reset(): void;
}
interface Props {
  design: StudioDesign | null;
  onProgress?: (t: number, total: number, phase: string) => void;
  onDone?: () => void; onManual?: () => void; onError?: (m: string) => void; onReady?: () => void;
}

const StudioCanvas = forwardRef<StudioHandle, Props>(function StudioCanvas({ design, onProgress, onDone, onManual, onError, onReady }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const eng = useRef<JuiceStudio | null>(null);
  const cb = useRef({ onProgress, onDone, onManual, onError, onReady });
  cb.current = { onProgress, onDone, onManual, onError, onReady };
  const [ready, setReady] = useState(false);
  const key = design ? JSON.stringify({ ...design, name: '' }) : '';

  useEffect(() => {
    let dead = false; let ro: ResizeObserver | undefined;
    (async () => {
      try {
        const { JuiceStudio } = await import('@/lib/studio/engine');
        if (dead || !canvasRef.current) return;
        const e = new JuiceStudio(canvasRef.current, { onProgress: (...a) => cb.current.onProgress?.(...a), onDone: () => cb.current.onDone?.(), onManual: () => cb.current.onManual?.(), onError: (m) => cb.current.onError?.(m) });
        eng.current = e; (window as unknown as { __studio?: JuiceStudio }).__studio = e;
        ro = new ResizeObserver(() => e.resize()); if (wrapRef.current) ro.observe(wrapRef.current); setReady(true); cb.current.onReady?.();
      } catch (err) { cb.current.onError?.((err as Error).message || 'WebGL failed'); }
    })();
    return () => { dead = true; ro?.disconnect(); eng.current?.dispose(); eng.current = null; };
  }, []);

  const lastKey = useRef('');
  useEffect(() => {
    const e = eng.current; if (!design || !e || key === lastKey.current) { if (design && eng.current) eng.current.setName(design.name); return; }
    lastKey.current = key; e.pause(); void e.setDesign(design);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, design?.name]);

  useImperativeHandle(ref, () => ({
    play: () => eng.current?.play(), pause: () => eng.current?.pause(), seek: (t) => eng.current?.seek(t), setSpeed: (x) => eng.current?.setSpeed(x), setView: (v) => eng.current?.setView(v),
    setSound: (on) => eng.current?.setSound(on), snapshot: () => eng.current?.snapshot() ?? null, setName: (n) => eng.current?.setName(n),
    reset: () => { eng.current?.pause(); eng.current?.seek(0); eng.current && (eng.current.cinematic = true); },
  }));

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="w-full h-full block touch-none outline-none" aria-label="3D juice studio" />
    </div>
  );
});
export default StudioCanvas;
