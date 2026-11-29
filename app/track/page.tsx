'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { CATALOG } from '@/lib/catalog';
import { Search, CheckCircle2, Clock, MapPin, Truck, Package, AlertCircle } from 'lucide-react';

interface OrderTimelineItem {
  status: string;
  at: string;
}

interface PublicOrder {
  id: string;
  status: 'received' | 'pressing' | 'bottled' | 'out_for_delivery' | 'delivered';
  timeline: OrderTimelineItem[];
  design: {
    name: string;
    fruits: string[];
    machine: string;
    ml: number;
    qty: number;
  };
  totals: {
    total: number;
    currency: string;
  };
  slot: string;
  payment: {
    method: string;
    paid: boolean;
    note: string;
  };
  city: string;
  address: string;
  name: string;
  createdAt: string;
}

const FLOW = [
  { id: 'received', title: 'Order Received', desc: 'Recipe sent to laboratory kitchen' },
  { id: 'pressing', title: 'Cold-Pressing & Blending', desc: 'Fresh fruits extracted and blended' },
  { id: 'bottled', title: 'Bottled & Chilled', desc: 'Sealed cold in recyclable glass' },
  { id: 'out_for_delivery', title: 'Out for Delivery', desc: 'Cold-chain rider en route' },
  { id: 'delivered', title: 'Delivered', desc: 'Enjoy your fresh custom elixir' }
];

function TrackContent() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<PublicOrder | null>(null);

  // Initialize from search params or localStorage
  useEffect(() => {
    const qId = searchParams.get('id');
    const qPhone = searchParams.get('phone');
    if (qId && qPhone) {
      setOrderId(qId);
      setPhone(qPhone);
      fetchOrder(qId, qPhone);
    } else {
      try {
        const stored = localStorage.getItem('blendu_last_order');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.id && parsed.phone) {
            setOrderId(parsed.id);
            setPhone(parsed.phone);
            fetchOrder(parsed.id, parsed.phone);
          }
        }
      } catch {}
    }
  }, [searchParams]);

  const fetchOrder = async (idToFetch: string, phoneToFetch: string) => {
    if (!idToFetch.trim() || !phoneToFetch.trim()) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(idToFetch.trim())}?phone=${encodeURIComponent(phoneToFetch.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'No matching order found');
        setOrder(null);
      } else {
        setOrder(data);
      }
    } catch {
      setError('Connection failed. Please verify your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(orderId, phone);
  };

  // Auto-polling every 5 seconds if not yet delivered
  useEffect(() => {
    if (!order || order.status === 'delivered') return;
    const interval = setInterval(() => {
      fetchOrder(orderId, phone);
    }, 5000);
    return () => clearInterval(interval);
  }, [order, orderId, phone]);

  const currentStepIdx = order ? FLOW.findIndex(s => s.id === order.status) : 0;

  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      <Navbar />

      <main className="max-w-4xl mx-auto w-full px-6 py-12 flex-1 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
            Live Cold-Chain Tracking
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#2b2233]">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-gray-600">
            Enter your Blendu Order ID and the phone number provided at checkout to track real-time kitchen and delivery progress.
          </p>
        </div>

        {/* Tracking Search Form */}
        <form onSubmit={handleSearch} className="bg-white p-4 sm:p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              required
              placeholder="Order ID (e.g. BLD-A1B2C3)"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
            />
          </div>

          <div className="flex-1">
            <input
              type="tel"
              required
              placeholder="Checkout Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3.5 bg-[#2b2233] hover:bg-[#1a1420] text-white rounded-2xl font-bold text-sm tracking-wide shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Locating…' : 'Track'}</span>
          </button>
        </form>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Order Result Card */}
        {order && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xl space-y-8 animate-in fade-in duration-300">
            {/* Header Status */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-extrabold text-2xl text-[#2b2233]">
                    Order {order.id}
                  </span>
                  <span className="text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider bg-emerald-50 text-emerald-700">
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Placed for {order.name} on {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs text-gray-400 block font-medium">Estimated Delivery:</span>
                <span className="font-bold text-sm text-[#2b2233]">{order.slot}</span>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gray-200">
              {FLOW.map((step, idx) => {
                const isPassed = idx <= currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                const timeRecord = order.timeline.find(t => t.status === step.id);

                return (
                  <div key={step.id} className="relative flex items-start gap-4">
                    {/* Circle Node */}
                    <div
                      className={`absolute -left-6 sm:-left-8 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs transition-colors ${
                        isCurrent
                          ? 'bg-[#ff4e74] ring-4 ring-[#ff4e74]/20'
                          : isPassed
                          ? 'bg-[#2b2233]'
                          : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      {isPassed ? '✓' : ''}
                    </div>

                    <div className="flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between">
                        <h4 className={`text-sm font-bold ${isCurrent ? 'text-[#ff4e74]' : isPassed ? 'text-[#2b2233]' : 'text-gray-400'}`}>
                          {step.title}
                        </h4>
                        {timeRecord && (
                          <span className="text-[11px] text-gray-400">
                            {new Date(timeRecord.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Juice Blend Details Box */}
            <div className="bg-[#f9f5ed] rounded-2xl p-5 border border-[#ecdcc7] flex flex-col sm:flex-row justify-between gap-4 text-xs">
              <div>
                <span className="font-bold text-sm text-[#2b2233] block mb-1">
                  &ldquo;{order.design.name}&rdquo; × {order.design.qty}
                </span>
                <p className="text-gray-600">
                  {order.design.ml} ml · {order.design.fruits.join(' + ')}
                </p>
                <p className="text-gray-500 mt-2">
                  Delivery to: {order.address}, {order.city}
                </p>
              </div>

              <div className="sm:text-right space-y-1">
                <span className="text-gray-500 block">Total Billed:</span>
                <span className="font-display font-extrabold text-xl text-[#2b2233] block">
                  {order.totals.currency} {order.totals.total.toLocaleString()}
                </span>
                <span className="inline-block px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-gray-600">
                  {order.payment.paid ? 'Pre-Paid' : 'Payment on Delivery'}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold">Loading Tracker…</div>}>
      <TrackContent />
    </Suspense>
  );
}
