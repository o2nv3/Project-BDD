# Transport Universitaire — USTHB

Système de gestion du transport universitaire  
2ème Année Ingéniorat · Section B · 2025–2026

## Stack technique

- **Frontend / Backend** : Next.js 14 (App Router)
- **Base de données** : PostgreSQL via Supabase
- **Déploiement** : Vercel
- **Styles** : Tailwind CSS

---

## Guide de déploiement étape par étape

### Étape 1 — Créer un projet Supabase

1. Aller sur [supabase.com](https://supabase.com) → **New Project**
2. Choisir un nom (ex: `transport-usthb`) et un mot de passe fort
3. Attendre que le projet démarre (~2 min)

### Étape 2 — Créer la base de données

1. Dans le dashboard Supabase → **SQL Editor**
2. Copier-coller tout le contenu de `supabase_schema.sql`
3. Cliquer **Run**
4. Vérifier que toutes les tables sont créées dans **Table Editor**

### Étape 3 — Récupérer les clés API

Dans Supabase → **Settings → API** :
- Copier `Project URL`
- Copier `anon public` key

### Étape 4 — Déployer sur Vercel

1. Pousser ce projet sur GitHub (compte git ou zip upload)
2. Aller sur [vercel.com](https://vercel.com) → **Import Project** → choisir le repo
3. Dans **Environment Variables**, ajouter :
   - `NEXT_PUBLIC_SUPABASE_URL` = votre Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = votre anon key
4. Cliquer **Deploy** ✓

### Pour tester en local

```bash
# 1. Installer les dépendances
npm install

# 2. Créer le fichier .env.local
cp .env.local.example .env.local
# → Remplir avec vos vraies clés Supabase

# 3. Lancer le serveur de développement
npm run dev
# → Ouvrir http://localhost:3000
```

---

## Structure du projet

```
transport-app/
├── app/
│   ├── page.tsx          # Tableau de bord
│   ├── students/         # Gestion des étudiants
│   ├── buses/            # Gestion des bus
│   ├── lines/            # Lignes et stations
│   ├── schedules/        # Horaires
│   ├── trips/            # Trajets
│   └── reports/          # 8 requêtes analytiques
├── components/
│   └── Sidebar.tsx       # Navigation
├── lib/
│   └── supabase.ts       # Client Supabase
└── supabase_schema.sql   # Schéma complet de la BDD
```

## Fonctionnalités implémentées

- ✅ Gestion des étudiants (ajout, abonnement, historique)
- ✅ Gestion des bus (ajout, affectation aux lignes)
- ✅ Gestion des lignes (création, ajout de stations)
- ✅ Horaires par ligne et par jour
- ✅ Trajets avec gestion des retards
- ✅ Tableau de bord avec statistiques
- ✅ Rapports : étudiants par ligne, taux de remplissage, sans abonnement, retards
- ✅ Historique automatique des changements de ligne (trigger SQL)

## Modèle relationnel

```
students ─── student_line_history
    │
    └── lines ─── line_stations ─── stations
         │
         ├── schedules
         ├── trips ─── buses
         └── bus_line_assignments ─── buses
```
