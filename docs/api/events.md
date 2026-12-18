# Contrat d'API — Événements (US01, US02, US05, US10 à US17)

Référence commune backend / frontend. Toute modification de ce contrat se décide à deux et se fait dans ce fichier.

## Généralités

- Conventions communes (préfixe `/api`, JSON, jeton, dates, rôles, codes d'erreur) : voir [README.md](README.md).
- Le public ne voit **que** les événements `APPROVED`. Un événement invisible pour l'appelant répond **404**, comme s'il n'existait pas.
- Les dates sont envoyées en ISO 8601 **avec** décalage (`"2027-04-08T14:00:00+02:00"`) et renvoyées en UTC (`"2027-04-08T12:00:00.000Z"`).
- `remainingPlaces` n'est pas stocké : il vaut `capacity` moins le nombre d'inscrits.
- `price` est indicatif (aucun paiement) : un nombre, ou `null` si l'événement est gratuit.

Cycle de vie d'un événement :

```
création (ORGANIZER+) ──▶ PENDING ──(admin)──▶ APPROVED ──(organisateur ou admin)──▶ CANCELLED
                             │
                             └──(admin)──▶ REJECTED
modification par l'organisateur d'un événement APPROVED ou REJECTED ──▶ retour à PENDING
```

### Objet `EventSummary` (renvoyé dans les listes)

```json
{
  "id": 2,
  "title": "Conférence : DevOps en entreprise",
  "location": "Campus UPPA de Anglet, amphithéâtre",
  "startAt": "2027-04-08T12:00:00.000Z",
  "endAt": "2027-04-08T14:00:00.000Z",
  "capacity": 2,
  "remainingPlaces": 1,
  "price": null,
  "status": "APPROVED"
}
```

### Objet `Event` (renvoyé dans un détail)

Tous les champs de `EventSummary`, plus :

```json
{
  "description": "Retour d'expérience d'un ingénieur DevOps sur CI/CD et monitoring.",
  "organizer": { "id": 2, "firstName": "Olivier", "lastName": "Organisateur" },
  "createdAt": "2026-12-01T10:00:00.000Z",
  "updatedAt": "2026-12-01T10:00:00.000Z"
}
```

### Format des erreurs (format Nest par défaut)

```json
{ "statusCode": 404, "message": "Event not found", "error": "Not Found" }
{ "statusCode": 409, "message": "Event is cancelled", "error": "Conflict" }
```

`message` est une **liste** pour les erreurs de validation (400) et une **chaîne** pour les autres.

## `GET /api/events` — lister et rechercher les événements (US01, US05)

Accès : *public*

Pas de corps. Paramètres de requête, tous facultatifs :

| Paramètre | Type | Règle |
|---|---|---|
| `when` | `upcoming` \| `past` | défaut `upcoming` : à venir (`startAt` ≥ maintenant, tri par date **croissante**) ; `past` : passés (tri **décroissant**) |
| `q` | string | mot-clé cherché dans le titre et la description, sans tenir compte de la casse |
| `from` | date ISO 8601 | événements qui commencent à partir de cette date |
| `to` | date ISO 8601 | événements qui commencent avant cette date |

Réponses :

Seuls les événements `APPROVED` sont renvoyés. Exemple : `GET /api/events?when=upcoming&q=devops`.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `EventSummary[]` |
| `when` inconnu ou date mal formée | **400** | `message` : liste des erreurs |
| Paramètre inconnu | **400** | `"property <paramètre> should not exist"` |

\
**Exemples de réponses :**

`Cas : Événements à venir`\
![alt text](events/list/events_list_upcoming_200.png)

`Cas : Événements passés`\
![alt text](events/list/events_list_past_200.png)

`Cas : Recherche par mot-clé (exemple : devops)`\
![alt text](events/list/events_list_search_200.png)

`Cas : Paramètre invalide`\
![alt text](events/list/events_list_invalid_param.png)

## `GET /api/events/:id` — détail d'un événement (US02)

Accès : *public*

Pas de corps.

Réponses :

| Cas | Code | Réponse |
|---|---|---|
| Événement `APPROVED` | **200** | `Event` |
| `id` non numérique | **400** | `"Validation failed (numeric string is expected)"` |
| Événement inexistant, ou pas `APPROVED` | **404** | `"Event not found"` |

\
**Exemples de réponses :**

`Cas : Événement validé`\
![alt text](events/detail/events_detail_200.png)

`Cas : Événement non validé ou inexistant`\
![alt text](events/detail/events_detail_not_found.png)

`Cas : Identifiant non numérique`\
![alt text](events/detail/events_detail_invalid_id.png)

## `POST /api/events` — créer un événement (US10)

Accès : *ORGANIZER+*

Corps :

| Champ | Type | Règle |
|---|---|---|
| `title` | string | 3 à 255 caractères |
| `description` | string | non vide, 5 000 caractères max |
| `location` | string | non vide, 255 caractères max |
| `startAt` | date ISO 8601 | dans le futur |
| `endAt` | date ISO 8601 | après `startAt` |
| `capacity` | entier | au moins 1 |
| `price` | nombre ou `null` | au moins 0, deux décimales max ; `null` ou absent = gratuit |

Réponses :

L'événement est créé en `PENDING`, avec l'appelant comme organisateur. Il n'est visible publiquement qu'après validation par un admin.

| Cas | Code | Réponse |
|---|---|---|
| Événement créé | **201** | `Event` (`status: "PENDING"`, `remainingPlaces` = `capacity`) |
| Champ manquant ou invalide, `startAt` passé, `endAt` avant `startAt` | **400** | `message` : liste des erreurs |
| Champ inconnu (ex. `status`) | **400** | `"property status should not exist"` |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle `MEMBER` | **403** | `"Insufficient role"` |

\
**Exemples de réponses :**

`Cas : Événement créé`\
![alt text](events/create/events_create_201.png)

`Cas : Dates invalides`\
![alt text](events/create/events_create_invalid_dates.png)

`Cas : Champ inconnu`\
![alt text](events/create/events_create_unknown_field.png)

`Cas : Rôle MEMBER`\
![alt text](image.png)
![alt text](events/create/events_create_insufficient_role.png)

## `GET /api/users/me/events` — mes événements et leur statut (US12)

Accès : *ORGANIZER+*

Pas de corps. Paramètre de requête facultatif :

| Paramètre | Type | Règle |
|---|---|---|
| `status` | `PENDING` \| `APPROVED` \| `REJECTED` \| `CANCELLED` | sans paramètre : tous les statuts |

Réponses :

Tri par `startAt` croissant. Chaque élément contient aussi `registrationsCount`.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `EventSummary[]` + `registrationsCount` |
| `status` inconnu | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle `MEMBER` | **403** | `"Insufficient role"` |

\
**Exemples de réponses :**

`Cas : Mes événements`\
![alt text](events/mine/events_mine_200.png)

`Cas : Filtre par statut (ex : PENDING)`\
![alt text](events/mine/events_mine_status_filter.png)

`Cas : Rôle MEMBER`\
![alt text](events/mine/events_mine_insufficient_role.png)

## `GET /api/users/me/events/:id` — détail de mon événement (US13)

Accès : *ORGANIZER+*, l'événement doit être le sien

Pas de corps.

Réponses :

L'événement est renvoyé quel que soit son statut, avec en plus :

```json
{
  "registrationsCount": 1,
  "estimatedRevenue": 0,
  "registrants": [
    { "id": 1, "firstName": "Marie", "lastName": "Membre", "registeredAt": "2026-12-10T09:00:00.000Z" }
  ]
}
```

`estimatedRevenue` = `registrationsCount` × `price` (0 si gratuit). Indicatif : aucun paiement n'est géré.

| Cas | Code | Réponse |
|---|---|---|
| Mon événement | **200** | `Event` + `registrationsCount`, `estimatedRevenue`, `registrants` |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle `MEMBER` | **403** | `"Insufficient role"` |
| Événement inexistant, ou pas le mien | **404** | `"Event not found"` |

\
**Exemples de réponses :**

`Cas : Mon événement, avec ses inscrits`\
![alt text](events/mine_detail/events_mine_detail_200.png)

`Cas : Événement d'un autre organisateur`\
![alt text](events/mine_detail/events_mine_detail_not_found.png)

## `PATCH /api/events/:id` — modifier un événement (US11, US17)

Accès : *propriétaire de l'événement* ou *ADMIN+*

Corps : un ou plusieurs champs de `POST /api/events`, avec les mêmes règles. Les champs absents ne changent pas.

Réponses :

- Un événement `CANCELLED` ne se modifie plus.
- `capacity` ne peut pas descendre sous le nombre d'inscrits.
- Modifié par son **organisateur**, un événement `APPROVED` ou `REJECTED` **repasse en `PENDING`** (nouvelle validation). Modifié par un **admin**, son statut ne change pas.

| Cas | Code | Réponse |
|---|---|---|
| Événement modifié | **200** | `Event` à jour |
| Champ invalide | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Ni propriétaire, ni admin | **403** | `"Not your event"` |
| Événement inexistant | **404** | `"Event not found"` |
| Événement annulé | **409** | `"Event is cancelled"` |
| Capacité inférieure au nombre d'inscrits | **409** | `"Capacity below current registrations"` |

\
**Exemples de réponses :**

`Cas : Modifié par l'organisateur (modification capacité et du prix)`\
![alt text](events/update/events_update_200.png)

`Cas : Ni propriétaire, ni admin`\
![alt text](events/update/events_update_not_your_event.png)

## `POST /api/events/:id/cancel` — annuler un événement (US11)

Accès : *propriétaire de l'événement* ou *ADMIN+*

Pas de corps.

Réponses :

Le statut passe à `CANCELLED`. L'événement et ses inscriptions sont conservés : les inscrits le voient « annulé » dans leurs inscriptions.

| Cas | Code | Réponse |
|---|---|---|
| Événement annulé | **200** | `Event` (`status: "CANCELLED"`) |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Ni propriétaire, ni admin | **403** | `"Not your event"` |
| Événement inexistant | **404** | `"Event not found"` |
| Déjà annulé, ou déjà commencé | **409** | `"Event cannot be cancelled"` |

\
**Exemples de réponses :**

`Cas : Événement annulé`\
![alt text](events/cancel/events_cancel_200.png)

`Cas : Déjà annulé ou commencé`\
![alt text](events/cancel/events_cancel_cannot_cancel.png)

## `DELETE /api/events/:id` — supprimer un événement (US11, US17)

Accès : *propriétaire de l'événement* ou *ADMIN+*

Pas de corps.

Réponses :

Supprime l'événement **et toutes ses inscriptions** (cascade).

| Cas | Code | Réponse |
|---|---|---|
| Événement supprimé | **204** | pas de corps |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Ni propriétaire, ni admin | **403** | `"Not your event"` |
| Événement inexistant | **404** | `"Event not found"` |

\
**Exemples de réponses :**

`Cas : Événement supprimé`\
![alt text](events/delete/events_delete_204.png)

`Cas : Ni propriétaire, ni admin`\
![alt text](events/delete/events_delete_not_your_event.png)

## `GET /api/admin/events` — tous les événements, file de validation (US14, US17)

Accès : *ADMIN+*

Pas de corps. Paramètre de requête facultatif :

| Paramètre | Type | Règle |
|---|---|---|
| `status` | `PENDING` \| `APPROVED` \| `REJECTED` \| `CANCELLED` | défaut `PENDING` |

Réponses :

Tri par `createdAt` **croissant** : les plus anciens d'abord. Chaque élément contient aussi `organizer` et `createdAt`.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `EventSummary[]` + `organizer`, `createdAt` |
| `status` inconnu | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |

## `PATCH /api/admin/events/:id/status` — valider ou refuser un événement (US15, US16)

Accès : *ADMIN+*

Corps :

| Champ | Type | Règle |
|---|---|---|
| `status` | string | `APPROVED` (visible publiquement) ou `REJECTED` (reste invisible) |

Réponses :

Seul un événement `PENDING` peut être validé ou refusé. La modification et la suppression par un admin (US17) passent par `PATCH /api/events/:id` et `DELETE /api/events/:id`.

| Cas | Code | Réponse |
|---|---|---|
| Statut changé | **200** | `Event` à jour |
| `status` manquant ou autre que `APPROVED` / `REJECTED` | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |
| Événement inexistant | **404** | `"Event not found"` |
| Événement pas `PENDING` | **409** | `"Event is not pending"` |
