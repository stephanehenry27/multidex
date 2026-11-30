'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Profile {
  id: string;
  name: string;
  hasPin: boolean;
}

export default function HomePage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // New profile form
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfilePin, setNewProfilePin] = useState('');
  const [creating, setCreating] = useState(false);

  // PIN modal state
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');

  const fetchProfiles = async () => {
    try {
      const res = await fetch('/api/profiles');
      const json = await res.json();
      if (json.success) {
        setProfiles(json.data);
      } else {
        setError(json.error?.message || 'Erreur lors du chargement des profils.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur réseau.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;

    setCreating(true);
    setError('');

    try {
      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProfileName, pinCode: newProfilePin || undefined }),
      });
      const json = await res.json();
      if (json.success) {
        setNewProfileName('');
        setNewProfilePin('');
        fetchProfiles();
        router.push(`/profiles/${json.data.id}`);
      } else {
        setError(json.error?.message || 'Erreur lors de la création du profil.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur réseau.');
    } finally {
      setCreating(false);
    }
  };

  const handleSelectProfile = (profile: Profile) => {
    if (profile.hasPin) {
      setSelectedProfile(profile);
      setEnteredPin('');
      setPinError('');
    } else {
      router.push(`/profiles/${profile.id}`);
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;

    try {
      const res = await fetch(`/api/profiles/${selectedProfile.id}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinCode: enteredPin }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(`/profiles/${selectedProfile.id}`);
      } else {
        setPinError('Code PIN incorrect.');
      }
    } catch {
      setPinError('Erreur de validation du PIN.');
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
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-red-500 via-amber-400 to-yellow-300 bg-clip-text text-transparent">
            MultiDex (PersoDex)
          </h1>
          <p className="text-slate-400 mt-2">Votre gestionnaire Living Dex Pokémon ultime</p>
        </div>

        {error && (
          <div className="bg-red-950 border border-red-800 text-red-200 px-4 py-3 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-200">Sélectionner un profil</h2>
          {profiles.length === 0 ? (
            <p className="text-slate-500 italic">Aucun profil enregistré. Créez-en un ci-dessous.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectProfile(p)}
                  className="flex items-center justify-between p-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition-all shadow-md hover:border-red-500/50 group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 font-bold group-hover:scale-105 transition-transform">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-slate-200">{p.name}</span>
                  </div>
                  {p.hasPin && (
                    <span className="text-xs bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30 font-mono">
                      🔒 PIN
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-800 pt-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-200">Créer un nouveau profil</h2>
          <form onSubmit={handleCreateProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Nom du profil</label>
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="Ex. Sacha, Red, Stéphane..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-red-500 transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Code PIN à 4 chiffres (optionnel)</label>
              <input
                type="password"
                maxLength={4}
                value={newProfilePin}
                onChange={(e) => setNewProfilePin(e.target.value)}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-red-500 transition-colors font-mono tracking-widest"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-medium py-3 rounded-xl transition-colors shadow-lg shadow-red-600/20 disabled:opacity-50"
            >
              {creating ? 'Création en cours...' : 'Créer le profil et démarrer'}
            </button>
          </form>
        </div>
      </div>

      {/* PIN Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-xl font-bold mb-2 text-white">Authentification PIN</h3>
            <p className="text-sm text-slate-400 mb-4">Entrez le code PIN à 4 chiffres pour accéder au profil de <span className="text-red-400 font-semibold">{selectedProfile.name}</span>.</p>
            
            {pinError && (
              <div className="bg-red-950 border border-red-800 text-red-200 px-3 py-2 rounded-lg mb-4 text-xs">
                {pinError}
              </div>
            )}

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                autoFocus
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-2xl tracking-widest text-white font-mono focus:outline-none focus:border-red-500"
              />
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2.5 rounded-xl transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 rounded-xl transition-colors shadow-md shadow-red-600/20"
                >
                  Valider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
