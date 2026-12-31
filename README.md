# AutoFlow ERP

Application mobile de gestion des garages automobiles.  
React Native (Expo) + Node.js/Express + MySQL/Prisma.

---

## Prérequis

| Outil | Version |
|-------|---------|
| Node.js | ≥ 18 |
| MySQL | ≥ 8.0 |
| npm | ≥ 9 (fourni avec Node.js) |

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

# Appliquer les migrations du projet
npm run prisma:migrate

# Générer le client Prisma
npm run prisma:generate

# Peupler avec les données de démonstration
npm run prisma:seed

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
npm run start
```

Le téléphone et l'ordinateur doivent être sur le même Wi-Fi. Le client mobile détecte l'adresse LAN utilisée par Expo; ne configurez pas `localhost` pour un appareil physique. L'API backend doit aussi être démarrée dans un autre terminal. Pour lancer la version web, utilisez `npm run web` à la place.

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
│   │   ├── migrations/      # Historique des migrations SQL
│   │   ├── schema.prisma    # Modèle de données
│   │   └── seed.ts          # Données de démonstration
│   └── src/
│       ├── modules/         # Modules métier et routes API
│       ├── middleware/       # Auth JWT, validation, erreurs
│       ├── utils/           # Réponses API, générateurs
│       └── app.ts           # Point d'entrée Express
│
└── mobile/                  # Application React Native/Expo
    ├── app/
    │   ├── (auth)/          # Connexion, inscription, mot de passe oublié
    │   └── (tabs)/          # Écrans métier (Expo Router)
    ├── components/ui/        # Composants réutilisables
    ├── services/api.ts       # Accès à l'API
    ├── stores/               # État local (authentification, notifications)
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
| GET | /api/v1/finances/expenses | Liste des dépenses |
| GET | /api/v1/finances/debts | Dettes fournisseurs |
| GET | /api/v1/logbook/:vehicleId | Carnet d’entretien d’un véhicule |

---

## État d'avancement

Le projet comprend les principaux parcours d'un ERP de garage et peut être lancé en environnement de démonstration avec les données de seed. Le backend expose les modules d'authentification, clients, véhicules, rendez-vous, diagnostics, réparations, employés, stock, fournisseurs, devis, factures, notifications, tableau de bord, finances, espace client et carnet d'entretien.

### Fonctionnalités intégrées

- Authentification JWT et accès par rôle (administrateur, réception, mécanicien, stock et client).
- Gestion des clients, véhicules, rendez-vous et diagnostics.
- Suivi des réparations, affectation des mécaniciens et historique d'entretien.
- Devis avec calcul des lignes, réponse du client et création d'une réparation après acceptation.
- Facturation, paiements partiels et suivi des montants restant dus.
- Mouvements de stock liés aux réparations et à la réception des commandes fournisseurs, avec alertes de stock bas.
- Tableau de bord administratif et gestion financière : dépenses, dettes fournisseurs et charges récurrentes.
- Espace client pour consulter les informations et répondre aux devis. Le paiement de facture est une simulation : aucun paiement réel n'est effectué.
- Notifications consultables dans l'application (elles ne sont pas des notifications push).
- Scanner caméra de codes QR et codes-barres, avec recherche de véhicule par immatriculation et de pièce par donnée scannée.

### À finaliser avant un déploiement réel

- Connecter un prestataire de paiement : le paiement actuel est uniquement simulé.
- Mettre en place les notifications push et un processus de déploiement/validation en production.
- Remplacer les mots de passe partagés de démonstration décrits ci-dessus par une procédure individuelle et sécurisée.
- Finaliser l'intégration de l'export PDF dans les parcours de l'application et compléter les tests automatisés.
- Les fonctions avancées d'OCR, de diagnostic assisté par IA et de fonctionnement hors connexion ne font pas partie des parcours actuellement exposés.

---
