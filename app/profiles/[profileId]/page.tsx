'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Dex {
  id: string;
  name: string;
  modelCode: string;
  isShiny: boolean;
  includeRegional: boolean;
  createdAt: string;
}

export default function ProfileDashboardPage() {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;

  const [dexes, setDexes] = useState<Dex[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal create dex state
  const [showModal, setShowModal] = useState(false);
  const [dexName, setDexName] = useState('Living Dex National');
  const [modelCode, setModelCode] = useState('national');
  const [isShiny, setIsShiny] = useState(false);
  const [includeRegional, setIncludeRegional] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchDexes = async () => {
    try {
      const res = await fetch(`/api/profiles/${profileId}/pokedexes`);
      const json = await res.json();
      if (json.success) {
        setDexes(json.data);
      } else {
        setError(json.error?.message || 'Erreur lors du chargement des collections.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur réseau.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profileId) fetchDexes();
  }, [profileId]);

  const handleCreateDex = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');

    try {
      const res = await fetch(`/api/profiles/${profileId}/pokedexes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: dexName, modelCode, isShiny, includeRegional }),
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        setDexName('Living Dex National');
        fetchDexes();
        router.push(`/profiles/${profileId}/dex/${json.data.id}`);
      } else {
        setError(json.error?.message || 'Erreur lors de la création du Dex.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur réseau.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 pb-6 border-b border-slate-800 gap-4">
          <div>
            <button
              onClick={() => router.push('/')}
              className="text-sm text-slate-400 hover:text-white mb-2 flex items-center gap-1 transition-colors"
            >
              ← Changer de profil
            </button>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Tableau de bord des Collections</h1>
            <p className="text-slate-400 mt-1">Gérez vos Living Dex et suivez votre progression.</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowModal(true)}
              className="bg-red-600 hover:bg-red-500 text-white font-medium px-5 py-2.5 rounded-xl transition-colors shadow-lg shadow-red-600/20 flex items-center gap-2"
            >
              <span>+ Nouveau Dex</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="bg-red-950 border border-red-800 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        {dexes.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
            <p className="text-slate-400 mb-6 text-lg">Vous n&apos;avez pas encore créé de collection de Pokédex.</p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-red-600 hover:bg-red-500 text-white font-medium px-6 py-3 rounded-xl transition-colors shadow-lg shadow-red-600/20"
            >
              Créer mon premier Living Dex
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {dexes.map((dex) => (
              <div
                key={dex.id}
                onClick={() => router.push(`/profiles/${profileId}/dex/${dex.id}`)}
                className="bg-slate-900 border border-slate-800 hover:border-red-500/50 rounded-2xl p-6 shadow-xl cursor-pointer transition-all hover:scale-[1.01] group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-bold text-white group-hover:text-red-400 transition-colors">
                      {dex.name}
                    </h3>
                    {dex.isShiny && (
                      <span className="text-xs bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30 font-mono">
                        ✨ Shiny
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-slate-400 mb-6">
                    <span className="bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700/60">
                      Modèle : {dex.modelCode}
                    </span>
                    {dex.includeRegional && (
                      <span className="bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700/60">
                        Formes régionales incluses
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-sm text-red-400 font-medium">
                  <span>Accéder à la grille des boîtes →</span>
                  <span className="text-slate-500 text-xs">{new Date(dex.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal New Dex */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-xl font-bold mb-4 text-white">Créer un nouveau Living Dex</h3>
            <form onSubmit={handleCreateDex} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Nom de la collection</label>
                <input
                    type="text"
                    value={dexName}
                    onChange={(e) => setDexName(e.target.value)}
                    placeholder="Ex. Living Dex National, Shiny Dex..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500"
                    required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Modèle de base</label>
                <select
                    value={modelCode}
                    onChange={(e) => setModelCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500"
                >
                  <option value="national">Living Dex National (1025 Pokémon)</option>
                </select>
              </div>
              <div className="flex items-center space-x-3 pt-2">
                <input
                    type="checkbox"
                    id="isShiny"
                    checked={isShiny}
                    onChange={(e) => setIsShiny(e.target.checked)}
                    className="w-5 h-5 accent-red-600 rounded bg-slate-950 border-slate-700"
                />
                <label htmlFor="isShiny" className="text-sm font-medium text-slate-300">
                  Mode Chromatique (Shiny) ✨
                </label>
              </div>
              <div className="flex items-center space-x-3">
                <input
                    type="checkbox"
                    id="includeRegional"
                    checked={includeRegional}
                    onChange={(e) => setIncludeRegional(e.target.checked)}
                    className="w-5 h-5 accent-red-600 rounded bg-slate-950 border-slate-700"
                />
                <label htmlFor="includeRegional" className="text-sm font-medium text-slate-300">
                  Inclure les formes régionales & alternatives
                </label>
              </div>
              <div className="flex space-x-3 pt-4 border-t border-slate-800">
                <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 rounded-xl transition-colors shadow-lg shadow-red-600/20 disabled:opacity-50"
                >
                  {creating ? 'Création...' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
