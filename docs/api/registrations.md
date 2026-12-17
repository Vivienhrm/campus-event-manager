# Contrat d'API — Inscriptions aux événements (US06, US07, US08)

Référence commune backend / frontend. Toute modification de ce contrat se décide à deux et se fait dans ce fichier.

## Généralités

- Conventions communes (préfixe `/api`, JSON, jeton, dates, rôles, codes d'erreur) : voir [README.md](README.md).
- Toutes les routes sont réservées aux utilisateurs **connectés** (MEMBER et plus).
- On s'inscrit toujours **pour soi-même** : l'identité vient du jeton, jamais du corps de la requête.
- Un utilisateur ne peut être inscrit qu'**une fois** au même événement.
- Les places restantes ne sont pas stockées : une inscription les diminue de 1, un désistement les augmente de 1.

### Objet `Registration` (renvoyé par l'API)

```json
{
  "id": 12,
  "registeredAt": "2026-12-10T09:00:00.000Z",
  "event": {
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
}
```

`event` est un `EventSummary` (voir [events.md](events.md)).

### Format des erreurs (format Nest par défaut)

```json
{ "statusCode": 409, "message": "Event is full", "error": "Conflict" }
```

## `POST /api/events/:id/registrations` — m'inscrire à un événement (US06)

Accès : *connecté*

Pas de corps.

Réponses :

L'inscription est refusée si l'événement n'est pas validé, a déjà commencé, est complet, ou si l'utilisateur est déjà inscrit. Deux inscriptions simultanées à la dernière place ne réussissent pas toutes les deux : la capacité est vérifiée et l'inscription enregistrée dans une même transaction.

| Cas | Code | Réponse |
|---|---|---|
| Inscription réussie | **201** | `Registration` (`remainingPlaces` diminué de 1) |
| `id` non numérique | **400** | `"Validation failed (numeric string is expected)"` |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Événement inexistant, ou pas `APPROVED` | **404** | `"Event not found"` |
| Déjà inscrit | **409** | `"Already registered"` |
| Événement complet | **409** | `"Event is full"` |
| Événement déjà commencé ou passé | **409** | `"Event has already started"` |

\
**Exemples de réponses :**

`Cas : Inscription réussie`\
![alt text](registrations/register/registrations_register_201.png)

`Cas : Déjà inscrit`\
![alt text](registrations/register/registrations_register_already_registered.png)

`Cas : Événement déjà commencé ou passé`\
![alt text](registrations/register/registrations_register_started.png)

`Cas : Événement non validé ou inexistant`\
![alt text](registrations/register/registrations_register_not_found.png)

`Cas : Sans jeton`\
![alt text](registrations/register/registrations_register_missing_token.png)

## `DELETE /api/events/:id/registrations/me` — me désister d'un événement (US07)

Accès : *connecté*

Pas de corps.

Réponses :

Le désistement est possible jusqu'au début de l'événement.

| Cas | Code | Réponse |
|---|---|---|
| Désistement réussi | **204** | pas de corps (`remainingPlaces` augmente de 1) |
| `id` non numérique | **400** | `"Validation failed (numeric string is expected)"` |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |
| Pas inscrit à cet événement | **404** | `"Registration not found"` |
| Événement déjà commencé ou passé | **409** | `"Event has already started"` |

\
**Exemples de réponses :**

`Cas : Désistement réussi`\
![alt text](registrations/unregister/registrations_unregister_204.png)

`Cas : Pas inscrit à cet événement`\
![alt text](registrations/unregister/registrations_unregister_not_found.png)


`Cas : Sans jeton`\
![alt text](registrations/unregister/registrations_unregister_missing_token.png)

## `GET /api/users/me/registrations` — mes inscriptions (US08)

Accès : *connecté*

Pas de corps. Paramètre de requête facultatif :

| Paramètre | Type | Règle |
|---|---|---|
| `when` | `upcoming` \| `past` | défaut `upcoming` ; même tri que `GET /api/events` |

Réponses :

La liste contient aussi les événements **annulés** après l'inscription, avec leur statut, pour que l'utilisateur en soit informé.

| Cas | Code | Réponse |
|---|---|---|
| Liste (éventuellement vide) | **200** | `Registration[]` |
| `when` inconnu | **400** | `message` : liste des erreurs |
| Pas de jeton, ou jeton invalide | **401** | `"Missing token"` / `"Invalid or expired token"` |

\
**Exemples de réponses :**

`Cas : Inscriptions à venir`\
![alt text](registrations/mine/registrations_mine_upcoming.png)

`Cas : when inconnu`\
![alt text](registrations/mine/registrations_mine_bad_when.png)

`Cas : Sans jeton`\
![alt text](registrations/mine/registrations_mine_missing_token.png)
