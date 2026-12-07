import { NextResponse } from 'next/server';
import { db } from '@/lib/storage';

export async function GET() {
  const orders = await db.getOrders();
  return NextResponse.json({
    ok: true,
    version: '2.0.0-fullscale',
    orders: orders.length,
    timestamp: new Date().toISOString()
  });
}
