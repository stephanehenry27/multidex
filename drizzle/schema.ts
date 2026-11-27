import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  pinCodeHash: text('pin_code_hash'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const evolutionChains = sqliteTable('evolution_chains', {
  id: text('id').primaryKey(),
  chainDataJson: text('chain_data_json').notNull(),
});

export const pokemonSpecies = sqliteTable('pokemon_species', {
  id: integer('id').primaryKey(), // Numéro National (1 à 1025)
  nationalNumber: text('national_number').notNull(),
  nameFr: text('name_fr').notNull(),
  nameEn: text('name_en').notNull(),
  generation: integer('generation').notNull(),
  types: text('types').notNull(), // JSON array
  evolutionChainId: text('evolution_chain_id').references(() => evolutionChains.id),
  isRegional: integer('is_regional', { mode: 'boolean' }).notNull().default(false),
  regionalFormOf: integer('regional_form_of'),
}, (table) => ({
  nameIdx: uniqueIndex('idx_species_name').on(table.nameFr),
  numberIdx: uniqueIndex('idx_species_number').on(table.nationalNumber),
}));

export const pokemonForms = sqliteTable('pokemon_forms', {
  id: text('id').primaryKey(),
  speciesId: integer('species_id').notNull().references(() => pokemonSpecies.id),
  formName: text('form_name').notNull(),
  spriteNormalPath: text('sprite_normal_path').notNull(),
  spriteShinyPath: text('sprite_shiny_path').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
});

export const userPokedexes = sqliteTable('user_pokedexes', {
  id: text('id').primaryKey(),
  profileId: text('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  modelCode: text('model_code').notNull(),
  isShiny: integer('is_shiny', { mode: 'boolean' }).notNull().default(false),
  includeRegional: integer('include_regional', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const pokedexSlots = sqliteTable('pokedex_slots', {
  id: text('id').primaryKey(),
  userPokedexId: text('user_pokedex_id').notNull().references(() => userPokedexes.id, { onDelete: 'cascade' }),
  boxNumber: integer('box_number').notNull(),
  slotIndex: integer('slot_index').notNull(),
  speciesId: integer('species_id').notNull().references(() => pokemonSpecies.id),
  formId: text('form_id').references(() => pokemonForms.id),
  isCaptured: integer('is_captured', { mode: 'boolean' }).notNull().default(false),
  capturedAt: text('captured_at'),
}, (table) => ({
  pokedexSlotIdx: uniqueIndex('idx_slots_pokedex_box_slot').on(table.userPokedexId, table.boxNumber, table.slotIndex),
}));
