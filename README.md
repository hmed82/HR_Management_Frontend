# HR Management — Frontend

Interface de gestion RH (employés, services, pointages, utilisateurs, import
Excel) construite avec Vite, React 19 et TypeScript strict, branchée sur l’API
NestJS `hr_management`.

## Prérequis

- Node.js 20+ (le projet est développé avec Node 24)
- Une instance de l’API HR (par défaut `http://localhost:3002`)
- Un compte administrateur de cette API

## Démarrage

```bash
npm install
```

Créez `.env.local` à la racine avec l’URL de l’API :

```bash
VITE_API_BASE_URL=http://localhost:3002
```

Puis lancez le serveur de développement (port `3001`) :

```bash
npm run dev
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur Vite avec rechargement à chaud |
| `npm run build` | Vérification TypeScript puis build de production |
| `npm run preview` | Sert le build de production |
| `npm run lint` | Analyse statique (oxlint) |
| `npm test` | Tests unitaires (Vitest) |
| `npm run test:e2e` | Parcours navigateur (Playwright) |
| `npm run api:generate` | Régénère les types depuis `/api-json` |
| `npm run api:check` | Vérifie la dérive du contrat d’API |

## Tests navigateur

Les tests Playwright supposent l’API démarrée et un compte administrateur.
Copiez `e2e/.env.example` vers `e2e/.env.local` (fichier ignoré par git) puis
renseignez :

```bash
E2E_ADMIN_EMAIL=admin@exemple.dz
E2E_ADMIN_PASSWORD=…
E2E_API_URL=http://localhost:3002
```

```bash
npm run test:e2e
```

Le serveur Vite est démarré automatiquement (ou réutilisé s’il tourne déjà).
Les comptes créés par les tests sont supprimés en fin de parcours. Si Chromium
n’est pas au chemin standard de Playwright, pointez-le avec
`PLAYWRIGHT_CHROMIUM_PATH`.

## Déploiement

Architecture gratuite recommandée : **Vercel** (ce dépôt), **Render** (API
NestJS, blueprint `render.yaml` du dépôt backend), **Neon** (Postgres géré).

1. Créez la base Neon et copiez l’URL *poolée* (`…neon.tech/…?sslmode=require`).
2. Depuis le dépôt backend : `DATABASE_URL=… DB_TYPE=postgres DB_SSL=true
   npm run db:push` puis `npm run seed` (une seule fois, schéma + admin).
3. Déployez l’API sur Render via le blueprint, en renseignant `DATABASE_URL`
   et `CORS_ORIGIN=https://<votre-domaine-vercel>`.
4. Importez ce dépôt sur Vercel (framework Vite détecté automatiquement) et
   définissez la variable `VITE_API_BASE_URL=https://<service>.onrender.com`.
5. Redéployez si la variable a été ajoutée après le premier build.

`vercel.json` redirige toutes les routes vers `index.html` pour que les liens
profonds (`/employes/12`, rafraîchissement de page) fonctionnent ; les
fichiers `assets/` restent servis en priorité. Le plan gratuit de Render
endort l’API après ~15 minutes d’inactivité : la première requête peut
prendre 30 à 60 secondes.

## Organisation

- `src/lib/api` — client HTTP typé, endpoints, erreurs normalisées, types.
- `src/lib/auth` — session (JWT + expiration), sans refresh token.
- `src/lib/hooks` — état de liste dans l’URL, ouverture des dialogues de création.
- `src/components/ui` — primitives accessibles (dialog, table, select, etc.).
- `src/features/<domaine>` — hooks React Query, schémas Zod et composants métier.
- `src/app/pages` — écrans, chargés à la demande (code splitting par route).
- `src/app/route-guards.tsx` — garde de session et garde administrateur.

## Conventions

- L’interface est en français ; les identifiants et le code sont en anglais.
- Les dates sont des chaînes calendaires `AAAA-MM-JJ`, jamais reconstruites avec
  `new Date` pour l’affichage.
- L’état des listes (page, recherche, tri, filtres) vit dans l’URL.
- Les erreurs de requête sont rendues en place ; les mutations utilisent un
  toast, avec les erreurs de champ affichées dans le formulaire.
- Les routes d’administration sont protégées côté client **et** côté serveur.
