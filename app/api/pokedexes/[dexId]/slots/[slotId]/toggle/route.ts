import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { pokedexSlots, pokemonSpecies, pokemonForms } from '../../../../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request: Request, { params }: { params: { dexId: string; slotId: string } }) {
  try {
    const { slotId } = params;

    const slot = db.select().from(pokedexSlots).where(eq(pokedexSlots.id, slotId)).get();
    if (!slot) {
      return NextResponse.json({ success: false, error: { code: 'SLOT_NOT_FOUND', message: 'Slot introuvable.' } }, { status: 404 });
    }

    const newCapturedState = !slot.isCaptured;
    const now = newCapturedState ? new Date().toISOString() : null;

    db.update(pokedexSlots)
      .set({ isCaptured: newCapturedState, capturedAt: now })
      .where(eq(pokedexSlots.id, slotId))
      .run();

    return NextResponse.json({ success: true, data: { id: slotId, isCaptured: newCapturedState } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
