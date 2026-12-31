# AutoFlow ERP

Application mobile de gestion des garages automobiles.  
React Native (Expo) + Node.js/Express + MySQL/Prisma.

---

## Prérequis

| Outil | Version |
|-------|---------|
| Node.js | ≥ 18 |
| MySQL | ≥ 8.0 |
| npm | ≥ 9 |
| Expo CLI | `npm install -g expo-cli` |

---

## Installation et lancement

### 1. Backend

```bash
cd backend

# Copier les variables d'environnement
cp .env.example .env
# → Éditer .env : mettre votre DATABASE_URL MySQL et un JWT_SECRET fort

# Installer les dépendances
npm install

# Créer la base de données MySQL (depuis MySQL CLI)
# CREATE DATABASE autoflow_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Exécuter les migrations Prisma
npx prisma migrate dev --name init

# Générer le client Prisma
npx prisma generate

# Peupler avec les données de démonstration
npx ts-node prisma/seed.ts

# Lancer en mode développement
npm run dev
```

Le seed ajoute un jeu de démonstration cohérent : rendez-vous, ordres de réparation, tâches mécanicien, devis, factures avec paiements, dépenses et historique d’entretien. Le solde de démonstration à recevoir est calculé à partir des factures et paiements (2 688 DH après initialisation). Ces montants et identités sont fictifs, pas des données clients réelles. Le seed refuse `NODE_ENV=production` sauf opt-in explicite via `AUTOFLOW_ALLOW_DEMO_SEED=true`; ne l’utilisez pas pour importer des comptes réels.

Le tableau de bord admin recalcule le chiffre d’affaires à partir des paiements enregistrés et le solde à recevoir à partir des factures non soldées. Les devis sont des estimations : seuls les paiements enregistrés sur une facture sont comptabilisés comme chiffre d’affaires. La gestion financière recalcule les dépenses par mois et catégorie, actualise les données au retour sur l’écran et toutes les 30 secondes. Les paiements fournisseurs saisis dans l’onglet Dettes créent aussi une dépense automatiquement; les salaires se saisissent à chaque versement avec la catégorie « Salaires ». Les charges mensuelles configurées dans l’onglet Dépenses sont générées automatiquement à partir de leur date de début et peuvent être suspendues.

L’espace client propose un paiement de facture en mode simulation uniquement : il marque la facture payée et met à jour les chiffres admin, sans débiter d’argent.

Le serveur démarre sur **http://localhost:3000**  
Health check : http://localhost:3000/health

---

### 2. Frontend (Mobile)

```bash
cd mobile

# Copier les variables d'environnement
cp .env.example .env

# Installer les dépendances
npm install

# Lancer Expo sur le réseau local pour Expo Go
npx expo start --lan
```

Le téléphone et l'ordinateur doivent être sur le même Wi-Fi. Le client mobile détecte l'adresse LAN utilisée par Expo; ne configurez pas `localhost` pour un appareil physique. L'API backend doit aussi être démarrée dans un autre terminal.

---

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@autoflow.ma | Admin123! |
| Réceptionniste | receptionniste@autoflow.ma | Staff123! |
| Mécanicien | mech1@autoflow.ma | Staff123! |
| Stock | stock@autoflow.ma | Staff123! |
| Client | client1@example.ma | Client123! |

Les comptes clients créés par l’administrateur utilisent l’adresse email saisie et le mot de passe partagé `client123`. Ce mot de passe est hashé avant stockage, mais il est identique pour tous les nouveaux clients : remplacez ce mécanisme par un mot de passe temporaire individuel avant tout déploiement réel.

Les comptes mécaniciens créés par l’administrateur utilisent l’adresse email fournie et le mot de passe provisoire partagé `macnicien123`, hashé avant stockage. Ce mot de passe doit être remplacé par un mécanisme de mot de passe temporaire individuel avant le déploiement réel.

---

## Architecture

```
AutoFlow/
├── backend/                 # API REST Node.js/Express/Prisma
│   ├── prisma/
│   │   ├── schema.prisma    # Modèle de données complet (20+ entités)
│   │   └── seed.ts          # Données de démonstration
│   └── src/
│       ├── modules/         # 14 modules ERP (un dossier par module)
│       ├── middleware/       # Auth JWT, validation, erreurs
│       ├── utils/           # Réponses API, générateurs
│       └── app.ts           # Point d'entrée Express
│
└── mobile/                  # Application React Native/Expo
    ├── app/
    │   ├── (auth)/          # Login, Register, Forgot Password
    │   └── (tabs)/          # 14 écrans principaux (file-based routing)
    ├── components/ui/        # Composants réutilisables
    ├── services/api.ts       # Tous les appels API typés
    ├── stores/               # Zustand (auth, notifications)
    └── constants/            # Couleurs, typographie, layout
```

---

## Endpoints API principaux

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | /api/v1/auth/login | Connexion |
| POST | /api/v1/auth/register | Inscription |
| GET | /api/v1/clients | Liste des clients |
| GET | /api/v1/vehicles | Liste des véhicules |
| GET | /api/v1/vehicles/plate/:plate | Recherche par immatriculation |
| GET | /api/v1/appointments | Rendez-vous |
| GET | /api/v1/repairs | Réparations |
| PATCH | /api/v1/repairs/:id/status | Mise à jour statut; `COMPLETED` valide et émet la facture |
| POST | /api/v1/repairs/:id/parts | Ajout pièce (↔ stock auto) |
| GET | /api/v1/stock | Stock pièces |
| GET | /api/v1/stock/low-stock | Alertes stock faible |
| POST | /api/v1/stock/:id/adjust | Ajustement stock |
| GET | /api/v1/quotes | Devis |
| PATCH | /api/v1/quotes/:id/respond | Accepter/refuser devis |
| POST | /api/v1/invoices/generate | Générer une facture pour une réparation terminée |
| POST | /api/v1/invoices/:id/payments | Enregistrer un paiement reçu (admin/réception) |
| POST | /api/v1/client-space/invoices/:id/simulate-payment | Paiement de démonstration d’une facture appartenant au client connecté |
| PATCH | /api/v1/suppliers/orders/:id/receive | Réception commande (↔ stock auto) |
| GET | /api/v1/dashboard/admin | KPIs et statistiques |

---

## Fonctionnalités V1 (implémentées)

- ✅ Authentification JWT avec 5 rôles
- ✅ Gestion des clients (CRUD + historique)
- ✅ Gestion des véhicules (QR code, carnet d'entretien)
- ✅ Rendez-vous avec détection de conflits
- ✅ Diagnostics automobiles
- ✅ Réparations avec priorité, consommation automatique du stock et validation finale
- ✅ **Validation de la réparation → facture payable dans l’espace admin et client**
- ✅ Affectation des mécaniciens
- ✅ **Interconnexion stock automatique** : ajout pièce → déduction stock → alerte seuil
- ✅ Gestion du stock avec alertes
- ✅ Fournisseurs et bons de commande
- ✅ **Réception commande → entrée stock automatique**
- ✅ Devis avec lignes, calculs automatiques, acceptation/refus
- ✅ **Devis accepté → ordre de réparation automatique**
- ✅ Facturation émise à la validation, paiements partiels et suivi des impayés
- ✅ Paiements partiels et suivi des impayés
- ✅ Tableau de bord KPIs (CA, alertes, statistiques)
- ✅ Notifications in-app
- ✅ Interface mobile complète (14 écrans, navigation par rôle)

## V2 (prochaine itération)
- Espace client complet
- Export PDF des factures (Expo Print)
- Scan QR codes/codes-barres (Expo Camera)
- Gestion financière détaillée
- Notifications push (Expo Notifications)

## V3 (évolution)
- Reconnaissance de plaques (OCR)
- Assistant diagnostic IA (Python)
- Maintenance préventive intelligente
- Mode hors connexion (SQLite)

---

*AutoFlow ERP — Année universitaire 2026–2027*  
*Naoui Abdelghafour · Laraqui Jad · Abdelmoula Moncef · Mohydine Mohammed Amine*
