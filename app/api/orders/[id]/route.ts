import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';

const norm = (p: string) => String(p || '').replace(/\D/g, '').slice(-9);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const phone = searchParams.get('phone') || '';

  const order = await db.findOrder(id);

  if (!order || norm(order.phone) !== norm(phone)) {
    return NextResponse.json(
      { error: 'No order found matching that Order ID and phone number combination.' },
      { status: 404 }
    );
  }

  // Public sanitized view
  return NextResponse.json({
    id: order.id,
    status: order.status,
    timeline: order.timeline,
    design: order.design,
    totals: order.totals,
    slot: order.slot,
    payment: order.payment,
    city: order.city,
    address: order.address,
    name: order.name.split(' ')[0],
    createdAt: order.createdAt
  });
}
