'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Route, Plus, X, MapPin, ChevronDown, ChevronUp } from 'lucide-react'

type Line = { id: string; name: string; description: string; origin: string; destination: string }
type Station = { id: string; name: string; address: string }
type LineStation = { id: string; station_id: string; stop_order: number; stations: { name: string } | { name: string }[] }

export default function LinesPage() {
  const [lines, setLines] = useState<Line[]>([])
  const [stations, setStations] = useState<Station[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [lineStations, setLineStations] = useState<Record<string, LineStation[]>>({})
  const [showForm, setShowForm] = useState(false)
  const [showAddStation, setShowAddStation] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', description: '', origin: '', destination: '' })
  const [stForm, setStForm] = useState({ station_id: '', stop_order: 1 })

  const fetchLines = async () => {
    setLoading(true)
    const { data } = await supabase.from('lines').select('*').order('name')
    setLines(data ?? [])
    setLoading(false)
  }

  const fetchStations = async () => {
    const { data } = await supabase.from('stations').select('*').order('name')
    setStations(data ?? [])
  }

  const fetchLineStations = async (lineId: string) => {
    const { data } = await supabase
      .from('line_stations')
      .select('id, station_id, stop_order, stations(name)')
      .eq('line_id', lineId)
      .order('stop_order')
    setLineStations(prev => ({ ...prev, [lineId]: (data as unknown as LineStation[]) ?? [] }))
  }

  useEffect(() => { fetchLines(); fetchStations() }, [])

  const toggleExpand = (id: string) => {
    if (expanded === id) { setExpanded(null); return }
    setExpanded(id)
    fetchLineStations(id)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('lines').insert([form])
    if (!error) { setShowForm(false); setForm({ name: '', description: '', origin: '', destination: '' }); fetchLines() }
    else alert('Erreur: ' + error.message)
  }

  const handleAddStation = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('line_stations').insert([{
      line_id: showAddStation,
      station_id: stForm.station_id,
      stop_order: stForm.stop_order,
    }])
    if (!error) {
      setShowAddStation(null)
      setStForm({ station_id: '', stop_order: 1 })
      if (expanded) fetchLineStations(expanded)
    } else alert('Erreur: ' + error.message)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Lignes de transport</h1>
          <p className="text-sm text-gray-500 mt-1">{lines.length} ligne(s) configurée(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nouvelle ligne
        </button>
      </div>

      <div className="space-y-3">
        {loading && <div className="card p-8 text-center text-gray-400">Chargement...</div>}
        {!loading && lines.length === 0 && (
          <div className="card p-8 text-center text-gray-400">
            <Route className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>Aucune ligne configurée</p>
          </div>
        )}
        {lines.map(l => (
          <div key={l.id} className="card overflow-hidden">
            <div
              className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50"
              onClick={() => toggleExpand(l.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                  <Route className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{l.name}</p>
                  <p className="text-sm text-gray-500">{l.origin} → {l.destination}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {expanded === l.id
                  ? <ChevronUp className="w-4 h-4 text-gray-400" />
                  : <ChevronDown className="w-4 h-4 text-gray-400" />
                }
              </div>
            </div>

            {expanded === l.id && (
              <div className="border-t border-gray-100 p-5 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700">Stations</h3>
                  <button
                    onClick={() => setShowAddStation(l.id)}
                    className="text-xs text-brand-500 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Ajouter une station
                  </button>
                </div>
                {(lineStations[l.id] ?? []).length === 0
                  ? <p className="text-sm text-gray-400">Aucune station sur cette ligne</p>
                  : (
                    <div className="space-y-2">
                      {(lineStations[l.id] ?? []).map((ls, i) => (
                        <div key={ls.id} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-brand-500 text-white text-xs flex items-center justify-center flex-shrink-0">
                            {ls.stop_order}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-700">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {Array.isArray(ls.stations) ? ls.stations[0]?.name : (ls.stations as any)?.name ?? '—'}
                          </div>
                          {i < (lineStations[l.id] ?? []).length - 1 && (
                            <div className="w-px h-4 bg-gray-300 ml-3" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Line Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Nouvelle ligne</h2>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Nom de la ligne</label>
                <input required className="input" placeholder="Ligne 1 — Bab Ezzouar" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Description</label>
                <input className="input" placeholder="Description courte" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Départ</label>
                  <input required className="input" placeholder="Bab Ezzouar" value={form.origin} onChange={e => setForm(f => ({ ...f, origin: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Arrivée</label>
                  <input required className="input" placeholder="USTHB" value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Créer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Station to Line Modal */}
      {showAddStation && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Ajouter une station</h2>
              <button onClick={() => setShowAddStation(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleAddStation} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Station</label>
                <select required className="input" value={stForm.station_id} onChange={e => setStForm(s => ({ ...s, station_id: e.target.value }))}>
                  <option value="">-- Sélectionner --</option>
                  {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Ordre d'arrêt</label>
                <input type="number" min="1" required className="input" value={stForm.stop_order} onChange={e => setStForm(s => ({ ...s, stop_order: +e.target.value }))} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddStation(null)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Ajouter</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
