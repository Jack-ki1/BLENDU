import { NextResponse } from 'next/server';
import { CATALOG } from '@/lib/catalog';

export async function GET() {
  return NextResponse.json(CATALOG, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
}
