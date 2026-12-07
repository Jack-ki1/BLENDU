import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { db } from '@/lib/storage';

const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';

function verifyAdmin(req: NextRequest): boolean {
  const incoming = req.headers.get('x-admin-key') || '';
  const x = crypto.createHash('sha256').update(incoming).digest();
  const y = crypto.createHash('sha256').update(ADMIN_KEY).digest();
  return crypto.timingSafeEqual(x, y);
}

export async function GET(req: NextRequest) {
  if (!verifyAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid Admin Key' }, { status: 401 });
  }

  const orders = (await db.getOrders()).slice().reverse();
  return NextResponse.json(orders);
}
