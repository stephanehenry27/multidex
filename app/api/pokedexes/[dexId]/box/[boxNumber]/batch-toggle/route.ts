import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { pokedexSlots } from '../../../../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request: Request, { params }: { params: { dexId: string; boxNumber: string } }) {
  try {
    const { dexId, boxNumber } = params;
    const boxNum = parseInt(boxNumber, 10);
    const body = await request.json();
    const { action } = body; // 'fill_missing' ou 'reset_box'

    const slotsInBox = db.select().from(pokedexSlots)
      .where(and(eq(pokedexSlots.userPokedexId, dexId), eq(pokedexSlots.boxNumber, boxNum)))
      .all();

    const now = new Date().toISOString();
    const targetState = action === 'fill_missing';

    for (const slot of slotsInBox) {
      db.update(pokedexSlots)
        .set({ isCaptured: targetState, capturedAt: targetState ? now : null })
        .where(eq(pokedexSlots.id, slot.id))
        .run();
    }

    return NextResponse.json({ success: true, data: { boxNumber: boxNum, action, updatedCount: slotsInBox.length } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
