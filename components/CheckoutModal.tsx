'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { X, CheckCircle, Smartphone, CreditCard, DollarSign, Clock, MapPin, ArrowRight, ShoppingBag } from 'lucide-react';
import { QuoteResponse } from '@/lib/pricing';
import { CATALOG } from '@/lib/catalog';

interface CheckoutModalProps {
  quote: QuoteResponse;
  juiceName: string;
  isOpen: boolean;
  onClose: () => void;
  onQuantityChange: (newQty: number) => void;
}

export default function CheckoutModal({
  quote,
  juiceName,
  isOpen,
  onClose,
  onQuantityChange
}: CheckoutModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Nairobi');
  const [slot, setSlot] = useState(CATALOG.slots[0]);
  const [payment, setPayment] = useState(CATALOG.payments[0].id);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; slot: string; total: number } | null>(null);

  if (!isOpen) return null;

  const triggerCelebration = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
            name: juiceName || 'My Signature Mix'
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
      triggerCelebration();

      // Store in localStorage for instant tracking auto-fill
      try {
        localStorage.setItem('blendu_last_order', JSON.stringify({ id: data.id, phone }));
      } catch {}
    } catch {
      setError('Network communication failed. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#fffdfa] rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/80 text-[#2b2233]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-gray-100 text-[#2b2233]/70 hover:text-[#2b2233] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {confirmedOrder ? (
          /* Confirmation State */
          <div className="text-center py-6 space-y-5 animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                Order Confirmed
              </span>
              <h3 className="font-display font-extrabold text-3xl mt-3">
                {confirmedOrder.id}
              </h3>
              <p className="text-sm text-[#2b2233]/75 mt-1">
                Your custom blend &ldquo;{juiceName || 'My Signature Mix'}&rdquo; is queued for pressing.
              </p>
            </div>

            <div className="bg-[#f9f5ed] p-4 rounded-2xl text-left text-xs space-y-2 border border-[#ebdcc7]">
              <div className="flex justify-between font-semibold">
                <span>Delivery Window:</span>
                <span className="text-[#2b2233]">{confirmedOrder.slot}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Total Amount:</span>
                <span className="text-[#ff4e74] font-extrabold">
                  {CATALOG.currency} {confirmedOrder.total.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Destination:</span>
                <span>{address}, {city}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-3">
              <Link
                href={`/track?id=${confirmedOrder.id}&phone=${encodeURIComponent(phone)}`}
                className="flex-1 flex items-center justify-center gap-2 bg-[#ff4e74] hover:bg-[#e03a60] text-white py-3.5 rounded-full font-bold text-sm shadow-lg shadow-[#ff4e74]/25 transition-all"
              >
                <span>Track Live Order</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={onClose}
                className="px-6 py-3.5 rounded-full font-bold text-sm border border-[#2b2233]/20 hover:bg-gray-50 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Order Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#ff4e74]">
                Checkout
              </span>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2b2233]">
                Order Your Blend
              </h2>
            </div>

            {/* Design Mini-Summary */}
            <div className="bg-[#f9f5ed] p-4 rounded-2xl border border-[#ebdcc7] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-base text-[#2b2233]">{juiceName || 'My Signature Mix'}</h4>
                  <p className="text-xs text-[#2b2233]/70">
                    {quote.ml} ml · {quote.fruitDetails.map(f => f.name).join(' + ')}
                  </p>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center gap-2.5 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm text-sm">
                  <button
                    type="button"
                    onClick={() => onQuantityChange(Math.max(1, quote.qty - 1))}
                    className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[#2b2233] hover:bg-gray-100"
                  >
                    −
                  </button>
                  <span className="font-bold w-4 text-center">{quote.qty}</span>
                  <button
                    type="button"
                    onClick={() => onQuantityChange(Math.min(CATALOG.maxQty, quote.qty + 1))}
                    className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[#2b2233] hover:bg-gray-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Price Details */}
              <div className="border-t border-[#e2d4bd] pt-2 text-xs space-y-1">
                <div className="flex justify-between text-gray-600">
                  <span>Unit Price:</span>
                  <span>{CATALOG.currency} {quote.unit}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery:</span>
                  <span>{quote.delivery === 0 ? 'FREE' : `${CATALOG.currency} ${quote.delivery}`}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#2b2233] pt-1 border-t border-[#e2d4bd]/50">
                  <span>Total:</span>
                  <span className="text-[#ff4e74]">{CATALOG.currency} {quote.total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Customer Inputs */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amina Otieno"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border ${fieldErrors.name ? 'border-red-500' : 'border-gray-200'} text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]`}
                  />
                  {fieldErrors.name && <p className="text-red-500 text-[11px] mt-0.5">{fieldErrors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +254 712 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border ${fieldErrors.phone ? 'border-red-500' : 'border-gray-200'} text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]`}
                  />
                  {fieldErrors.phone && <p className="text-red-500 text-[11px] mt-0.5">{fieldErrors.phone}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Address</label>
                <input
                  type="text"
                  required
                  placeholder="Street, Building, Apartment / Office number"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border ${fieldErrors.address ? 'border-red-500' : 'border-gray-200'} text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]`}
                />
                {fieldErrors.address && <p className="text-red-500 text-[11px] mt-0.5">{fieldErrors.address}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Slot</label>
                  <select
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74] bg-white"
                  >
                    {CATALOG.slots.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Payment Method</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATALOG.payments.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPayment(p.id)}
                    className={`p-3 rounded-xl border text-left transition-all text-xs flex flex-col justify-between ${
                      payment === p.id
                        ? 'border-[#ff4e74] bg-[#ff4e74]/5 font-semibold text-[#2b2233]'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{p.name.split(' (')[0]}</span>
                      {p.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-semibold">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-500 mt-1">
                      {p.id === 'mpesa' ? 'Simulated STK push' : p.id === 'cod' ? 'Pay upon arrival' : 'Instant processing'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs">
                {error}
              </div>
            )}

            {/* Submit Action */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#ff4e74] hover:bg-[#e03a60] disabled:opacity-50 text-white rounded-full font-bold text-sm tracking-wide uppercase shadow-lg shadow-[#ff4e74]/25 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Confirming Order…</span>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Place Order · {CATALOG.currency} {quote.total.toLocaleString()}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
