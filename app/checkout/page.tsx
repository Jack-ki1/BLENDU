'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import confetti from 'canvas-confetti';
import Navbar from '@/components/Navbar';
import { CATALOG, Fruit } from '@/lib/catalog';
import { calculateQuote, QuoteResponse } from '@/lib/pricing';
import {
  ShoppingBag,
  Smartphone,
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  MapPin,
  AlertCircle
} from 'lucide-react';

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetParam = searchParams.get('preset') || 'tropical-glow';

  // Recipe configuration
  const [selectedFruitIds, setSelectedFruitIds] = useState<string[]>(['mango', 'pineapple', 'banana', 'orange']);
  const [machineId, setMachineId] = useState<string>('coldpress');
  const [sizeId, setSizeId] = useState<string>('500');
  const [qty, setQty] = useState<number>(1);
  const [juiceName, setJuiceName] = useState<string>('Tropical Gold Glow');

  // Customer form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Nairobi');
  const [slot, setSlot] = useState(CATALOG.slots[0]);
  const [payment, setPayment] = useState(CATALOG.payments[0].id);

  // States
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; slot: string; total: number } | null>(null);

  // Load preset if given
  useEffect(() => {
    if (presetParam) {
      const match = CATALOG.signatureRecipes.find(r => r.id === presetParam);
      if (match) {
        setSelectedFruitIds(match.fruits);
        setMachineId(match.machine);
        setSizeId(match.size);
        setJuiceName(match.name);
      }
    }
  }, [presetParam]);

  // Compute live quote
  useEffect(() => {
    const q = calculateQuote({
      fruits: selectedFruitIds,
      machine: machineId,
      colourway: 'steel',
      program: 'smooth',
      size: sizeId,
      qty,
      name: juiceName
    });
    setQuote(q);
  }, [selectedFruitIds, machineId, sizeId, qty, juiceName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote) return;
    setLoading(true);
    setError('');
    setFieldErrors({});

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          design: {
            fruits: quote.fruits,
            machine: quote.machine,
            colourway: quote.colourway,
            program: quote.program,
            size: quote.size,
            boosters: quote.boosters,
            qty: quote.qty,
            name: juiceName
          },
          customer: {
            name,
            phone,
            address,
            city
          },
          slot,
          payment
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to place order');
        if (data.errors) setFieldErrors(data.errors);
        return;
      }

      setConfirmedOrder({
        id: data.id,
        slot: data.slot,
        total: data.totals.total
      });

      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });

      try {
        localStorage.setItem('blendu_last_order', JSON.stringify({ id: data.id, phone }));
      } catch {}

      // Automatically route to tracking after short celebration
      setTimeout(() => {
        router.push(`/track?id=${encodeURIComponent(data.id)}&phone=${encodeURIComponent(phone)}`);
      }, 2600);
    } catch {
      setError('Communication with laboratory server failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      <Navbar />

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 flex-1">
        <div className="mb-10 text-center sm:text-left">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
            Secure Checkout
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#2b2233] mt-1">
            Complete Your Cold-Pressed Delivery
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Freshly extracted to order and delivered in cold-insulated crates.
          </p>
        </div>

        {confirmedOrder ? (
          <div className="max-w-xl mx-auto bg-white p-8 sm:p-12 rounded-3xl border border-gray-100 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                Order Confirmed
              </span>
              <h2 className="font-display font-extrabold text-3xl text-[#2b2233] mt-3">
                {confirmedOrder.id}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-2">
                Your bottle &ldquo;{juiceName}&rdquo; is queued in the laboratory. Redirecting to live tracking…
              </p>
            </div>
            <Link
              href={`/track?id=${confirmedOrder.id}&phone=${encodeURIComponent(phone)}`}
              className="inline-flex items-center gap-2 bg-[#ff4e74] text-white px-6 py-3 rounded-full font-bold text-xs shadow-md"
            >
              <span>Track Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Customer details, Slot & Payment */}
            <div className="lg:col-span-7 space-y-6">
              {/* Delivery Details Card */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <h2 className="font-display font-bold text-lg text-[#2b2233] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#ff4e74]" />
                  <span>1. Delivery Destination</span>
                </h2>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-bold text-gray-600 block mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Grace Wanjiku"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border ${fieldErrors.name ? 'border-red-400 bg-red-50' : 'border-gray-200'} focus:outline-none focus:ring-2 focus:ring-[#ff4e74]`}
                    />
                    {fieldErrors.name && <span className="text-[10px] text-red-500 mt-1 block">{fieldErrors.name}</span>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-gray-600 block mb-1">Phone Number (M-Pesa / Delivery)</label>
                      <input
                        type="tel"
                        required
                        placeholder="+254 712 345678"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        className={`w-full px-4 py-2.5 rounded-xl border ${fieldErrors.phone ? 'border-red-400 bg-red-50' : 'border-gray-200'} focus:outline-none focus:ring-2 focus:ring-[#ff4e74]`}
                      />
                      {fieldErrors.phone && <span className="text-[10px] text-red-500 mt-1 block">{fieldErrors.phone}</span>}
                    </div>

                    <div>
                      <label className="font-bold text-gray-600 block mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-gray-600 block mb-1">Street Address, Apartment or Suite</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apt 4B, Kilimani Ridge Court, Lenana Rd"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border ${fieldErrors.address ? 'border-red-400 bg-red-50' : 'border-gray-200'} focus:outline-none focus:ring-2 focus:ring-[#ff4e74]` }
                    />
                    {fieldErrors.address && <span className="text-[10px] text-red-500 mt-1 block">{fieldErrors.address}</span>}
                  </div>
                </div>
              </div>

              {/* Delivery Window Slot */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <h2 className="font-display font-bold text-lg text-[#2b2233] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#ff4e74]" />
                  <span>2. Cold-Chain Delivery Slot</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {CATALOG.slots.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlot(s)}
                      className={`p-3 rounded-2xl border text-left font-medium transition-all ${
                        slot === s
                          ? 'border-[#ff4e74] bg-[#ff4e74]/5 text-[#ff4e74] font-bold ring-2 ring-[#ff4e74]'
                          : 'border-gray-100 bg-[#fdfbf7] text-gray-700 hover:border-gray-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
                <h2 className="font-display font-bold text-lg text-[#2b2233] flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-[#ff4e74]" />
                  <span>3. Payment Method</span>
                </h2>

                <div className="space-y-2 text-xs">
                  {CATALOG.payments.map(p => (
                    <label
                      key={p.id}
                      onClick={() => setPayment(p.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        payment === p.id
                          ? 'border-[#ff4e74] bg-[#ff4e74]/5 ring-2 ring-[#ff4e74]'
                          : 'border-gray-100 bg-[#fdfbf7] hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment"
                          checked={payment === p.id}
                          onChange={() => setPayment(p.id)}
                          className="accent-[#ff4e74]"
                        />
                        <span className="font-bold text-[#2b2233]">{p.name}</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                        {p.badge}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary & Place Order Button */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 sticky top-28">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h3 className="font-display font-extrabold text-xl text-[#2b2233]">
                    Order Summary
                  </h3>
                  <Link
                    href={`/studio?preset=${presetParam}`}
                    className="text-xs font-bold text-[#ff4e74] hover:underline"
                  >
                    Build Juice
                  </Link>
                </div>

                {/* Juice Details */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-display font-bold text-base text-[#2b2233]">
                        {juiceName}
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        {sizeId}ml · {CATALOG.machines.find(m => m.id === machineId)?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQty(Math.max(1, qty - 1))}
                        className="w-7 h-7 rounded-lg bg-gray-100 font-bold hover:bg-gray-200 flex items-center justify-center text-xs"
                      >
                        -
                      </button>
                      <span className="font-bold text-xs">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(Math.min(8, qty + 1))}
                        className="w-7 h-7 rounded-lg bg-gray-100 font-bold hover:bg-gray-200 flex items-center justify-center text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {selectedFruitIds.map(fId => {
                      const f = CATALOG.fruits.find(fr => fr.id === fId);
                      return (
                        <span key={fId} className="px-2 py-0.5 rounded-full bg-[#f9f5ed] border border-[#ebdcc7] text-[10px] font-medium text-[#2b2233]">
                          {f?.name || fId}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Price Breakdown */}
                {quote && (
                  <div className="space-y-2 border-t border-gray-100 pt-4 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Unit Price</span>
                      <span>{CATALOG.currency} {quote.unit.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({qty} bottle{qty > 1 ? 's' : ''})</span>
                      <span>{CATALOG.currency} {quote.sub.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Cold-Chain Delivery</span>
                      <span>{quote.delivery === 0 ? 'FREE' : `${CATALOG.currency} ${quote.delivery}`}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-[#2b2233] border-t border-gray-100 pt-3">
                      <span>Total</span>
                      <span className="text-[#ff4e74]">
                        {CATALOG.currency} {quote.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !quote}
                  className="w-full py-4 bg-[#ff4e74] hover:bg-[#e03a60] disabled:bg-gray-300 text-white font-bold text-sm rounded-full shadow-lg shadow-[#ff4e74]/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.02]"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{loading ? 'Processing Order…' : `Pay & Order (${CATALOG.currency} ${quote?.total || 0})`}</span>
                </button>

                <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>100% Raw Cold-Pressed Guarantee · Temperature-controlled</span>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fffcf6] flex items-center justify-center">Loading Checkout…</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
