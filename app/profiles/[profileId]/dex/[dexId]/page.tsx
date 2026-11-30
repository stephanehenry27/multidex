'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Slot {
  id: string;
  boxNumber: number;
  slotIndex: number;
  isCaptured: boolean;
  capturedAt: string | null;
  speciesId: number;
  nationalNumber: string;
  nameFr: string;
  nameEn: string;
  generation: number;
  types: string; // JSON array string
  spriteNormalPath: string | null;
  spriteShinyPath: string | null;
}

interface Dex {
  id: string;
  name: string;
  modelCode: string;
  isShiny: boolean;
  includeRegional: boolean;
}

export default function DexGridPage() {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;
  const dexId = params.dexId as string;

  const [dex, setDex] = useState<Dex | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'captured' | 'missing'>('all');
  const [genFilter, setGenFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<string | 'all'>('all');
  const [hideCompleteBoxes, setHideCompleteBoxes] = useState(false);

  // Confirm modal for batch reset
  const [confirmBox, setConfirmBox] = useState<number | null>(null);

  const fetchDexData = async () => {
    try {
      const res = await fetch(`/api/pokedexes/${dexId}`);
      const json = await res.json();
      if (json.success) {
        setDex(json.data.dex);
        setSlots(json.data.slots);
      } else {
        setError(json.error?.message || 'Erreur lors du chargement du Dex.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur réseau.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dexId) fetchDexData();
  }, [dexId]);

  // Optimistic toggle slot
  const handleToggleSlot = async (slotId: string) => {
    // Optimistic update
    setSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, isCaptured: !s.isCaptured } : s))
    );

    try {
      const res = await fetch(`/api/pokedexes/${dexId}/slots/${slotId}/toggle`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!json.success) {
        // Rollback on error
        fetchDexData();
      }
    } catch {
      fetchDexData();
    }
  };

  // Batch toggle box
  const handleBatchToggle = async (boxNumber: number, action: 'fill_missing' | 'reset') => {
    try {
      const res = await fetch(`/api/pokedexes/${dexId}/box/${boxNumber}/batch-toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (json.success) {
        fetchDexData();
        setConfirmBox(null);
      }
    } catch {
      // ignore
    }
  };

  // Stats
  const totalSlots = slots.length;
  const capturedSlots = slots.filter((s) => s.isCaptured).length;
  const percent = totalSlots > 0 ? Math.round((capturedSlots / totalSlots) * 100) : 0;
  const missingSlots = totalSlots - capturedSlots;

  // Group slots by box
  const boxesMap = useMemo(() => {
    const map = new Map<number, Slot[]>();
    for (const slot of slots) {
      const boxNum = slot.boxNumber;
      if (!map.has(boxNum)) map.set(boxNum, []);
      map.get(boxNum)!.push(slot);
    }
    // Sort slots within each box by slotIndex
    map.forEach((boxSlots) => {
      boxSlots.sort((a, b) => a.slotIndex - b.slotIndex);
    });
    return map;
  }, [slots]);

  // Filter evaluation helper
  const matchesFilter = (slot: Slot) => {
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = slot.nameFr.toLowerCase().includes(q) || slot.nameEn.toLowerCase().includes(q);
      const matchNum = slot.nationalNumber.toLowerCase().includes(q) || String(slot.speciesId).includes(q);
      if (!matchName && !matchNum) return false;
    }
    // Status filter
    if (statusFilter === 'captured' && !slot.isCaptured) return false;
    if (statusFilter === 'missing' && slot.isCaptured) return false;
    // Generation filter
    if (genFilter !== 'all' && slot.generation !== genFilter) return false;
    // Type filter
    if (typeFilter !== 'all') {
      try {
        const typesArr = JSON.parse(slot.types || '[]');
        if (!typesArr.includes(typeFilter)) return false;
      } catch {
        return false;
      }
    }
    return true;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Sticky Header / Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-lg px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push(`/profiles/${profileId}`)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              ← Retour
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-white">{dex?.name}</h1>
                {dex?.isShiny && <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-mono">✨ Shiny</span>}
              </div>
              <p className="text-xs text-slate-400">Progression globale : <span className="text-red-400 font-bold">{capturedSlots} / {totalSlots}</span> ({percent}%) — Manquants : {missingSlots}</p>
            </div>
          </div>

          {/* Quick Actions & Export */}
          <div className="flex items-center gap-3">
            <a
              href={`/api/pokedexes/${dexId}/export/json`}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-xl border border-slate-700 transition-colors"
            >
              📥 Export JSON
            </a>
            <a
              href={`/api/pokedexes/${dexId}/export/csv`}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-xl border border-slate-700 transition-colors"
            >
              📊 Export CSV (Manquants)
            </a>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="max-w-7xl mx-auto mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom ou #0001..."
            className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 w-full sm:w-64"
          />

          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="missing">Manquants uniquement</option>
            <option value="captured">Capturés uniquement</option>
          </select>

          <select
            value={genFilter}
            onChange={(e: any) => setGenFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
          >
            <option value="all">Toutes les Générations</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>Génération {g}</option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
          >
            <option value="all">Tous les types</option>
            {['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'].map((t) => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>

          <label className="flex items-center space-x-2 text-sm text-slate-300 ml-auto cursor-pointer bg-slate-950 border border-slate-700 px-3 py-2 rounded-xl">
            <input
              type="checkbox"
              checked={hideCompleteBoxes}
              onChange={(e) => setHideCompleteBoxes(e.target.checked)}
              className="accent-red-600 rounded bg-slate-900 border-slate-700"
            />
            <span>Masquer boîtes complètes</span>
          </label>
        </div>
      </header>

      {/* Main Content : PC Boxes Grid (6 columns x 5 rows = 30 slots per box) */}
      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-12">
        {error && (
          <div className="bg-red-950 border border-red-800 text-red-200 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {Array.from(boxesMap.entries()).map(([boxNum, boxSlots]) => {
          const boxCapturedCount = boxSlots.filter((s) => s.isCaptured).length;
          const isBoxComplete = boxCapturedCount === boxSlots.length;

          if (hideCompleteBoxes && isBoxComplete) {
            return null;
          }

          return (
            <div key={boxNum} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
              {/* Box Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 pb-4 border-b border-slate-800 gap-3">
                <div className="flex items-center gap-3">
                  <div className="bg-red-600 text-white font-bold text-sm px-3 py-1 rounded-lg shadow-md">
                    Boîte {boxNum}
                  </div>
                  <span className="text-sm text-slate-400 font-medium">
                    Progression : <strong className="text-white">{boxCapturedCount} / {boxSlots.length}</strong>
                  </span>
                  {isBoxComplete && (
                    <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      Complète ✨
                    </span>
                  )}
                </div>

                {/* Box Batch Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleBatchToggle(boxNum, 'fill_missing')}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
                  >
                    ✓ Tout cocher
                  </button>
                  <button
                    onClick={() => setConfirmBox(boxNum)}
                    className="text-xs bg-slate-800 hover:bg-red-950/60 text-red-400 font-medium px-3 py-1.5 rounded-lg border border-slate-700 hover:border-red-800 transition-colors"
                  >
                    🔄 Réinitialiser
                  </button>
                </div>
              </div>

              {/* Box Slots Grid (6 columns) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {boxSlots.map((slot) => {
                  const visible = matchesFilter(slot);
                  if (!visible) return null;

                  const spriteUrl = dex?.isShiny ? slot.spriteShinyPath : slot.spriteNormalPath;

                  return (
                    <div
                      key={slot.id}
                      onClick={() => handleToggleSlot(slot.id)}
                      className={`relative flex flex-col items-center justify-between p-3 rounded-xl border cursor-pointer transition-all select-none group ${
                        slot.isCaptured
                          ? 'bg-emerald-950/30 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                          : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      {/* Top badge : Number */}
                      <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
                        <span>{slot.nationalNumber}</span>
                        {slot.isCaptured && <span className="text-emerald-400 font-bold">✔</span>}
                      </div>

                      {/* Sprite container */}
                      <div className="w-16 h-16 my-1 flex items-center justify-center relative">
                        {spriteUrl ? (
                          <img
                            src={spriteUrl.startsWith('http') ? spriteUrl : `/${spriteUrl}`}
                            alt={slot.nameFr}
                            className={`max-h-full max-w-full object-contain transition-transform group-hover:scale-110 ${
                              !slot.isCaptured ? 'grayscale opacity-50 group-hover:opacity-80 group-hover:grayscale-0' : ''
                            }`}
                            loading="lazy"
                          />
                        ) : (
                          <span className="text-xs text-slate-600">❓</span>
                        )}
                      </div>

                      {/* Name */}
                      <div className="w-full text-center truncate text-xs font-medium text-slate-200 mt-1">
                        {slot.nameFr}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </main>

      {/* Confirmation Modal for Reset Box */}
      {confirmBox !== null && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Réinitialiser la Boîte {confirmBox} ?</h3>
            <p className="text-sm text-slate-400 mb-6">
              Cette action va décocher l&apos;ensemble des Pokémon de cette boîte. Êtes-vous sûr ?
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setConfirmBox(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-xl transition-colors text-sm"
              >
                Annuler
              </button>
              <button
                onClick={() => handleBatchToggle(confirmBox, 'reset')}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 rounded-xl transition-colors shadow-md shadow-red-600/20 text-sm"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
