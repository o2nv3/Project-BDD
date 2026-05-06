'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Bus, Plus, X, Activity } from 'lucide-react'

type BusRow = {
  id: string
  plate_number: string
  capacity: number
  model: string
  status: string
}

type Line = { id: string; name: string }

export default function BusesPage() {
  const [buses, setBuses] = useState<BusRow[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showAssign, setShowAssign] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ plate_number: '', capacity: 50, model: '', status: 'actif' })
  const [assign, setAssign] = useState({ line_id: '', start_date: '', end_date: '' })

  const fetchBuses = async () => {
    setLoading(true)
    const { data } = await supabase.from('buses').select('*').order('plate_number')
    setBuses(data ?? [])
    setLoading(false)
  }

  const fetchLines = async () => {
    const { data } = await supabase.from('lines').select('id, name').order('name')
    setLines(data ?? [])
  }

  useEffect(() => { fetchBuses(); fetchLines() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('buses').insert([form])
    if (!error) { setShowForm(false); setForm({ plate_number: '', capacity: 50, model: '', status: 'actif' }); fetchBuses() }
    else alert('Erreur: ' + error.message)
  }

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('bus_line_assignments').insert([{
      bus_id: showAssign,
      line_id: assign.line_id,
      start_date: assign.start_date,
      end_date: assign.end_date || null,
    }])
    if (!error) { setShowAssign(null); setAssign({ line_id: '', start_date: '', end_date: '' }) }
    else alert('Erreur: ' + error.message)
  }

  const statusColor: Record<string, string> = {
    actif: 'badge-green',
    maintenance: 'badge-yellow',
    inactif: 'badge-red',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Bus</h1>
          <p className="text-sm text-gray-500 mt-1">{buses.length} bus enregistré(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {loading && <div className="col-span-3 text-center py-8 text-gray-400">Chargement...</div>}
        {!loading && buses.length === 0 && (
          <div className="col-span-3 card p-8 text-center text-gray-400">
            <Bus className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>Aucun bus enregistré</p>
          </div>
        )}
        {buses.map(b => (
          <div key={b.id} className="card p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 bg-brand-50 rounded-xl flex items-center justify-center">
                <Bus className="w-5 h-5 text-brand-500" />
              </div>
              <span className={statusColor[b.status] ?? 'badge-blue'}>{b.status}</span>
            </div>
            <div>
              <p className="font-semibold text-gray-900 font-mono">{b.plate_number}</p>
              <p className="text-sm text-gray-500">{b.model || 'Modèle non précisé'}</p>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Capacité</span>
              <span className="font-medium text-gray-800">{b.capacity} places</span>
            </div>
            <button
              onClick={() => setShowAssign(b.id)}
              className="w-full btn-secondary text-xs flex items-center justify-center gap-1"
            >
              <Activity className="w-3 h-3" /> Affecter à une ligne
            </button>
          </div>
        ))}
      </div>

      {/* Add Bus Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Nouveau bus</h2>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Immatriculation</label>
                <input required className="input font-mono" placeholder="16-123-456-7" value={form.plate_number} onChange={e => setForm(f => ({ ...f, plate_number: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Modèle</label>
                <input className="input" placeholder="Mercedes Sprinter" value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Capacité (places)</label>
                <input required type="number" min="1" max="100" className="input" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: +e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Statut</label>
                <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="actif">Actif</option>
                  <option value="maintenance">En maintenance</option>
                  <option value="inactif">Inactif</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssign && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Affecter à une ligne</h2>
              <button onClick={() => setShowAssign(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleAssign} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Ligne</label>
                <select required className="input" value={assign.line_id} onChange={e => setAssign(a => ({ ...a, line_id: e.target.value }))}>
                  <option value="">-- Sélectionner --</option>
                  {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Date de début</label>
                <input required type="date" className="input" value={assign.start_date} onChange={e => setAssign(a => ({ ...a, start_date: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Date de fin (optionnel)</label>
                <input type="date" className="input" value={assign.end_date} onChange={e => setAssign(a => ({ ...a, end_date: e.target.value }))} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAssign(null)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Confirmer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
