import { supabase } from '@/lib/supabase'
import { Users, Bus, Route, AlertTriangle, TrendingUp, Clock } from 'lucide-react'
import Link from 'next/link'

async function getStats() {
  const [students, buses, lines, trips] = await Promise.all([
    supabase.from('students').select('id', { count: 'exact', head: true }),
    supabase.from('buses').select('id', { count: 'exact', head: true }),
    supabase.from('lines').select('id', { count: 'exact', head: true }),
    supabase.from('trips').select('id, delayed').eq('delayed', true).limit(100),
  ])
  return {
    students: students.count ?? 0,
    buses: buses.count ?? 0,
    lines: lines.count ?? 0,
    delayedTrips: trips.data?.length ?? 0,
  }
}

async function getRecentTrips() {
  const { data } = await supabase
    .from('trips')
    .select('id, trip_date, delay_minutes, delayed, lines(name), buses(plate_number)')
    .order('trip_date', { ascending: false })
    .limit(5)
  return data ?? []
}

async function getLineLoad() {
  const { data } = await supabase
    .from('students')
    .select('line_id, lines(name)')
    .not('line_id', 'is', null)
  if (!data) return []
  const counts: Record<string, { name: string; count: number }> = {}
  for (const s of data) {
    const id = s.line_id as string
    const lineName = (s.lines as any)?.name ?? 'Ligne inconnue'
    if (!counts[id]) counts[id] = { name: lineName, count: 0 }
    counts[id].count++
  }
  return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 4)
}

export default async function DashboardPage() {
  const [stats, recentTrips, lineLoad] = await Promise.all([
    getStats(), getRecentTrips(), getLineLoad()
  ])

  const statCards = [
    { label: 'Étudiants inscrits', value: stats.students, icon: Users, color: 'bg-blue-50 text-blue-600', href: '/students' },
    { label: 'Bus disponibles',    value: stats.buses,    icon: Bus,   color: 'bg-green-50 text-green-600', href: '/buses' },
    { label: 'Lignes actives',     value: stats.lines,    icon: Route, color: 'bg-purple-50 text-purple-600', href: '/lines' },
    { label: 'Trajets en retard',  value: stats.delayedTrips, icon: AlertTriangle, color: 'bg-red-50 text-red-600', href: '/trips' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Tableau de bord</h1>
        <p className="text-sm text-gray-500 mt-1">Vue d'ensemble du transport universitaire</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, href }) => (
          <Link key={label} href={href} className="card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-3xl font-semibold text-gray-900 mt-1">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Recent trips */}
        <div className="col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Trajets récents</h2>
            <Link href="/trips" className="text-xs text-brand-500 hover:underline">Voir tout →</Link>
          </div>
          <div className="space-y-3">
            {recentTrips.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Aucun trajet enregistré</p>
            )}
            {recentTrips.map((t: any) => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-brand-50 rounded-lg flex items-center justify-center">
                    <Bus className="w-4 h-4 text-brand-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{t.lines?.name ?? '—'}</p>
                    <p className="text-xs text-gray-400">{t.buses?.plate_number ?? '—'} · {new Date(t.trip_date).toLocaleDateString('fr-DZ')}</p>
                  </div>
                </div>
                {t.delayed
                  ? <span className="badge-red flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{t.delay_minutes} min</span>
                  : <span className="badge-green">À l'heure</span>
                }
              </div>
            ))}
          </div>
        </div>

        {/* Line load */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Lignes chargées</h2>
            <Link href="/reports" className="text-xs text-brand-500 hover:underline">Rapports →</Link>
          </div>
          <div className="space-y-3">
            {lineLoad.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Aucune donnée</p>
            )}
            {lineLoad.map(({ name, count }, i) => (
              <div key={name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700 truncate">{name}</span>
                  <span className="text-gray-500 ml-2">{count}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full">
                  <div
                    className="h-1.5 bg-brand-500 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (count / (lineLoad[0]?.count || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="card p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Actions rapides</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/students?action=new" className="btn-primary flex items-center gap-2">
            <Users className="w-4 h-4" /> Ajouter un étudiant
          </Link>
          <Link href="/buses?action=new" className="btn-secondary flex items-center gap-2">
            <Bus className="w-4 h-4" /> Ajouter un bus
          </Link>
          <Link href="/lines?action=new" className="btn-secondary flex items-center gap-2">
            <Route className="w-4 h-4" /> Nouvelle ligne
          </Link>
          <Link href="/trips?action=new" className="btn-secondary flex items-center gap-2">
            <Clock className="w-4 h-4" /> Enregistrer un trajet
          </Link>
        </div>
      </div>
    </div>
  )
}
