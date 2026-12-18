# Contrat d'API — Campus Event Manager

Référence commune backend / frontend. Toute modification se décide à deux et se fait dans ces fichiers, **avant** de coder.

| Fichier | Contenu | User stories |
|---|---|---|
| [auth.md](auth.md) | inscription, connexion, déconnexion, profil | US03, US04 |
| [events.md](events.md) | consulter, rechercher, créer, modifier, annuler, valider des événements | US01, US02, US05, US10–US17 |
| [registrations.md](registrations.md) | s'inscrire, se désister, mes inscriptions à un évènement | US06–US08 |
| [organizer-requests.md](organizer-requests.md) | demander le rôle organisateur, traiter les demandes | US09, US18, US19 |
| [users.md](users.md) | gestion des rôles (bonus SuperAdmin) | US20, US21 |

## Conventions communes

- Toutes les routes commencent par `/api`. Corps en JSON.
- Route protégée : en-tête `Authorization: Bearer <accessToken>` (voir [auth.md](auth.md)).
- **Dates** : chaînes ISO 8601 en UTC dans les réponses (`"2027-04-08T12:00:00.000Z"`). En entrée, ISO 8601 **avec** décalage (`"2027-04-08T14:00:00+02:00"`). Le frontend affiche en heure de Paris.
- **Prix** : nombre ou `null` (gratuit). Indicatif, aucun paiement.
- **Places restantes** : jamais stockées, calculées (`capacity` − nombre d'inscriptions).
- `passwordHash` et `tokenVersion` n'apparaissent jamais dans une réponse.

### Rôles et accès

Chaque rôle hérite des droits du précédent : **Visiteur → MEMBER → ORGANIZER → ADMIN → SUPERADMIN**.

| Notation dans ce contrat | Qui peut appeler |
|---|---|
| *public* | tout le monde, sans jeton |
| *connecté* | tout utilisateur connecté (MEMBER et plus) |
| *ORGANIZER+* | ORGANIZER, ADMIN, SUPERADMIN |
| *ADMIN+* | ADMIN, SUPERADMIN |
| *SUPERADMIN* | SUPERADMIN uniquement |

### Codes d'erreur

Format Nest : `{ "statusCode", "message", "error" }` — `message` est une **liste** pour un 400 de validation, une **chaîne** sinon.

| Code | Sens dans ce projet |
|---|---|
| **400** | corps ou paramètre invalide (validation du DTO, champ inconnu) |
| **401** | pas de jeton, jeton invalide, expiré ou révoqué |
| **403** | connecté, mais rôle insuffisant ou ressource d'un autre utilisateur — message `"Insufficient role"` ou `"Not your event"` |
| **404** | ressource inexistante **ou invisible** pour l'appelant (ex. événement non validé vu par un visiteur) |
| **409** | requête valide mais impossible dans l'état actuel (déjà inscrit, complet, déjà traité…) |

## Objets partagés

### `EventSummary` (listes)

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

### `Event` (détail) = `EventSummary` +

```json
{
  "description": "Retour d'expérience d'un ingénieur DevOps…",
  "organizer": { "id": 2, "firstName": "Olivier", "lastName": "Organisateur" },
  "createdAt": "2026-12-01T10:00:00.000Z",
  "updatedAt": "2026-12-01T10:00:00.000Z"
}
```

## Récapitulatif des routes

| Méthode | Route | Accès | US | État |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | US03 | ✅ |
| POST | `/api/auth/login` | public | US04 | ✅ |
| POST | `/api/auth/logout` | connecté | US04 | ✅ |
| GET | `/api/users/me` | connecté | US04 | ✅ |
| GET | `/api/events` | public | US01, US05 | ✅ |
| GET | `/api/events/:id` | public | US02 | ✅ |
| POST | `/api/events/:id/registrations` | connecté | US06 | ✅ |
| DELETE | `/api/events/:id/registrations/me` | connecté | US07 | ✅ |
| GET | `/api/users/me/registrations` | connecté | US08 | ✅ |
| POST | `/api/organizer-requests` | connecté | US09 | ✅ |
| GET | `/api/organizer-requests/me` | connecté | US09 | ✅ |
| POST | `/api/events` | ORGANIZER+ | US10 | ✅ |
| GET | `/api/users/me/events` | ORGANIZER+ | US12 | ✅ |
| GET | `/api/users/me/events/:id` | ORGANIZER+ | US13 | ✅ |
| PATCH | `/api/events/:id` | propriétaire ou ADMIN+ | US11, US17 | ✅ |
| POST | `/api/events/:id/cancel` | propriétaire ou ADMIN+ | US11 | ✅ |
| DELETE | `/api/events/:id` | propriétaire ou ADMIN+ | US11, US17 | ✅ |
| GET | `/api/admin/events` | ADMIN+ | US14, US17 | ✅ |
| PATCH | `/api/admin/events/:id/status` | ADMIN+ | US15, US16 | ✅ |
| GET | `/api/admin/organizer-requests` | ADMIN+ | US18 | ✅ |
| PATCH | `/api/admin/organizer-requests/:id` | ADMIN+ | US19 | ✅ |

Bonus :

| Méthode | Route | Accès | US | État |
|---|---|---|---|---|
| GET | `/api/superadmin/users` | SUPERADMIN | US20 (bonus) | à faire |
| PATCH | `/api/superadmin/users/:id/role` | SUPERADMIN | US21 (bonus) | à faire |

## Règles métier à valider à deux

Ces choix ne sont pas tranchés par les spécifications. Ils sont appliqués dans ce contrat ; à confirmer ou corriger avant de coder.

1. **Un événement modifié par son organisateur repasse en `PENDING`** (sauf s'il est encore `PENDING`) : sinon un événement validé pourrait être entièrement changé sans contrôle. Une modification par un ADMIN ne change pas le statut.
2. **Désistement possible jusqu'au début de l'événement.** La « modalité fixée par l'organisateur » (US07) demanderait une colonne de plus : bonus.
3. **Annuler ≠ supprimer** : annuler passe le statut à `CANCELLED` (l'événement et ses inscrits restent, visibles par l'organisateur et les inscrits) ; supprimer efface l'événement et ses inscriptions.
4. **Le public ne voit que les événements `APPROVED`**. Un événement `CANCELLED` disparaît de la liste publique, mais reste dans « mes inscriptions » avec son statut.
5. **Demander à devenir organisateur ne change pas le rôle** : plutôt qu'un rôle intermédiaire « requested », la demande est enregistrée à part (table `organizer_requests`), avec sa motivation et son statut. L'utilisateur reste `MEMBER` tant qu'un admin ne l'a pas acceptée.
6. **La déconnexion ou le changement de rôle révoquent les jetons de l'utilisateur** : un jeton invalidé est refusé (401), même s'il n'a pas encore expiré.\
Après un changement de rôle, l'utilisateur doit donc se reconnecter.
