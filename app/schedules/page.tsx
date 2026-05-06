'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Clock, Plus, X } from 'lucide-react'

type Schedule = {
  id: string
  line_id: string
  departure_time: string
  day_of_week: string
  lines: { name: string } | { name: string }[] | null
}
type Line = { id: string; name: string }

const DAYS = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi']

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [filterLine, setFilterLine] = useState('')
  const [form, setForm] = useState({ line_id: '', departure_time: '', day_of_week: 'Lundi' })

  const fetchSchedules = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('schedules')
      .select('id, line_id, departure_time, day_of_week, lines(name)')
      .order('day_of_week')
      .order('departure_time')
    setSchedules((data as unknown as Schedule[]) ?? [])
    setLoading(false)
  }

  const fetchLines = async () => {
    const { data } = await supabase.from('lines').select('id, name').order('name')
    setLines(data ?? [])
  }

  useEffect(() => { fetchSchedules(); fetchLines() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('schedules').insert([form])
    if (!error) { setShowForm(false); setForm({ line_id: '', departure_time: '', day_of_week: 'Lundi' }); fetchSchedules() }
    else alert('Erreur: ' + error.message)
  }

  const filtered = filterLine
    ? schedules.filter(s => s.line_id === filterLine)
    : schedules

  // Group by day
  const grouped = DAYS.reduce((acc, day) => {
    acc[day] = filtered.filter(s => s.day_of_week === day)
    return acc
  }, {} as Record<string, Schedule[]>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Horaires</h1>
          <p className="text-sm text-gray-500 mt-1">{schedules.length} horaire(s) configuré(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      {/* Filter */}
      <div className="card p-4">
        <select
          className="input max-w-xs"
          value={filterLine}
          onChange={e => setFilterLine(e.target.value)}
        >
          <option value="">-- Toutes les lignes --</option>
          {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>

      {loading && <div className="card p-8 text-center text-gray-400">Chargement...</div>}

      {/* Schedule grid by day */}
      {!loading && (
        <div className="grid grid-cols-2 gap-4">
          {DAYS.map(day => (
            grouped[day].length > 0 && (
              <div key={day} className="card p-5">
                <h2 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-brand-500" />
                  {day}
                  <span className="text-xs text-gray-400 font-normal">({grouped[day].length} départ{grouped[day].length > 1 ? 's' : ''})</span>
                </h2>
                <div className="space-y-2">
                  {grouped[day].map(s => (
                    <div key={s.id} className="flex items-center justify-between">
                      <span className="text-sm font-mono font-medium text-gray-800">{s.departure_time}</span>
                      <span className="badge-blue text-xs">{Array.isArray(s.lines) ? s.lines[0]?.name : (s.lines as any)?.name ?? '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          ))}
          {filtered.length === 0 && (
            <div className="col-span-2 card p-8 text-center text-gray-400">
              <Clock className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Aucun horaire trouvé</p>
            </div>
          )}
        </div>
      )}

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Nouvel horaire</h2>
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
                <label className="text-xs text-gray-500 mb-1 block">Jour</label>
                <select required className="input" value={form.day_of_week} onChange={e => setForm(f => ({ ...f, day_of_week: e.target.value }))}>
                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Heure de départ</label>
                <input required type="time" className="input" value={form.departure_time} onChange={e => setForm(f => ({ ...f, departure_time: e.target.value }))} />
              </div>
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
