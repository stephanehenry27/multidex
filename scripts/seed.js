const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const POKEAPI_BASE = 'https://pokeapi.co/api/v2';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_URL || path.join(dataDir, 'persodex.db');
const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS pokemon_species (
    id INTEGER PRIMARY KEY,
    national_number TEXT NOT NULL,
    name_fr TEXT NOT NULL,
    name_en TEXT NOT NULL,
    generation INTEGER NOT NULL,
    types TEXT NOT NULL,
    is_regional BOOLEAN NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS pokemon_forms (
    id TEXT PRIMARY KEY,
    species_id INTEGER NOT NULL,
    form_name TEXT NOT NULL,
    sprite_normal_path TEXT NOT NULL,
    sprite_shiny_path TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT 1,
    FOREIGN KEY (species_id) REFERENCES pokemon_species(id)
  );
`);

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erreur HTTP ${res.status} pour ${url}`);
  return res.json();
}

async function seed() {
  console.log('Démarrage du seeding PokéAPI ultra-robuste (1025 Pokémon)...');

  const insertSpecies = db.prepare(`
    INSERT INTO pokemon_species (id, national_number, name_fr, name_en, generation, types, is_regional)
    VALUES (@id, @nationalNumber, @nameFr, @nameEn, @generation, @types, @isRegional)
    ON CONFLICT(id) DO UPDATE SET
      name_fr = excluded.name_fr,
      name_en = excluded.name_en,
      types = excluded.types;
  `);

  const insertForm = db.prepare(`
    INSERT OR IGNORE INTO pokemon_forms (id, species_id, form_name, sprite_normal_path, sprite_shiny_path, is_default)
    VALUES (@id, @speciesId, @formName, @spriteNormalPath, @spriteShinyPath, @isDefault);
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      try {
        insertSpecies.run(item.species);
        insertForm.run(item.form);
      } catch (err) {
        console.error(`[DB Error in transaction] Species ID ${item.species?.id}:`, err.message);
      }
    }
  });

  const batchSize = 50;
  let batch = [];

  for (let i = 1; i <= 1025; i++) {
    try {
      const speciesData = await fetchJSON(`${POKEAPI_BASE}/pokemon-species/${i}`).catch(() => null);
      const pokemonData = await fetchJSON(`${POKEAPI_BASE}/pokemon/${i}`).catch(() => null);

      if (!pokemonData) {
        console.warn(`[Seed] Avertissement : Données introuvables pour le Pokémon #${i}`);
        continue;
      }

      const nameFrObj = speciesData && speciesData.names ? speciesData.names.find(n => n.language.name === 'fr') : null;
      const nameFr = (nameFrObj ? nameFrObj.name : null) || pokemonData.name || `Pokemon ${i}`;
      const nameEn = pokemonData.name || `Pokemon ${i}`;

      const nationalNumber = `#${String(i).padStart(4, '0')}`;
      const generationUrl = speciesData && speciesData.generation && speciesData.generation.url ? speciesData.generation.url : '';
      const genId = generationUrl ? parseInt(generationUrl.split('/').filter(Boolean).pop() || '1') : 1;

      const types = pokemonData.types ? pokemonData.types.map(t => t.type.name) : ['normal'];

      const spriteNormalPath = (pokemonData.sprites && pokemonData.sprites.front_default) || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${i}.png`;
      const spriteShinyPath = (pokemonData.sprites && pokemonData.sprites.front_shiny) || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${i}.png`;

      batch.push({
        species: {
          id: Number(i),
          nationalNumber: String(nationalNumber),
          nameFr: String(nameFr),
          nameEn: String(nameEn),
          generation: Number(genId),
          types: JSON.stringify(types),
          isRegional: 0,
        },
        form: {
          id: `${i}-default`,
          speciesId: Number(i),
          formName: 'Normal',
          spriteNormalPath: String(spriteNormalPath),
          spriteShinyPath: String(spriteShinyPath),
          isDefault: 1,
        }
      });

      if (batch.length >= batchSize || i === 1025) {
        insertMany(batch);
        batch = [];
        console.log(`[Seed] Progression : ${i} / 1025 Pokémon traités.`);
      }
    } catch (err) {
      console.error(`Erreur lors du traitement du Pokémon #${i}:`, err.message);
    }
  }

  console.log('Seeding PokéAPI terminé avec succès sans segmentation fault !');
}

seed().catch((err) => {
  console.error('Erreur fatale lors du seed:', err);
  process.exit(1);
});
