# Campus Event Manager

Plateforme de gestion des événements du campus, projet A3 DevOps, UPPA.

## Stack

- Backend : NestJS (`/backend`)
- Frontend : Vue.js (`/frontend`)
- Base de données : MySQL, migrations et seeds dans `/db`

## Lancer en local

Prérequis : Node.js 24, Docker.

```bash
# Copier le .env.example dans un .env (Il faut compléter)
cp .env.example .env

# Démarrer le service de base de données 
docker compose up -d db

# Installer les dépendance et lancer l'application
cd backend && npm install && npm run start:dev
cd frontend && npm install && npm run dev
```
