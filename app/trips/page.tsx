'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Navigation, Plus, X, AlertTriangle, CheckCircle } from 'lucide-react'

type Trip = {
  id: string
  trip_date: string
  delayed: boolean
  delay_minutes: number
  lines: { name: string } | null
  buses: { plate_number: string } | null
  schedules: { departure_time: string } | null
}

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([])
  const [lines, setLines] = useState<any[]>([])
  const [buses, setBuses] = useState<any[]>([])
  const [schedules, setSchedules] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ line_id: '', bus_id: '', schedule_id: '', trip_date: '', delayed: false, delay_minutes: 0 })

  const fetchTrips = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('trips')
      .select('id, trip_date, delayed, delay_minutes, lines(name), buses(plate_number), schedules(departure_time)')
      .order('trip_date', { ascending: false })
      .limit(50)
    setTrips((data as Trip[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchTrips()
    supabase.from('lines').select('id,name').order('name').then(r => setLines(r.data ?? []))
    supabase.from('buses').select('id,plate_number').order('plate_number').then(r => setBuses(r.data ?? []))
    supabase.from('schedules').select('id,departure_time,lines(name),day_of_week').order('departure_time').then(r => setSchedules(r.data ?? []))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      line_id: form.line_id,
      bus_id: form.bus_id,
      schedule_id: form.schedule_id || null,
      trip_date: form.trip_date,
      delayed: form.delayed,
      delay_minutes: form.delayed ? form.delay_minutes : 0,
    }
    const { error } = await supabase.from('trips').insert([payload])
    if (!error) { setShowForm(false); fetchTrips() }
    else alert('Erreur: ' + error.message)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Trajets</h1>
          <p className="text-sm text-gray-500 mt-1">{trips.length} trajet(s) récent(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nouveau trajet
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Ligne</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Bus</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Heure</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading && <tr><td colSpan={5} className="text-center py-8 text-gray-400">Chargement...</td></tr>}
            {!loading && trips.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-gray-400">Aucun trajet enregistré</td></tr>}
            {trips.map(t => (
              <tr key={t.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-700 font-mono text-xs">{new Date(t.trip_date).toLocaleDateString('fr-DZ')}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{t.lines?.name ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600 font-mono text-xs">{t.buses?.plate_number ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{t.schedules?.departure_time ?? '—'}</td>
                <td className="px-4 py-3">
                  {t.delayed
                    ? <span className="badge-red flex items-center gap-1 w-fit"><AlertTriangle className="w-3 h-3" />{t.delay_minutes} min de retard</span>
                    : <span className="badge-green flex items-center gap-1 w-fit"><CheckCircle className="w-3 h-3" />À l'heure</span>
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Nouveau trajet</h2>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Ligne</label>
                <select required className="input" value={form.line_id} onChange={e => setForm(f => ({ ...f, line_id: e.target.value }))}>
                  <option value="">-- Sélectionner --</option>
                  {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Bus</label>
                <select required className="input" value={form.bus_id} onChange={e => setForm(f => ({ ...f, bus_id: e.target.value }))}>
                  <option value="">-- Sélectionner --</option>
                  {buses.map(b => <option key={b.id} value={b.id}>{b.plate_number}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Horaire (optionnel)</label>
                <select className="input" value={form.schedule_id} onChange={e => setForm(f => ({ ...f, schedule_id: e.target.value }))}>
                  <option value="">-- Sans horaire --</option>
                  {schedules.map(s => <option key={s.id} value={s.id}>{s.lines?.name} — {s.departure_time} ({s.day_of_week})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Date du trajet</label>
                <input required type="date" className="input" value={form.trip_date} onChange={e => setForm(f => ({ ...f, trip_date: e.target.value }))} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="delayed" checked={form.delayed} onChange={e => setForm(f => ({ ...f, delayed: e.target.checked }))} />
                <label htmlFor="delayed" className="text-sm text-gray-700">Trajet en retard</label>
              </div>
              {form.delayed && (
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Retard (minutes)</label>
                  <input type="number" min="1" className="input" value={form.delay_minutes} onChange={e => setForm(f => ({ ...f, delay_minutes: +e.target.value }))} />
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
