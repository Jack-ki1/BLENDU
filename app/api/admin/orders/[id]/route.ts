import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { db } from '@/lib/storage';

const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';
const VALID_STATUSES = ['received', 'pressing', 'bottled', 'out_for_delivery', 'delivered'];

function verifyAdmin(req: NextRequest): boolean {
  const incoming = req.headers.get('x-admin-key') || '';
  const x = crypto.createHash('sha256').update(incoming).digest();
  const y = crypto.createHash('sha256').update(ADMIN_KEY).digest();
  return crypto.timingSafeEqual(x, y);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid Admin Key' }, { status: 401 });
  }

  const { id } = await params;
  const order = await db.findOrder(id);
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const body = await req.json();
  const nextStatus = body?.status;

  if (!VALID_STATUSES.includes(nextStatus)) {
    return NextResponse.json({ error: 'Invalid order status specified' }, { status: 422 });
  }

  if (order.status !== nextStatus) {
    const updatedTimeline = [
      ...order.timeline,
      { status: nextStatus, at: new Date().toISOString() }
    ];
    let updatedPayment = order.payment;
    if (nextStatus === 'delivered' && order.payment.method === 'cod') {
      updatedPayment = { ...order.payment, paid: true };
    }

    const updated = await db.updateOrder(id, {
      status: nextStatus,
      timeline: updatedTimeline,
      payment: updatedPayment
    });

    return NextResponse.json(updated);
  }

  return NextResponse.json(order);
}
