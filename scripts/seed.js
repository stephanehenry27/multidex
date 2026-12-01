const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const POKEAPI_BASE = 'https://pokeapi.co/api/v2';

console.log('[DEBUG] Initialisation du dossier data...');
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_URL || path.join(dataDir, 'persodex.db');
console.log(`[DEBUG] Ouverture de la base SQLite à : ${dbPath}`);
const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

console.log('[DEBUG] Création des tables si inexistantes...');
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
  console.log(`[DEBUG] Fetching URL: ${url}`);
  const res = await fetch(url);
  console.log(`[DEBUG] Response status ${res.status} for ${url}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Erreur HTTP ${res.status} pour ${url} - Body: ${text.slice(0, 100)}`);
  }
  const json = await res.json();
  return json;
}

async function seed() {
  console.log('Démarrage du seeding PokéAPI avec logs ultra-détaillés (1025 Pokémon)...');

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
        console.log(`[DEBUG DB] Insertion species ID ${item.species.id} (${item.species.nameFr})`);
        insertSpecies.run(item.species);
        insertForm.run(item.form);
      } catch (err) {
        console.error(`[DB Error in transaction] Species ID ${item.species?.id}:`, err.message, err.stack);
      }
    }
  });

  const batchSize = 10; // Réduit à 10 pour limiter la charge mémoire et isoler les erreurs
  let batch = [];

  for (let i = 1; i <= 1025; i++) {
    try {
      console.log(`\n[DEBUG] --- Traitement Pokémon #${i} ---`);
      const mem = process.memoryUsage();
      console.log(`[DEBUG Memory] RSS: ${Math.round(mem.rss / 1024 / 1024)}MB, HeapUsed: ${Math.round(mem.heapUsed / 1024 / 1024)}MB`);

      const speciesData = await fetchJSON(`${POKEAPI_BASE}/pokemon-species/${i}`).catch((err) => {
        console.warn(`[DEBUG] Échec fetch species #${i}:`, err.message);
        return null;
      });

      const pokemonData = await fetchJSON(`${POKEAPI_BASE}/pokemon/${i}`).catch((err) => {
        console.warn(`[DEBUG] Échec fetch pokemon #${i}:`, err.message);
        return null;
      });

      if (!pokemonData) {
        console.warn(`[DEBUG] Pokémon #${i} ignoré (données indisponibles).`);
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
        console.log(`[DEBUG] Exécution de la transaction pour un batch de ${batch.length} éléments...`);
        insertMany(batch);
        batch = [];
        console.log(`[Seed] Progression : ${i} / 1025 Pokémon traités.`);
      }
    } catch (err) {
      console.error(`[FATAL LOOP ERROR] Pokémon #${i}:`, err.message, err.stack);
    }
  }

  console.log('Seeding PokéAPI terminé avec succès !');
}

seed().catch((err) => {
  console.error('[FATAL SEED ERROR]:', err);
  process.exit(1);
});
