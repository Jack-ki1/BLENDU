'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { CATALOG } from '@/lib/catalog';
import { OrderRecord } from '@/lib/storage';
import {
  ShieldAlert,
  KeyRound,
  RefreshCw,
  Search,
  DollarSign,
  Package,
  TrendingUp,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  Sliders,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';

const STATUS_ORDER: OrderRecord['status'][] = [
  'received',
  'pressing',
  'bottled',
  'out_for_delivery',
  'delivered'
];

const STATUS_LABELS: Record<OrderRecord['status'], { label: string; bg: string; text: string }> = {
  received: { label: 'Received', bg: 'bg-blue-50 text-blue-700 border-blue-200', text: 'text-blue-700' },
  pressing: { label: 'Pressing', bg: 'bg-amber-50 text-amber-700 border-amber-200', text: 'text-amber-700' },
  bottled: { label: 'Bottled & Chilled', bg: 'bg-purple-50 text-purple-700 border-purple-200', text: 'text-purple-700' },
  out_for_delivery: { label: 'Out for Delivery', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', text: 'text-indigo-700' },
  delivered: { label: 'Delivered', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'text-emerald-700' }
};

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState<string>('change-me');
  const [keyInput, setKeyInput] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);

  // Initialize key from localStorage
  useEffect(() => {
    const storedKey = localStorage.getItem('blendu_admin_key') || 'change-me';
    setAdminKey(storedKey);
    setKeyInput(storedKey);
  }, []);

  const fetchOrders = async (keyToUse = adminKey) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/orders', {
        headers: {
          'x-admin-key': keyToUse
        }
      });
      if (res.status === 401) {
        setIsAuthenticated(false);
        setError('Invalid Admin Key. Please check the secret key.');
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to fetch orders');
      }
      const data: OrderRecord[] = await res.json();
      setOrders(data);
      setIsAuthenticated(true);
      localStorage.setItem('blendu_admin_key', keyToUse);
    } catch (err: unknown) {
      setError((err as Error).message || 'Connection failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminKey) {
      fetchOrders(adminKey);
    }
  }, [adminKey]);

  // Auto-refresh interval if enabled
  useEffect(() => {
    if (!isAuthenticated || !autoRefresh) return;
    const interval = setInterval(() => {
      fetchOrders(adminKey);
    }, 10000);
    return () => clearInterval(interval);
  }, [isAuthenticated, autoRefresh, adminKey]);

  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminKey(keyInput.trim());
    fetchOrders(keyInput.trim());
  };

  // Advance Order Status
  const advanceStatus = async (orderId: string, currentStatus: OrderRecord['status']) => {
    const curIdx = STATUS_ORDER.indexOf(currentStatus);
    if (curIdx === -1 || curIdx >= STATUS_ORDER.length - 1) return;
    const nextStatus = STATUS_ORDER[curIdx + 1];

    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        const updatedOrder: OrderRecord = await res.json();
        setOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to update order status');
      }
    } catch {
      alert('Network request failed');
    } finally {
      setUpdatingId(null);
    }
  };

  // Analytics Computation
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totals?.total || 0), 0);
    const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const activeOrders = orders.filter(o => o.status !== 'delivered').length;
    const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

    // Top fruits calculation
    const fruitCounts: Record<string, number> = {};
    orders.forEach(o => {
      o.design?.fruits?.forEach(f => {
        fruitCounts[f] = (fruitCounts[f] || 0) + (o.totals?.qty || 1);
      });
    });
    const topFruits = Object.entries(fruitCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => {
        const fruit = CATALOG.fruits.find(f => f.id === id);
        return { name: fruit?.name || id, count };
      });

    // Machine counts
    const machineCounts: Record<string, number> = {};
    orders.forEach(o => {
      const m = o.design?.machine || 'vortex';
      machineCounts[m] = (machineCounts[m] || 0) + (o.totals?.qty || 1);
    });

    return { totalOrders, totalRevenue, aov, activeOrders, deliveredOrders, topFruits, machineCounts };
  }, [orders]);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (statusFilter === 'active' && o.status === 'delivered') return false;
      if (statusFilter === 'completed' && o.status !== 'delivered') return false;
      if (statusFilter !== 'all' && statusFilter !== 'active' && statusFilter !== 'completed' && o.status !== statusFilter) return false;

      if (search.trim()) {
        const query = search.toLowerCase().trim();
        const matchesId = o.id.toLowerCase().includes(query);
        const matchesName = o.name?.toLowerCase().includes(query);
        const matchesPhone = o.phone?.includes(query);
        const matchesJuice = o.design?.name?.toLowerCase().includes(query);
        return matchesId || matchesName || matchesPhone || matchesJuice;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1 space-y-8">
        {/* Admin Header & Key Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
                Operations Control
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>
            <h1 className="font-display font-extrabold text-3xl text-[#2b2233] mt-1">
              Laboratory & Orders Dispatch
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Real-time kitchen queues, Cold-Chain dispatch, and store-wide analytics.
            </p>
          </div>

          <form onSubmit={handleKeySubmit} className="flex items-center gap-2 self-start md:self-auto">
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                value={keyInput}
                onChange={e => setKeyInput(e.target.value)}
                placeholder="Admin Secret Key"
                className="pl-9 pr-3 py-2 bg-[#fdfbf7] border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#2b2233] hover:bg-[#1a1420] text-white rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              Auth
            </button>
            <button
              type="button"
              onClick={() => fetchOrders()}
              disabled={loading}
              className="p-2 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 text-gray-700 transition-colors"
              title="Refresh Orders Feed"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#ff4e74]' : ''}`} />
            </button>
          </form>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isAuthenticated && (
          <>
            {/* KPI Analytics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Total Revenue
                </span>
                <p className="font-display font-extrabold text-2xl text-[#2b2233]">
                  {CATALOG.currency} {stats.totalRevenue.toLocaleString()}
                </p>
                <span className="text-[10px] text-gray-400">All orders to date</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-blue-600" /> Total Orders
                </span>
                <p className="font-display font-extrabold text-2xl text-[#2b2233]">
                  {stats.totalOrders}
                </p>
                <span className="text-[10px] text-gray-400">Lifetime volume</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-600" /> Avg Order Value
                </span>
                <p className="font-display font-extrabold text-2xl text-[#2b2233]">
                  {CATALOG.currency} {stats.aov}
                </p>
                <span className="text-[10px] text-gray-400">Per basket</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-amber-600" /> Active Pipeline
                </span>
                <p className="font-display font-extrabold text-2xl text-amber-600">
                  {stats.activeOrders}
                </p>
                <span className="text-[10px] text-gray-400">Pressing & en route</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-1 col-span-2 lg:col-span-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Delivered
                </span>
                <p className="font-display font-extrabold text-2xl text-emerald-600">
                  {stats.deliveredOrders}
                </p>
                <span className="text-[10px] text-gray-400">Fulfillment complete</span>
              </div>
            </div>

            {/* Top Fruits & Equipment Insights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
                <h3 className="font-display font-bold text-base text-[#2b2233]">
                  Most Demanded Fresh Fruits
                </h3>
                <div className="space-y-2">
                  {stats.topFruits.length === 0 ? (
                    <p className="text-xs text-gray-400">No fruit data available yet.</p>
                  ) : (
                    stats.topFruits.map((item, idx) => (
                      <div key={item.name} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-700 flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full bg-gray-100 text-[10px] flex items-center justify-center font-bold text-gray-500">
                            {idx + 1}
                          </span>
                          {item.name}
                        </span>
                        <span className="font-bold text-[#2b2233] bg-[#f9f5ed] px-2.5 py-0.5 rounded-full border border-[#ecdcc7]">
                          {item.count} servings
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
                <h3 className="font-display font-bold text-base text-[#2b2233]">
                  Machine Extraction Breakdown
                </h3>
                <div className="space-y-2">
                  {Object.entries(stats.machineCounts).map(([mId, count]) => {
                    const machine = CATALOG.machines.find(m => m.id === mId);
                    return (
                      <div key={mId} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-700">
                          {machine?.name || mId}
                        </span>
                        <span className="font-bold text-[#ff4e74] bg-[#ff4e74]/10 px-2.5 py-0.5 rounded-full">
                          {count} bottles
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Orders Feed & Control Table */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden space-y-4 p-6">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                {/* Status Tabs */}
                <div className="flex items-center gap-1.5 bg-[#f9f5ed] p-1.5 rounded-2xl border border-[#ecdcc7] text-xs font-semibold overflow-x-auto">
                  {['all', 'active', 'completed', 'received', 'pressing', 'bottled', 'out_for_delivery'].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setStatusFilter(tab)}
                      className={`px-3 py-1.5 rounded-xl capitalize transition-all whitespace-nowrap ${
                        statusFilter === tab
                          ? 'bg-white text-[#2b2233] shadow-sm font-bold'
                          : 'text-gray-500 hover:text-[#2b2233]'
                      }`}
                    >
                      {tab.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search ID, phone, customer…"
                    className="w-full pl-9 pr-3 py-2 bg-[#fdfbf7] border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#ff4e74]"
                  />
                </div>
              </div>

              {/* Orders Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f9f5ed]/50 text-gray-500 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer & City</th>
                      <th className="py-3 px-4">Recipe / Machine</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Advance Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-400 font-medium">
                          No matching orders found.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map(order => {
                        const statusMeta = STATUS_LABELS[order.status] || STATUS_LABELS.received;
                        const curIdx = STATUS_ORDER.indexOf(order.status);
                        const canAdvance = curIdx < STATUS_ORDER.length - 1;
                        const nextStatus = canAdvance ? STATUS_ORDER[curIdx + 1] : null;
                        const isExpanded = expandedId === order.id;

                        return (
                          <React.Fragment key={order.id}>
                            <tr className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold text-[#2b2233]">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                                    className="p-1 hover:bg-gray-200 rounded"
                                  >
                                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                  </button>
                                  <span>{order.id}</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-sans block pl-6">
                                  {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className="font-bold text-[#2b2233] block">{order.name}</span>
                                <span className="text-[10px] text-gray-500 block">{order.phone} · {order.city}</span>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-[#2b2233] block">{order.design?.name || 'Custom Mix'}</span>
                                <span className="text-[10px] text-gray-500 block">
                                  {order.totals?.qty || 1}x {order.design?.ml || 500}ml · {order.design?.machine}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 font-bold text-[#2b2233]">
                                <div>{CATALOG.currency} {order.totals?.total?.toLocaleString()}</div>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${order.payment?.paid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                  {order.payment?.paid ? 'Paid' : 'Unpaid (COD)'}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${statusMeta.bg}`}>
                                  {statusMeta.label}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                {canAdvance ? (
                                  <button
                                    onClick={() => advanceStatus(order.id, order.status)}
                                    disabled={updatingId === order.id}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2b2233] hover:bg-[#ff4e74] text-white text-[11px] font-bold shadow-sm transition-all"
                                  >
                                    <span>
                                      {updatingId === order.id
                                        ? 'Updating…'
                                        : `→ ${STATUS_LABELS[nextStatus!].label}`}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="text-emerald-600 text-[11px] font-bold flex items-center justify-end gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Fulfilled
                                  </span>
                                )}
                              </td>
                            </tr>

                            {/* Expanded Details Drawer */}
                            {isExpanded && (
                              <tr className="bg-[#fffdf7]">
                                <td colSpan={6} className="py-4 px-6 border-b border-gray-100">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                    <div>
                                      <span className="font-bold text-gray-500 block mb-1 uppercase tracking-wider text-[10px]">Delivery Info</span>
                                      <p className="text-gray-700">{order.address}</p>
                                      <p className="text-gray-700">{order.city}</p>
                                      <p className="text-gray-500 mt-1">Slot: <span className="font-bold text-[#2b2233]">{order.slot}</span></p>
                                      <p className="text-gray-500">Method: <span className="font-semibold text-[#2b2233]">{order.payment?.note}</span></p>
                                    </div>

                                    <div>
                                      <span className="font-bold text-gray-500 block mb-1 uppercase tracking-wider text-[10px]">Recipe Ingredients</span>
                                      <div className="flex flex-wrap gap-1 mb-2">
                                        {order.design?.fruits?.map(fId => {
                                          const f = CATALOG.fruits.find(fruit => fruit.id === fId);
                                          return (
                                            <span key={fId} className="px-2 py-0.5 rounded-md bg-white border border-gray-200 text-[#2b2233] font-medium text-[10px]">
                                              {f?.name || fId}
                                            </span>
                                          );
                                        })}
                                      </div>
                                      {order.design?.boosters && order.design.boosters.length > 0 && (
                                        <div className="text-[10px] text-gray-500">
                                          Boosters: {order.design.boosters.join(', ')}
                                        </div>
                                      )}
                                    </div>

                                    <div>
                                      <span className="font-bold text-gray-500 block mb-1 uppercase tracking-wider text-[10px]">Timeline Log</span>
                                      <div className="space-y-1">
                                        {order.timeline?.map((step, sIdx) => (
                                          <div key={sIdx} className="flex items-center justify-between text-[10px] text-gray-600">
                                            <span className="font-semibold capitalize">{step.status.replace(/_/g, ' ')}</span>
                                            <span>{new Date(step.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
