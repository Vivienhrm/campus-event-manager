# Campus Event Manager

> Projet réalisé dans le cadre du module A3 DevOps

> Master informatique - Université de Pau et des Pays de l'Adour (UPPA)

> Réalisé par : 
 >**[Vivien Herrmann](https://github.com/Vivienhrm)** (backend, base de données, Docker) 
 > et **[Ferdinand Guicheteau](https://github.com/ferdinandguicheteau)** (frontend)

![Node.js](https://img.shields.io/badge/Node.js_24-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Vue](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_8.4-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

Campus Event Manager est une plateforme web universitaire qui centralise les événements du campus. Elle distingue quatre types d'utilisateurs. Les **visiteurs** peuvent consulter et rechercher des événements, tandis que les **membres** peuvent également s'y inscrire. Les **organisateurs** assurent la création et la gestion des événements ainsi que le suivi des participants. Enfin, les **administrateurs** traitent les demandes d'accès au rôle d'organisateur et valident les événements avant leur publication.

## Documentation

Notre projet dispose de 3 documentation README pour aider à comprendre sa structure, sa constructionn et sa reproduction.
| Document | Contenu |
|---|---|
| [Backend](backend/README.md) | API Nest.js : démarrage, avancement des routes, comptes de démo, migrations, scripts |
| [Frontend](frontend/README.md) | application Vue.js : installation, lancement, tests |
| [Contrat d'API](docs/api/README.md) | conventions, rôles, codes d'erreur et détail de chaque route, avec exemples de réponses |

## Fonctionnalités principales

- **Consultation** : liste des événements à venir ou passés, recherche par mot-clé et par dates, détail d'un événement avec ses places restantes.
- **Compte** : inscription, connexion par jeton JWT (mot de passe haché avec bcrypt), déconnexion qui révoque le jeton.
- **Inscriptions** : s'inscrire à un événement (jamais au-delà de la capacité, même avec des inscriptions simultanées), se désister, voir ses inscriptions.
- **Organisateurs** : demande pour devenir organisateur ; création, modification, annulation et suppression de ses événements ; liste des inscrits et recette estimée.
- **Administration** : validation ou refus des événements avant publication, traitement des demandes d'organisateur, modification ou suppression de tout événement.
- **Rôles** : `MEMBER` → `ORGANIZER` → `ADMIN` → `SUPERADMIN` <sub>(à venir)</sub>, chaque rôle héritant des droits du précédent.

Les fonctionnalités sont découpées en user stories US01 à US21 ; leur état est suivi dans le [README du backend](backend/README.md#avancement) et le [contrat d'API](docs/api/README.md).

## Architecture

L'application tourne dans trois conteneurs Docker, décrits dans [`docker-compose.yml`](docker-compose.yml) :

| Conteneur | Rôle | Port |
|---|---|---|
| `frontend` | nginx sert l'application Vue.js compilée et relaie `/api/*` vers le backend | 8080 |
| `backend` | API REST Nest.js (TypeORM) ; applique les migrations au démarrage | 3000 |
| `db` | MySQL 8.4, données conservées dans le volume `db_data` | `DB_PORT` |

Le navigateur ne parle qu'à nginx : les pages et l'API ont la même origine, il n'y a donc pas de CORS à gérer.

## Pré-requis

- **Docker** avec Docker Compose
- **Node.js 24** pour le développement en local, sans Docker

## Installation et démarrage

1. **Cloner le projet**

```bash
git clone https://github.com/Vivienhrm/campus-event-manager.git
cd campus-event-manager
```

2. **Configuration**

Copiez `.env.example` en `.env`, puis complétez les mots de passe MySQL et `JWT_SECRET` (une longue chaîne aléatoire). Le fichier `.env` ne doit jamais être commité.

```bash
cp .env.example .env
```

3. *Option A :* **Lancer toute l'application avec Docker**

```bash
docker compose up --build
```

*Le backend attend que MySQL soit prêt, applique les migrations, puis démarre l'API.*

4. *Option B :* **Développement en local (base de données seule dans Docker)**

*Il est également possible de lancer uniquement la base de données avec docker et exécuter le backend et le frontend en local, avec rechargement automatique à chaque modification.*

```bash
docker compose up -d db                          # MySQL seul
cd backend && npm install && npm run start:dev   # API sur http://localhost:3000/api
```

*Dans un autre terminal :*
```bash
cd frontend && npm install && npm run dev        # application Vite (dans un autre terminal)
```

## Données de démonstration

```bash
cd backend
npm install
npm run seed
```

Le seed crée des événements de démo couvrant les quatre statuts et trois comptes, dont le mot de passe est la valeur de `SEED_PASSWORD` dans le `.env` (`campus-demo` si elle n'est pas définie) :

| E-mail | Rôle |
|---|---|
| `membre.demo@univ-pau.fr` | MEMBER |
| `organisateur.demo@univ-pau.fr` | ORGANIZER |
| `admin.demo@univ-pau.fr` | ADMIN |

## Organisation du dépôt

```
campus-event-manager/
├── backend/             # API Nest.js, migrations et seeds dans src/
├── frontend/            # application Vue.js et configuration nginx
├── docs/api/            # contrat d'API et captures des réponses
├── docker-compose.yml
└── .env.example
```

## Accès

- **Application** : `http://localhost:8080`
- **API via nginx** : `http://localhost:8080/api`
- **API directe** : `http://localhost:3000/api`\
(par exemple `http://localhost:3000/api/events`)

