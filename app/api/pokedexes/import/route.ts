import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { pokedexSlots } from '../../../../drizzle/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { dexId, slots } = body;

    if (!dexId || !slots || !Array.isArray(slots)) {
      return NextResponse.json({ success: false, error: { code: 'INVALID_INPUT', message: 'Données d\'import invalides.' } }, { status: 400 });
    }

    // Fusion avec priorité à l'import (QO-03)
    for (const item of slots) {
      if (item.id && typeof item.isCaptured !== 'undefined') {
        db.update(pokedexSlots)
          .set({ isCaptured: !!item.isCaptured, capturedAt: item.capturedAt || (item.isCaptured ? new Date().toISOString() : null) })
          .where(eq(pokedexSlots.id, item.id))
          .run();
      }
    }

    return NextResponse.json({ success: true, data: { importedSlots: slots.length } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
