import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { calculateQuote } from '@/lib/pricing';
import { db, OrderRecord } from '@/lib/storage';
import { CATALOG } from '@/lib/catalog';

const norm = (p: string) => String(p || '').replace(/\D/g, '').slice(-9);
const clean = (s: unknown, maxLen: number) => String(s || '').replace(/[<>]/g, '').trim().slice(0, maxLen);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const quote = calculateQuote(body?.design);
    const customer = body?.customer || {};
    const errors: Record<string, string> = {};

    if (!quote) errors.design = 'Invalid juice design configuration.';

    const name = clean(customer.name, 60);
    const phone = String(customer.phone || '').replace(/[^\d+]/g, '');
    const address = clean(customer.address, 160);
    const city = clean(customer.city, 40) || 'Nairobi';
    const slot = String(body.slot || '');
    const payment = String(body.payment || 'cod');

    if (name.length < 2) errors.name = 'Please enter your full name.';
    if (norm(phone).length < 9) errors.phone = 'Please enter a valid phone number.';
    if (address.length < 5) errors.address = 'Please enter a valid street delivery address.';
    if (!CATALOG.slots.includes(slot)) errors.slot = 'Please select an available delivery slot.';
    if (!CATALOG.payments.some(p => p.id === payment)) errors.payment = 'Please select a valid payment method.';

    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ error: 'Please fix the highlighted fields.', errors }, { status: 422 });
    }

    const now = new Date().toISOString();
    const orderId = 'BLD-' + crypto.randomBytes(3).toString('hex').toUpperCase();

    // Payment notes
    let paid = false;
    let paymentNote = 'Collect on delivery (Cash or M-Pesa)';
    let transactionId: string | undefined;

    if (payment === 'mpesa') {
      paid = true;
      transactionId = 'WS_' + crypto.randomBytes(4).toString('hex').toUpperCase();
      paymentNote = `M-Pesa STK prompt simulated (${transactionId})`;
    } else if (payment === 'card_test' || payment === 'applepay') {
      paid = true;
      transactionId = 'CH_' + crypto.randomBytes(4).toString('hex').toUpperCase();
      paymentNote = `Test Mode: Pre-authorized (${transactionId})`;
    }

    const order: OrderRecord = {
      id: orderId,
      status: 'received',
      timeline: [{ status: 'received', at: now }],
      design: {
        ...quote!,
        name: clean(body.design?.name, 30) || 'My Signature Mix',
        totalKcal: quote!.totalKcal
      },
      totals: {
        unit: quote!.unit,
        qty: quote!.qty,
        sub: quote!.sub,
        delivery: quote!.delivery,
        total: quote!.total,
        currency: CATALOG.currency
      },
      name,
      phone,
      address,
      city,
      slot,
      payment: {
        method: payment,
        paid,
        note: paymentNote,
        transactionId
      },
      createdAt: now
    };

    await db.saveOrder(order);

    // Public sanitized representation
    const publicOrder = {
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
    };

    return NextResponse.json(publicOrder, { status: 201 });
  } catch (err) {
    console.error('Order creation error:', err);
    return NextResponse.json({ error: 'Failed to process order' }, { status: 500 });
  }
}
