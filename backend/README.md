# Campus Event Manager — Backend

Ce livrable présente la partie backend de la plateforme d'événements du campus.

Toutes les routes sont préfixées par **`/api`**. Le contrat d'API fait foi : [`docs/api/README.md`](../docs/api/README.md).

---

## Démarrer

Prérequis : Node.js 24, Docker. Le fichier `.env` est **à la racine du dépôt** (copie de `.env.example`), partagé avec Docker Compose.

**En développement** (rechargement automatique) :

```bash
docker compose up -d db          # depuis la racine : MySQL seul
cd backend
npm install
npm run migration:run            # crée / met à jour les tables
npm run seed                     # optionnel : données de démo
npm run start:dev                # http://localhost:3000/api
```

**Avec Docker** (base + backend + frontend, migrations appliquées au démarrage) :

```bash
docker compose up --build        # depuis la racine
```

API directe : http://localhost:3000/api · via nginx : http://localhost:8080/api

---

## Résumé du Contrat d'API

Pour notre contrat nous avons rédigé un **contrat d'api disponible ici** :

 * *Contrat d'API* : &rarr;[`docs/api/README.md`](../docs/api/README.md)&larr;\

Si vous souhaitez en savoir plus ou que vous voulez manipuler l'api nous vous invitons à y jeter un oeil.

### Avancement

| Route | US | Accès | État |
|---|---|---|---|
| `POST /api/auth/register` | US03 | public | ✅ |
| `POST /api/auth/login` | US04 | public | ✅ |
| `GET /api/users/me` | — | connecté (JWT) | ✅ |
| `POST /api/auth/logout` | — | connecté (JWT) | ✅ |
| `GET /api/events` | US01, US05 | public | ✅ |
| `GET /api/events/:id` | US02 | public | ✅ |
| `POST /api/events/:id/registrations` | US06 | connecté (JWT) | ✅ |
| `DELETE /api/events/:id/registrations/me` | US07 | connecté (JWT) | ✅ |
| `GET /api/users/me/registrations` | US08 | connecté (JWT) | ✅ |
| `POST /api/organizer-requests` | US09 | connecté (JWT) | ✅ |
| `GET /api/organizer-requests/me` | US09 | connecté (JWT) | ✅ |
| `GET /api/admin/organizer-requests` | US18 | ADMIN+ | ✅ |
| `PATCH /api/admin/organizer-requests/:id` | US19 | ADMIN+ | ✅ |
| `GET /api/admin/events` | US14, US17 | ADMIN+ | ✅ |
| `PATCH /api/admin/events/:id/status` | US15, US16 | ADMIN+ | ✅ |
| `POST /api/events` | US10 | ORGANIZER+ | ✅ |
| `GET /api/users/me/events` | US12 | ORGANIZER+ | ✅ |
| `GET /api/users/me/events/:id` | US13 | ORGANIZER+ | ✅ |
| `PATCH /api/events/:id` | US11, US17 | propriétaire ou ADMIN+ | ✅ |
| `POST /api/events/:id/cancel` | US11 | propriétaire ou ADMIN+ | ✅ |
| `DELETE /api/events/:id` | US11, US17 | propriétaire ou ADMIN+ | ✅ |

### `POST /api/auth/register` — créer un compte (US03)

Corps : `email` (e-mail valide, unique), `password` (8 à 72 caractères), `firstName`, `lastName` (non vides). Tout autre champ est refusé.

### Comptes de démo (`npm run seed`)

| E-mail | Rôle
|---|---|
| `membre.demo@univ-pau.fr` | MEMBER |
| `organisateur.demo@univ-pau.fr` | ORGANIZER |
| `admin.demo@univ-pau.fr` | ADMIN |

- `Mot de passe` : la valeur de `SEED_PASSWORD`. 
- Le seed crée aussi 6 événements de démo couvrant les 4 statuts.

---

## Architecture

Chaque fonctionnalité est un module Nest découpé en couches :

```
Requête HTTP → Controller (route, @Body)   → Service (règles métier)   → Repository TypeORM → MySQL
               validé par le DTO (400)        lève 409, 401…
```
---

## Scripts

| Commande | Effet |
|---|---|
| `npm run start:dev` | lance l'API avec rechargement automatique |
| `npm run build` | compile dans `dist/` |
| `npm test` | tests unitaires (Vitest), sans base de données |
| `npm run migration:generate -- src/migrations/<Nom>` | génère une migration à partir des entités |
| `npm run migration:run` | applique les migrations en attente |
| `npm run migration:revert` | annule la dernière migration |
| `npm run seed` | crée / remet à jour les données de démo (refusé si `NODE_ENV=production`) |

### Modifier le schéma

1. Modifier l'entité (`*.entity.ts`).
2. `npm run migration:generate -- src/migrations/<NomExplicite>` puis **relire le SQL généré**.
3. `npm run migration:run`.
4. Commiter l'entité **et** la migration ensemble.

Ne jamais modifier une migration déjà appliquée : en créer une nouvelle.
