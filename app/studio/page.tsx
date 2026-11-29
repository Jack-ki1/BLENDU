'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Studio3D from '@/components/Studio3D';
import NutritionGauge from '@/components/NutritionGauge';
import CheckoutModal from '@/components/CheckoutModal';
import { CATALOG, Fruit, Machine, Colourway, Program, BottleSize, Booster } from '@/lib/catalog';
import { QuoteResponse } from '@/lib/pricing';
import { Check, ChevronRight, RefreshCw, ShoppingBag, ShieldCheck, Flame } from 'lucide-react';

function StudioContent() {
  const searchParams = useSearchParams();
  const presetParam = searchParams.get('preset');

  // Studio Configuration State
  const [selectedFruitIds, setSelectedFruitIds] = useState<string[]>(['banana', 'strawberry']);
  const [machineId, setMachineId] = useState<string>('vortex');
  const [colourwayId, setColourwayId] = useState<string>('steel');
  const [programId, setProgramId] = useState<string>('smooth');
  const [sizeId, setSizeId] = useState<string>('500');
  const [selectedBoosterIds, setSelectedBoosterIds] = useState<string[]>([]);
  const [juiceName, setJuiceName] = useState<string>('Sunrise Berry Silk');

  // Animation & Order State
  const [isBlending, setIsBlending] = useState(false);
  const [blendComplete, setBlendComplete] = useState(false);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Load preset if provided in URL
  useEffect(() => {
    if (presetParam) {
      const match = CATALOG.signatureRecipes.find(r => r.id === presetParam || r.name.toLowerCase().includes(presetParam.toLowerCase()));
      if (match) {
        setSelectedFruitIds(match.fruits);
        setMachineId(match.machine);
        setColourwayId(match.colourway);
        setProgramId(match.program);
        setSizeId(match.size);
        setJuiceName(match.name);
      }
    }
  }, [presetParam]);

  // Active object references
  const selectedFruits = selectedFruitIds.map(id => CATALOG.fruits.find(f => f.id === id)!).filter(Boolean);
  const activeMachine = CATALOG.machines.find(m => m.id === machineId) || CATALOG.machines[0];
  const activeColourway = CATALOG.colourways.find(c => c.id === colourwayId) || CATALOG.colourways[0];
  const activeProgram = CATALOG.programs.find(p => p.id === programId) || CATALOG.programs[0];
  const activeSize = CATALOG.sizes.find(s => s.id === sizeId) || CATALOG.sizes[1];

  // Fetch Authoritative Server Quote
  useEffect(() => {
    let active = true;
    const fetchQuote = async () => {
      if (selectedFruitIds.length < 2) {
        setQuote(null);
        return;
      }
      try {
        const res = await fetch('/api/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fruits: selectedFruitIds,
            machine: machineId,
            colourway: colourwayId,
            program: programId,
            size: sizeId,
            boosters: selectedBoosterIds,
            qty: quote?.qty || 1,
            name: juiceName
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (active) setQuote(data);
        }
      } catch {
        // Fallback or retry
      }
    };

    fetchQuote();
    return () => { active = false; };
  }, [selectedFruitIds, machineId, colourwayId, programId, sizeId, selectedBoosterIds, juiceName]);

  const toggleFruit = (id: string) => {
    if (isBlending || blendComplete) return;
    if (selectedFruitIds.includes(id)) {
      if (selectedFruitIds.length > 2) {
        setSelectedFruitIds(selectedFruitIds.filter(f => f !== id));
      }
    } else {
      if (selectedFruitIds.length < 5) {
        setSelectedFruitIds([...selectedFruitIds, id]);
      }
    }
  };

  const toggleBooster = (id: string) => {
    if (selectedBoosterIds.includes(id)) {
      setSelectedBoosterIds(selectedBoosterIds.filter(b => b !== id));
    } else {
      setSelectedBoosterIds([...selectedBoosterIds, id]);
    }
  };

  const startBlend = () => {
    if (selectedFruitIds.length < 2 || isBlending) return;
    setIsBlending(true);
  };

  const onBlendFinished = () => {
    setIsBlending(false);
    setBlendComplete(true);
  };

  const handleReset = () => {
    setIsBlending(false);
    setBlendComplete(false);
  };

  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Control Palette (Juice Architecture) */}
        <div className="lg:col-span-5 flex flex-col gap-6 max-h-[calc(100vh-120px)] overflow-y-auto pr-1">
          {/* Header & Blend Name */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ff4e74]">
                Recipe Name
              </span>
              <span className="text-xs text-gray-500">
                {selectedFruitIds.length} / 5 Fruits Picked
              </span>
            </div>
            <input
              type="text"
              value={juiceName}
              onChange={(e) => setJuiceName(e.target.value)}
              placeholder="Name your custom blend"
              className="w-full text-lg sm:text-xl font-display font-extrabold text-[#2b2233] bg-[#fffcf6] border border-gray-200 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
            />
          </div>

          {/* 1. Fruits Selector Grid */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#2b2233]">
                1. Select Fresh Fruits
              </h3>
              <span className="text-xs text-gray-400 font-medium">Choose 2 to 5</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto p-1">
              {CATALOG.fruits.map((f) => {
                const isSelected = selectedFruitIds.includes(f.id);
                return (
                  <button
                    key={f.id}
                    onClick={() => toggleFruit(f.id)}
                    className={`relative p-3 rounded-2xl border text-left transition-all duration-200 flex flex-col items-center justify-between ${
                      isSelected
                        ? 'border-[#2b2233] bg-[#2b2233]/5 ring-2 ring-[#2b2233]'
                        : 'border-gray-100 hover:border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <div className="relative w-14 h-14 mb-2">
                      <Image
                        src={f.img}
                        alt={f.name}
                        fill
                        className="object-contain drop-shadow-sm"
                      />
                    </div>
                    <span className="font-bold text-xs text-center text-[#2b2233] line-clamp-1">
                      {f.name}
                    </span>
                    <span className="text-[10px] text-gray-500">
                      +{CATALOG.currency} {f.price}
                    </span>

                    {isSelected && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#2b2233] text-white flex items-center justify-center text-[10px]">
                        ✓
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Extraction Machine Selector */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
            <h3 className="font-display font-bold text-lg text-[#2b2233]">
              2. Choose Extraction Machine
            </h3>

            <div className="space-y-2">
              {CATALOG.machines.map((m) => {
                const isSelected = machineId === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => { setMachineId(m.id); if (blendComplete) handleReset(); }}
                    className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'border-[#2b2233] bg-[#2b2233]/5 ring-2 ring-[#2b2233]'
                        : 'border-gray-100 hover:border-gray-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#2b2233]">{m.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f9f5ed] text-[#8f6805] font-semibold">
                          {m.badge}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{m.subtitle}</p>
                      <p className="text-[11px] text-gray-400 mt-1 line-clamp-1">{m.desc}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-extrabold text-xs text-[#2b2233]">
                        {m.price === 0 ? 'Included' : `+${CATALOG.currency} ${m.price}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Colourway Finishes */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-gray-600 block mb-2">Machine Finish</span>
              <div className="flex gap-2">
                {CATALOG.colourways.map((cw) => (
                  <button
                    key={cw.id}
                    onClick={() => setColourwayId(cw.id)}
                    className={`flex-1 py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      colourwayId === cw.id
                        ? 'border-[#2b2233] ring-1 ring-[#2b2233] bg-gray-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: cw.hex }} />
                    <span className="text-[11px]">{cw.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Program & Bottle Size */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg text-[#2b2233] mb-2">
                3. Program & Volume
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CATALOG.programs.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setProgramId(p.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      programId === p.id
                        ? 'border-[#2b2233] bg-[#2b2233]/5 font-bold'
                        : 'border-gray-100 hover:border-gray-200 text-gray-700'
                    }`}
                  >
                    <div>{p.name}</div>
                    <div className="text-[10px] text-gray-500 font-normal">{p.desc.split(' · ')[1]}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-gray-600 block mb-2">Bottle Size</span>
              <div className="grid grid-cols-3 gap-2">
                {CATALOG.sizes.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSizeId(s.id)}
                    className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                      sizeId === s.id
                        ? 'border-[#ff4e74] bg-[#ff4e74] text-white shadow-sm'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                    }`}
                  >
                    {s.ml} ml
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Wellness Boosters */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
            <h3 className="font-display font-bold text-lg text-[#2b2233]">
              4. Wellness Boosters (Optional)
            </h3>
            <div className="space-y-2">
              {CATALOG.boosters.map((b) => {
                const isSelected = selectedBoosterIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    onClick={() => toggleBooster(b.id)}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-[#ff4e74] bg-[#ff4e74]/5 font-bold text-[#2b2233]'
                        : 'border-gray-100 hover:border-gray-200 text-gray-600'
                    }`}
                  >
                    <div>
                      <span className="font-bold">{b.name}</span>
                      <span className="text-[10px] text-gray-400 block">{b.benefit}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#ff4e74]">
                      +{CATALOG.currency} {b.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Nutrition Radar */}
          <NutritionGauge selectedFruits={selectedFruits} sizeMl={activeSize.ml} />
        </div>

        {/* Right 3D Turntable Studio Stage */}
        <div className="lg:col-span-7 flex flex-col gap-4 h-[600px] lg:h-[calc(100vh-120px)]">
          <div className="flex-1 w-full h-full relative">
            <Studio3D
              selectedFruits={selectedFruits}
              machine={activeMachine}
              colourway={activeColourway}
              program={activeProgram}
              size={activeSize}
              juiceName={juiceName}
              isBlending={isBlending}
              blendComplete={blendComplete}
              onBlendFinished={onBlendFinished}
              onReset={handleReset}
            />
          </div>

          {/* Action Bar (Blend & Order) */}
          <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs text-gray-500 font-medium">Estimated Per Bottle:</span>
              <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#2b2233]">
                {CATALOG.currency} {quote ? quote.unit.toLocaleString() : '—'}
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {!blendComplete ? (
                <button
                  onClick={startBlend}
                  disabled={selectedFruitIds.length < 2 || isBlending}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#2b2233] hover:bg-[#1a1420] disabled:opacity-40 text-white px-8 py-4 rounded-full font-bold text-sm tracking-widest uppercase shadow-xl transition-all hover:scale-105"
                >
                  <Flame className="w-4 h-4 text-[#ff4e74]" />
                  <span>{isBlending ? 'Blending Live…' : 'Start Blending'}</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsCheckoutOpen(true)}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#ff4e74] hover:bg-[#e03a60] text-white px-8 py-4 rounded-full font-bold text-sm tracking-widest uppercase shadow-xl shadow-[#ff4e74]/25 transition-all hover:scale-105 pulse-glow"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Order This Blend</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Checkout Modal */}
      {quote && (
        <CheckoutModal
          quote={quote}
          juiceName={juiceName}
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          onQuantityChange={(q) => setQuote({ ...quote, qty: q, sub: quote.unit * q, total: (quote.unit * q) + quote.delivery })}
        />
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold">Loading Blendu Studio…</div>}>
      <StudioContent />
    </Suspense>
  );
}
