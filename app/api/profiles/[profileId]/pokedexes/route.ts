import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { profiles, userPokedexes, pokedexSlots, pokemonSpecies } from '../../../../../drizzle/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function GET(request: Request, { params }: { params: { profileId: string } }) {
  try {
    const { profileId } = params;
    const dexes = db.select().from(userPokedexes).where(eq(userPokedexes.profileId, profileId)).all();
    return NextResponse.json({ success: true, data: dexes });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: { profileId: string } }) {
  try {
    const { profileId } = params;
    const body = await request.json();
    const { name, modelCode, isShiny, includeRegional } = body;

    const dexName = name || 'Living Dex National';
    const dexId = crypto.randomUUID();
    const now = new Date().toISOString();

    db.insert(userPokedexes).values({
      id: dexId,
      profileId,
      name: dexName,
      modelCode: modelCode || 'national',
      isShiny: !!isShiny,
      includeRegional: !!includeRegional,
      createdAt: now,
      updatedAt: now,
    }).run();

    // Génération des slots (boîtes de 30) pour le Dex national (1 à 1025)
    const speciesList = db.select().from(pokemonSpecies).all();
    let boxNumber = 1;
    let slotIndex = 0;

    for (const species of speciesList) {
      const slotId = crypto.randomUUID();
      db.insert(pokedexSlots).values({
        id: slotId,
        userPokedexId: dexId,
        boxNumber,
        slotIndex,
        speciesId: species.id,
        isCaptured: false,
      }).run();

      slotIndex++;
      if (slotIndex >= 30) {
        slotIndex = 0;
        boxNumber++;
      }
    }

    return NextResponse.json({ success: true, data: { id: dexId, name: dexName } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
