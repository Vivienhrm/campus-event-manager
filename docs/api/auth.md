# Contrat d'API — Authentification (US03, US04)

Référence commune backend / frontend. Toute modification de ce contrat se décide à deux et se fait dans ce fichier.

## Généralités

- Toutes les routes commencent par `/api`.
- Corps des requêtes et des réponses en JSON (`Content-Type: application/json`).
- Une route protégée exige l'en-tête `Authorization: Bearer <accessToken>`.
- `passwordHash` n'apparaît jamais dans une réponse.
- `role` vaut `MEMBER`, `ORGANIZER`, `ADMIN` ou `SUPERADMIN`. Un nouveau compte est `MEMBER`.
- La déconnexion se fait côté frontend uniquement : le jeton est supprimé du navigateur. Il n'y a pas de route `logout`.

### Objet `User` (renvoyé par l'API)

```json
{
  "id": 1,
  "email": "marie@univ-pau.fr",
  "firstName": "Marie",
  "lastName": "Dupont",
  "role": "MEMBER"
}
```

### Format des erreurs (format Nest par défaut)

```json
{ "statusCode": 400, "message": ["password must be longer than or equal to 8 characters"], "error": "Bad Request" }
{ "statusCode": 409, "message": "Email already in use", "error": "Conflict" }
```

`message` est une **liste** pour les erreurs de validation (400) et une **chaîne** pour les autres. Le frontend doit gérer les deux.

## `POST /api/auth/register` — créer un compte (US03)

Accès : public.

Corps :

| Champ | Type | Règle |
|---|---|---|
| `email` | string | e-mail valide, unique |
| `password` | string | au moins 8 caractères |
| `firstName` | string | non vide |
| `lastName` | string | non vide |

Réponses :

L'inscription ne connecte pas : le frontend enchaîne avec `POST /api/auth/login`.

| Cas | Code | Réponse |
|---|---|---|
| Compte créé (e-mail mis en minuscules, rôle `MEMBER`) | **201** | `{ id, email, firstName, lastName, role }` |
| Champ manquant ou invalide | **400** | `message` : liste des erreurs |
| Champ inconnu (ex. `role`) | **400** | `"property role should not exist"` |
| E-mail déjà utilisé (quelle que soit la casse) | **409** | `"Email already in use"` |

\
**Exemples de réponses :**

`Cas : Compte créé`
![alt text](auth_201.png)

`Cas : Email déjà utilisé`
![alt text](auth_same_email.png)

`Cas : Longeur de mot de passe invalide`
![alt text](auth_invalid_password_length.png)
## `POST /api/auth/login` — se connecter (US04)

Accès : public.

Corps :

| Champ | Type | Règle |
|---|---|---|
| `email` | string | e-mail valide (la casse n'a pas d'importance) |
| `password` | string | non vide |

Réponses :

Le jeton (`accessToken`) est à stocker côté frontend et à renvoyer dans l'en-tête `Authorization: Bearer <accessToken>` sur les routes protégées. Il expire après `JWT_EXPIRES_IN` secondes (par défaut 3600, soit 1 h) : il faut alors se reconnecter. Le frontend ne le décode pas.

| Cas | Code | Réponse |
|---|---|---|
| Identifiants corrects | **200** | `{ accessToken, user: { id, email, firstName, lastName, role } }` |
| Champ manquant ou e-mail mal formé | **400** | `message` : liste des erreurs |
| Champ inconnu | **400** | `"property <champ> should not exist"` |
| Mot de passe faux | **401** | `"Invalid credentials"` |
| E-mail inconnu | **401** | `"Invalid credentials"` (même message : l'API ne révèle pas quels e-mails ont un compte) |

\
**Exemples de réponses :**

`Cas : Connexion réussie`
![alt text](auth_login_200.png)

`Cas : Mot de passe faux`
![alt text](auth_login_wrong_password.png)

`Cas : E-mail inconnu`
![alt text](auth_login_unknown_email.png)

`Cas : Champ manquant ou e-mail mal formé`
![alt text](auth_login_invalid_body.png)

## `GET /api/users/me` — mon profil

Accès : connecté (`Authorization: Bearer <accessToken>`).

| Code | Corps | Cas |
|---|---|---|
| **200** | `User` | jeton valide |
| **401** | erreur | jeton absent, invalide ou expiré |

Sur un 401, le frontend supprime le jeton et renvoie vers la page de connexion.
