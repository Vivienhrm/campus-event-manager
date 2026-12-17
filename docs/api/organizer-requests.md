# Contrat d'API — Demandes pour devenir organisateur (US09, US18, US19)

Référence commune backend / frontend. Toute modification de ce contrat se décide à deux et se fait dans ce fichier.

## Généralités

- Conventions communes (préfixe `/api`, JSON, jeton, dates, rôles, codes d'erreur) : voir [README.md](README.md).
- Une demande n'est **pas** un rôle : c'est une ligne de `organizer_requests`, de statut `PENDING`, `ACCEPTED` ou `REJECTED`. L'utilisateur reste `MEMBER` tant qu'un admin n'a pas accepté.
- Une seule demande en attente à la fois. Après un refus, une nouvelle demande est possible.
- Quand une demande est acceptée, l'utilisateur passe `ORGANIZER` et ses jetons sont révoqués : il se reconnecte pour obtenir ses nouveaux droits.

### Objet `OrganizerRequest` (renvoyé par l'API)

```json
{
  "id": 4,
  "motivation": "Je préside le BDE et souhaite publier nos soirées.",
  "status": "PENDING",
  "createdAt": "2026-12-10T09:00:00.000Z",
  "reviewedAt": null
}
```

Dans les routes admin, l'objet contient en plus `user` : `{ id, email, firstName, lastName, role }`.

### Format des erreurs (format Nest par défaut)

```json
{ "statusCode": 409, "message": "A request is already pending", "error": "Conflict" }
```

## `POST /api/organizer-requests` — demander le rôle organisateur (US09)

Accès : *connecté*

Corps :

| Champ | Type | Règle |
|---|---|---|
| `motivation` | string | 20 à 1 000 caractères |

Réponses :

| Cas | Code | Réponse |
|---|---|---|
| Demande envoyée | **201** | `OrganizerRequest` (`status: "PENDING"`) |
| Motivation manquante, trop courte ou trop longue | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Déjà `ORGANIZER` ou plus | **403** | `"Already an organizer"` |
| Une demande est déjà en attente | **409** | `"A request is already pending"` |


\
**Exemples de réponses :**

`Cas : Demande envoyée`\
![alt text](organizer-requests/create/organizer_requests_create_201.png)

`Cas : Une demande est déjà en attente`\
![alt text](organizer-requests/create/organizer_requests_create_already_pending.png)

`Cas : Motivation trop courte`\
![alt text](organizer-requests/create/organizer_requests_create_bad_motivation.png)

`Cas : Déjà organisateur`\
![alt text](organizer-requests/create/organizer_requests_create_already_organizer.png)

## `GET /api/organizer-requests/me` — mes demandes (US09)

Accès : *connecté*

Pas de corps.

Réponses :

Permet au frontend d'afficher « demande en attente » ou « refusée », et de masquer le bouton tant qu'une demande est en attente. Tri de la plus récente à la plus ancienne.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `OrganizerRequest[]` |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |


\
**Exemples de réponses :**

`Cas : Liste de mes demandes`\
![alt text](organizer-requests/mine/organizer_requests_mine_200.png)

`Cas : Sans jeton`\
![alt text](organizer-requests/mine/organizer_requests_mine_missing_token.png)

## `GET /api/admin/organizer-requests` — demandes en attente (US18)

Accès : *ADMIN+*

Pas de corps. Paramètre de requête facultatif :

| Paramètre | Type | Règle |
|---|---|---|
| `status` | `PENDING` \| `ACCEPTED` \| `REJECTED` | défaut `PENDING` |

Réponses :

Tri par `createdAt` croissant : les plus anciennes d'abord.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `OrganizerRequest[]` avec `user` |
| `status` inconnu | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |


\
**Exemples de réponses :**

`Cas : Demandes en attente`\
![alt text](organizer-requests/list/organizer_requests_list_200.png)

`Cas : Rôle insuffisant`\
![alt text](organizer-requests/list/organizer_requests_list_insufficient_role.png)

## `PATCH /api/admin/organizer-requests/:id` — accepter ou refuser une demande (US19)

Accès : *ADMIN+*

Corps :

| Champ | Type | Règle |
|---|---|---|
| `decision` | string | `ACCEPTED` ou `REJECTED` |

Réponses :

`reviewedAt` est renseigné. Si `ACCEPTED`, l'utilisateur passe `ORGANIZER` et ses jetons sont révoqués. Une demande traitée n'apparaît plus dans la liste par défaut (`PENDING`).

| Cas | Code | Réponse |
|---|---|---|
| Demande traitée | **200** | `OrganizerRequest` à jour, avec `user` |
| `decision` manquante ou invalide | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Rôle insuffisant | **403** | `"Insufficient role"` |
| Demande inexistante | **404** | `"Request not found"` |
| Demande déjà traitée | **409** | `"Request already reviewed"` |
| Le demandeur est déjà `ORGANIZER` ou plus | **409** | `"User is already an organizer"` |

\
**Exemples de réponses :**

`Cas : Demande acceptée`\
![alt text](organizer-requests/review/organizer_requests_review_accepted.png)

`Cas : Demande refusée`\
![alt text](organizer-requests/review/organizer_requests_review_rejected.png)

`Cas : Demande déjà traitée`\
![alt text](organizer-requests/review/organizer_requests_review_already_reviewed.png)

`Cas : Demande inexistante`\
![alt text](organizer-requests/review/organizer_requests_review_not_found.png)
