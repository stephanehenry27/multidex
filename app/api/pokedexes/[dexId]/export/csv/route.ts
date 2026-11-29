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

    const missingSlots = db.select({
      number: pokemonSpecies.nationalNumber,
      nameFr: pokemonSpecies.nameFr,
      nameEn: pokemonSpecies.nameEn,
      generation: pokemonSpecies.generation,
      types: pokemonSpecies.types,
    })
    .from(pokedexSlots)
    .innerJoin(pokemonSpecies, eq(pokedexSlots.speciesId, pokemonSpecies.id))
    .where(and(eq(pokedexSlots.userPokedexId, dexId), eq(pokedexSlots.isCaptured, false)))
    .all();

    let csvContent = 'Numéro,Nom FR,Nom EN,Génération,Types\n';
    for (const slot of missingSlots) {
      const typesStr = JSON.parse(slot.types || '[]').join(', ');
      csvContent += `"${slot.number}","${slot.nameFr}","${slot.nameEn}",${slot.generation},"${typesStr}"\n`;
    }

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="persodex-${dex.name.toLowerCase().replace(/\s+/g, '-')}-manquants.csv"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
