# Contrat d'API — Gestion des rôles (US20, US21 — bonus SuperAdmin)

Référence commune backend / frontend. Toute modification de ce contrat se décide à deux et se fait dans ce fichier.

## Généralités

- Conventions communes (préfixe `/api`, JSON, jeton, dates, rôles, codes d'erreur) : voir [README.md](README.md).
- Fonctionnalité **bonus** (F10) : le MVP fonctionne sans elle.
- Le profil de l'utilisateur connecté (`GET /api/users/me`) est décrit dans [auth.md](auth.md).
- Les comptes `SUPERADMIN` ne sont jamais listés ni modifiables par l'API, et on ne peut pas nommer de SuperAdmin par l'API.
- Un changement de rôle révoque les jetons de l'utilisateur concerné : il se reconnecte avec son nouveau rôle.

### Objet `User` (renvoyé par l'API)

Celui de [auth.md](auth.md), plus `createdAt` :

```json
{
  "id": 1,
  "email": "marie@univ-pau.fr",
  "firstName": "Marie",
  "lastName": "Dupont",
  "role": "MEMBER",
  "createdAt": "2026-12-01T10:00:00.000Z"
}
```

### Format des erreurs (format Nest par défaut)

```json
{ "statusCode": 403, "message": "Cannot change a superadmin", "error": "Forbidden" }
```

## `GET /api/superadmin/users` — voir les rôles des inscrits (US20)

Accès : *SUPERADMIN*

Pas de corps. Paramètres de requête facultatifs :

| Paramètre | Type | Règle |
|---|---|---|
| `role` | `MEMBER` \| `ORGANIZER` \| `ADMIN` | sans paramètre : tous les rôles (hors SuperAdmin) |
| `q` | string | recherche dans l'e-mail, le prénom et le nom |

Réponses :

Tri par nom, puis prénom.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `User[]` |
| `role` inconnu | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |

## `PATCH /api/superadmin/users/:id/role` — changer le rôle d'un inscrit (US21)

Accès : *SUPERADMIN*

Corps :

| Champ | Type | Règle |
|---|---|---|
| `role` | string | `MEMBER`, `ORGANIZER` ou `ADMIN` |

Réponses :

Les jetons de l'utilisateur sont révoqués. Une rétrogradation ne supprime pas ses événements.

| Cas | Code | Réponse |
|---|---|---|
| Rôle changé | **200** | `User` à jour |
| `role` manquant ou invalide (dont `SUPERADMIN`) | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |
| L'utilisateur visé est `SUPERADMIN` | **403** | `"Cannot change a superadmin"` |
| Utilisateur inexistant | **404** | `"User not found"` |
