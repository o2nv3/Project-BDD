'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Users, Plus, Search, History, X } from 'lucide-react'

type Student = {
  id: string
  first_name: string
  last_name: string
  student_number: string
  email: string
  line_id: string | null
lines: { name: string } | { name: string }[] | null
}

type Line = { id: string; name: string }

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showHistory, setShowHistory] = useState<string | null>(null)
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ first_name: '', last_name: '', student_number: '', email: '', line_id: '' })

  const fetchStudents = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('students')
      .select('id, first_name, last_name, student_number, email, line_id, lines(name)')
      .order('last_name')
setStudents((data as unknown as Student[]) ?? [])
    setLoading(false)
  }

  const fetchLines = async () => {
    const { data } = await supabase.from('lines').select('id, name').order('name')
    setLines(data ?? [])
  }

  const fetchHistory = async (studentId: string) => {
    const { data } = await supabase
      .from('student_line_history')
      .select('*, lines(name)')
      .eq('student_id', studentId)
      .order('assigned_at', { ascending: false })
    setHistory(data ?? [])
    setShowHistory(studentId)
  }

  useEffect(() => { fetchStudents(); fetchLines() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload: any = { ...form, line_id: form.line_id || null }
    const { error } = await supabase.from('students').insert([payload])
    if (!error) {
      if (form.line_id) {
        await supabase.from('student_line_history').insert([{ student_id: '', line_id: form.line_id, assigned_at: new Date().toISOString() }])
      }
      setForm({ first_name: '', last_name: '', student_number: '', email: '', line_id: '' })
      setShowForm(false)
      fetchStudents()
    } else {
      alert('Erreur: ' + error.message)
    }
  }

  const filtered = students.filter(s =>
    `${s.first_name} ${s.last_name} ${s.student_number} ${s.email}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Étudiants</h1>
          <p className="text-sm text-gray-500 mt-1">{students.length} étudiant(s) enregistré(s)</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Rechercher par nom, matricule, email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Étudiant</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Matricule</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Email</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Ligne</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading && (
              <tr><td colSpan={5} className="text-center py-8 text-gray-400">Chargement...</td></tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-gray-400">Aucun étudiant trouvé</td></tr>
            )}
            {filtered.map(s => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center text-brand-700 font-medium text-xs">
                      {s.first_name[0]}{s.last_name[0]}
                    </div>
                    <span className="font-medium text-gray-800">{s.first_name} {s.last_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600 font-mono text-xs">{s.student_number}</td>
                <td className="px-4 py-3 text-gray-600">{s.email}</td>
                <td className="px-4 py-3">
                  {s.lines
                    ? <span className="badge-blue">{Array.isArray(s.lines) ? s.lines[0]?.name : (s.lines as any)?.name}</span>
                    : <span className="text-gray-400 text-xs">Non abonné</span>
                  }
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => fetchHistory(s.id)}
                    className="text-xs text-brand-500 hover:underline flex items-center gap-1"
                  >
                    <History className="w-3 h-3" /> Historique
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Student Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Nouvel étudiant</h2>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Prénom</label>
                  <input required className="input" placeholder="Mohamed" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Nom</label>
                  <input required className="input" placeholder="Benali" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Matricule</label>
                <input required className="input" placeholder="20230001" value={form.student_number} onChange={e => setForm(f => ({ ...f, student_number: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Email</label>
                <input type="email" className="input" placeholder="m.benali@usthb.dz" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Ligne (optionnel)</label>
                <select className="input" value={form.line_id} onChange={e => setForm(f => ({ ...f, line_id: e.target.value }))}>
                  <option value="">-- Sans abonnement --</option>
                  {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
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

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Historique des affectations</h2>
              <button onClick={() => setShowHistory(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {history.length === 0
              ? <p className="text-sm text-gray-400 text-center py-6">Aucun historique disponible</p>
              : <div className="space-y-2">
                  {history.map((h: any, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{h.lines?.name ?? '—'}</p>
                        <p className="text-xs text-gray-400">{new Date(h.assigned_at).toLocaleDateString('fr-DZ')}</p>
                      </div>
                      {h.left_at
                        ? <span className="badge-red text-xs">Terminé</span>
                        : <span className="badge-green text-xs">Actif</span>
                      }
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>
      )}
    </div>
  )
}
