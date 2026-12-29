# 💰 Budget Mensuel — FCFA

Application web de gestion de budget mensuel en FCFA (Next.js + Neon Postgres), déployable sur Vercel.

## Fonctionnalités

- 🔐 Comptes utilisateurs (inscription / connexion, session cookie signée)
- 👨‍👩‍👧 Foyer partagé : code d'invitation pour partager le budget avec son couple / sa famille
- 📊 Tableau de bord : revenus, charges fixes, dépenses variables, solde, taux d'épargne, alertes, badges
- 💸 Dépenses : saisie rapide, édition, catégories & budgets prévus, heatmap journalière, import SMS Mobile Money
- 💵 Revenus : certificats médicaux, gardes & astreintes, autres revenus
- 🏠 Charges fixes récurrentes
- 🎯 Objectifs d'épargne (épargner un montant ou le solde du mois)
- 📈 Historique : graphiques par mois, clôture / réouverture
- 📤 Export CSV (Excel), JSON, image PNG du bilan, invitation de foyer

## Développement local

```bash
npm install
cp .env.example .env.local   # puis renseigner DATABASE_URL et AUTH_SECRET
npm run dev
```

Ouvrir http://localhost:3000

## Variables d'environnement

| Variable       | Description                                              |
| -------------- | -------------------------------------------------------- |
| `DATABASE_URL` | Chaîne de connexion Neon (Postgres) avec `sslmode=require` |
| `AUTH_SECRET`  | Chaîne aléatoire longue pour signer les cookies de session |

Le schéma SQL est créé automatiquement au premier appel API (`CREATE TABLE IF NOT EXISTS`).

## Déploiement sur Vercel

1. Importer le dépôt GitHub dans Vercel (framework détecté : Next.js).
2. Ajouter les variables `DATABASE_URL` et `AUTH_SECRET` dans Project → Settings → Environment Variables.
3. Déployer.

En ligne de commande :

```bash
vercel
vercel env add DATABASE_URL production
vercel env add AUTH_SECRET production
vercel --prod
```
