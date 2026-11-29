import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { userPokedexes, pokedexSlots, pokemonSpecies } from '../../../../../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: Request, { params }: { params: { dexId: string } }) {
  try {
    const { dexId } = params;

    const dex = db.select().from(userPokedexes).where(eq(userPokedexes.id, dexId)).get();
    if (!dex) {
      return NextResponse.json({ success: false, error: { code: 'DEX_NOT_FOUND', message: 'Dex introuvable.' } }, { status: 404 });
    }

    const slots = db.select().from(pokedexSlots).where(eq(pokedexSlots.userPokedexId, dexId)).all();
    const exportData = {
      dex,
      slots,
      exportedAt: new Date().toISOString(),
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="persodex-${dex.name.toLowerCase().replace(/\s+/g, '-')}-backup.json"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
