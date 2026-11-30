import { NextResponse } from 'next/server';
import { db, userPokedexes, pokedexSlots, pokemonSpecies, pokemonForms } from '@/lib/db';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { dexId: string } }) {
  try {
    const { dexId } = params;
    const dex = db.select().from(userPokedexes).where(eq(userPokedexes.id, dexId)).get();
    if (!dex) {
      return NextResponse.json({ success: false, error: { code: 'DEX_NOT_FOUND', message: 'Dex introuvable.' } }, { status: 404 });
    }

    const slots = db.select({
      id: pokedexSlots.id,
      boxNumber: pokedexSlots.boxNumber,
      slotIndex: pokedexSlots.slotIndex,
      isCaptured: pokedexSlots.isCaptured,
      capturedAt: pokedexSlots.capturedAt,
      speciesId: pokemonSpecies.id,
      nationalNumber: pokemonSpecies.nationalNumber,
      nameFr: pokemonSpecies.nameFr,
      nameEn: pokemonSpecies.nameEn,
      generation: pokemonSpecies.generation,
      types: pokemonSpecies.types,
      spriteNormalPath: pokemonForms.spriteNormalPath,
      spriteShinyPath: pokemonForms.spriteShinyPath,
    })
    .from(pokedexSlots)
    .innerJoin(pokemonSpecies, eq(pokedexSlots.speciesId, pokemonSpecies.id))
    .leftJoin(pokemonForms, eq(pokemonForms.speciesId, pokemonSpecies.id))
    .where(eq(pokedexSlots.userPokedexId, dexId))
    .all();

    return NextResponse.json({ success: true, data: { dex, slots } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
