import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from '../../drizzle/schema';
import fs from 'fs';
import path from 'path';

export * from '../../drizzle/schema';

type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;
let _db: DrizzleDb | null = null;

export function getDb(): DrizzleDb {
  if (!_db) {
    try {
      const dataDir = path.resolve(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      const dbPath = process.env.DATABASE_URL || path.join(dataDir, 'persodex.db');
      
      // Ensure parent directory exists for DATABASE_URL if absolute path
      const dbDir = path.dirname(dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      const sqlite = new Database(dbPath);
      sqlite.pragma('foreign_keys = ON');

      // Auto-initialize tables if not exist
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
          regional_form_of INTEGER,
          FOREIGN KEY (evolution_chain_id) REFERENCES evolution_chains(id)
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

        CREATE TABLE IF NOT EXISTS user_pokedexes (
          id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          name TEXT NOT NULL,
          model_code TEXT NOT NULL,
          is_shiny BOOLEAN NOT NULL DEFAULT 0,
          include_regional BOOLEAN NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS pokedex_slots (
          id TEXT PRIMARY KEY,
          user_pokedex_id TEXT NOT NULL,
          box_number INTEGER NOT NULL,
          slot_index INTEGER NOT NULL,
          species_id INTEGER NOT NULL,
          form_id TEXT,
          is_captured BOOLEAN NOT NULL DEFAULT 0,
          captured_at TEXT,
          FOREIGN KEY (user_pokedex_id) REFERENCES user_pokedexes(id) ON DELETE CASCADE,
          FOREIGN KEY (species_id) REFERENCES pokemon_species(id)
        );
      `);

      _db = drizzle(sqlite, { schema });
    } catch (err) {
      console.error('[DB Fatal Error] Impossible d\'initialiser la base de données SQLite:', err);
      throw err;
    }
  }
  return _db;
}

export const db = new Proxy({} as DrizzleDb, {
  get(_target, prop, receiver) {
    try {
      const realDb = getDb();
      const value = Reflect.get(realDb, prop, receiver);
      if (typeof value === 'function') {
        return value.bind(realDb);
      }
      return value;
    } catch (err: any) {
      console.error('[DB Proxy Error]', err);
      throw err;
    }
  },
});
