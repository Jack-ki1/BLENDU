import { NextRequest, NextResponse } from 'next/server';
import { calculateQuote } from '@/lib/pricing';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const quote = calculateQuote(body);
    if (!quote) {
      return NextResponse.json(
        { error: 'Invalid blend configuration. Please select 2–5 fruits, a valid machine, program, and size.' },
        { status: 422 }
      );
    }
    return NextResponse.json(quote);
  } catch {
    return NextResponse.json({ error: 'Malformed request payload' }, { status: 400 });
  }
}
