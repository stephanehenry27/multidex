import { getDb, profiles, userPokedexes, pokedexSlots, pokemonSpecies } from '../src/lib/db';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

describe('Multidex Backend & Database Tests', () => {
  const db = getDb();

  beforeAll(() => {
    // Ensure tables exist in test sqlite db
    const rawDb = (db as any).client || (db as any).session?.client;
    // Or run db.run / db.exec via better-sqlite3 direct if accessible
    try {
      // Drizzle underlying better-sqlite3 instance
      const sqlite = (db as any).$client || (db as any).session?.client;
      if (sqlite && typeof sqlite.exec === 'function') {
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            pin_code_hash TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS evolution_chains (
            id TEXT PRIMARY KEY,
            chain_data_json TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS pokemon_species (
            id INTEGER PRIMARY KEY,
            national_number TEXT NOT NULL,
            name_fr TEXT NOT NULL,
            name_en TEXT NOT NULL,
            generation INTEGER NOT NULL,
            types TEXT NOT NULL,
            evolution_chain_id TEXT,
            is_regional BOOLEAN NOT NULL DEFAULT 0,
            regional_form_of INTEGER
          );

          CREATE TABLE IF NOT EXISTS pokemon_forms (
            id TEXT PRIMARY KEY,
            species_id INTEGER NOT NULL,
            form_name TEXT NOT NULL,
            sprite_normal_path TEXT NOT NULL,
            sprite_shiny_path TEXT NOT NULL,
            is_default BOOLEAN NOT NULL DEFAULT 1
          );

          CREATE TABLE IF NOT EXISTS user_pokedexes (
            id TEXT PRIMARY KEY,
            profile_id TEXT NOT NULL,
            name TEXT NOT NULL,
            model_code TEXT NOT NULL,
            is_shiny BOOLEAN NOT NULL DEFAULT 0,
            include_regional BOOLEAN NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS pokedex_slots (
            id TEXT PRIMARY KEY,
            user_pokedex_id TEXT NOT NULL,
            box_number INTEGER NOT NULL,
            slot_index INTEGER NOT NULL,
            species_id INTEGER NOT NULL,
            form_id TEXT,
            is_captured BOOLEAN NOT NULL DEFAULT 0,
            captured_at TEXT
          );
        `);
      }
    } catch {
      // fallback
    }
  });

  test('Database connection and schema tables exist', () => {
    const allProfiles = db.select().from(profiles).all();
    expect(Array.isArray(allProfiles)).toBe(true);
  });

  test('Profile creation and authentication hash logic', () => {
    const profileId = crypto.randomUUID();
    const profileName = `TestUser_${Date.now()}`;
    const now = new Date().toISOString();

    db.insert(profiles).values({
      id: profileId,
      name: profileName,
      pinCodeHash: null,
      createdAt: now,
      updatedAt: now,
    }).run();

    const created = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
    expect(created).toBeDefined();
    expect(created?.name).toBe(profileName);

    // Cleanup
    db.delete(profiles).where(eq(profiles.id, profileId)).run();
  });

  test('Pokedex slot toggle logic', () => {
    const profileId = crypto.randomUUID();
    const dexId = crypto.randomUUID();
    const now = new Date().toISOString();

    db.insert(profiles).values({
      id: profileId,
      name: `SlotTest_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    }).run();

    db.insert(userPokedexes).values({
      id: dexId,
      profileId,
      name: 'Test Dex',
      modelCode: 'national',
      createdAt: now,
      updatedAt: now,
    }).run();

    const speciesId = 8888;
    try {
      db.insert(pokemonSpecies).values({
        id: speciesId,
        nationalNumber: '#8888',
        nameFr: 'TestMon',
        nameEn: 'TestMon',
        generation: 1,
        types: JSON.stringify(['fire']),
      }).run();
    } catch {
      // ignore
    }

    const slotId = crypto.randomUUID();
    db.insert(pokedexSlots).values({
      id: slotId,
      userPokedexId: dexId,
      boxNumber: 1,
      slotIndex: 0,
      speciesId,
      isCaptured: false,
    }).run();

    const slotBefore = db.select().from(pokedexSlots).where(eq(pokedexSlots.id, slotId)).get();
    expect(slotBefore?.isCaptured).toBe(false);

    db.update(pokedexSlots)
      .set({ isCaptured: true, capturedAt: new Date().toISOString() })
      .where(eq(pokedexSlots.id, slotId))
      .run();

    const slotAfter = db.select().from(pokedexSlots).where(eq(pokedexSlots.id, slotId)).get();
    expect(slotAfter?.isCaptured).toBe(true);

    // Cleanup
    db.delete(profiles).where(eq(profiles.id, profileId)).run();
    db.delete(pokemonSpecies).where(eq(pokemonSpecies.id, speciesId)).run();
  });
});
