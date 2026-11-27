import fs from 'fs';
import path from 'path';
import { db } from '../src/lib/db';
import { pokemonSpecies, pokemonForms, evolutionChains } from './../drizzle/schema';

const POKEAPI_BASE = 'https://pokeapi.co/api/v2';

async function fetchJSON(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erreur HTTP ${res.status} pour ${url}`);
  return res.json();
}

async function downloadImage(url: string, destPath: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    const buffer = await res.arrayBuffer();
    fs.writeFileSync(destPath, Buffer.from(buffer));
    return true;
  } catch {
    return false;
  }
}

async function seed() {
  console.log('Démarrage du seeding PokéAPI (1025 Pokémon)...');
  const spritesDir = path.resolve(process.cwd(), 'data', 'sprites', 'normal');
  const shinySpritesDir = path.resolve(process.cwd(), 'data', 'sprites', 'shiny');
  fs.mkdirSync(spritesDir, { recursive: true });
  fs.mkdirSync(shinySpritesDir, { recursive: true });

  // Récupération des espèces (1 à 1025)
  for (let i = 1; i <= 1025; i++) {
    try {
      const speciesData = await fetchJSON(`${POKEAPI_BASE}/pokemon-species/${i}`);
      const pokemonData = await fetchJSON(`${POKEAPI_BASE}/pokemon/${i}`);

      const nameFrObj = speciesData.names.find((n: any) => n.language.name === 'fr');
      const nameFr = nameFrObj ? nameFrObj.name : pokemonData.name;
      const nameEn = pokemonData.name;

      const nationalNumber = `#${String(i).padStart(4, '0')}`;
      const generationUrl = speciesData.generation.url;
      const genId = parseInt(generationUrl.split('/').filter(Boolean).pop() || '1');

      const types = pokemonData.types.map((t: any) => t.type.name);

      // Insertion espèce
      db.insert(pokemonSpecies).values({
        id: i,
        nationalNumber,
        nameFr,
        nameEn,
        generation: genId,
        types: JSON.stringify(types),
        isRegional: false,
      }).onConflictDoUpdate({
        target: pokemonSpecies.id,
        set: { nameFr, nameEn, types: JSON.stringify(types) }
      }).run();

      // Sprites
      const spriteNormalUrl = pokemonData.sprites.front_default;
      const spriteShinyUrl = pokemonData.sprites.front_shiny;

      const normalPath = path.join('data', 'sprites', 'normal', `${i}.png`);
      const shinyPath = path.join('data', 'sprites', 'shiny', `${i}.png`);

      if (spriteNormalUrl) await downloadImage(spriteNormalUrl, path.resolve(process.cwd(), normalPath));
      if (spriteShinyUrl) await downloadImage(spriteShinyUrl, path.resolve(process.cwd(), shinyPath));

      db.insert(pokemonForms).values({
        id: `${i}-default`,
        speciesId: i,
        formName: 'Normal',
        spriteNormalPath: normalPath,
        spriteShinyPath: shinyPath,
        isDefault: true,
      }).onConflictDoNothing().run();

      if (i % 50 === 0 || i === 1025) {
        console.log(`[Seed] Progression : ${i} / 1025 Pokémon traités.`);
      }
    } catch (err) {
      console.error(`Erreur lors du traitement du Pokémon #${i}:`, err);
    }
  }

  console.log('Seeding PokéAPI terminé avec succès !');
}

seed().catch((err) => {
  console.error('Erreur fatale lors du seed:', err);
  process.exit(1);
});
