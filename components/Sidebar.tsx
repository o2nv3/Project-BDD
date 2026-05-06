'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Bus, MapPin, Clock,
  Route, Navigation, AlertTriangle, BarChart3, GraduationCap
} from 'lucide-react'

const navItems = [
  { href: '/',            label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/students',    label: 'Étudiants',        icon: Users },
  { href: '/buses',       label: 'Bus',              icon: Bus },
  { href: '/lines',       label: 'Lignes',           icon: Route },
  { href: '/schedules',   label: 'Horaires',         icon: Clock },
  { href: '/trips',       label: 'Trajets',          icon: Navigation },
  { href: '/reports',     label: 'Rapports',         icon: BarChart3 },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-100 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900">Transport USTHB</p>
            <p className="text-xs text-gray-400">Gestion universitaire</p>
          </div>
        </div>
      </div>
      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-brand-50 text-brand-600 font-medium'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">USTHB · 2ème Année Ing. · 2025–2026</p>
      </div>
    </aside>
  )
}
