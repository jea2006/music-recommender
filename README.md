# Music Recommender

Application web de recommandation musicale : inscription/connexion utilisateur avec authentification JWT, puis recherche de morceaux par genre via l'API Last.fm.

Projet réalisé dans le cadre du cours de perfectionnement **Back & API**.

## Stack technique

- **Backend** : Node.js, Express
- **Base de données** : MySQL (via `mysql2`)
- **Authentification** : bcrypt (hash des mots de passe), JSON Web Token (JWT)
- **API externe** : [Last.fm](https://www.last.fm/api) (méthode `tag.gettoptracks`)
- **Frontend** : HTML/CSS/JS vanilla, servi en statique par Express

## Structure du projet

```
music-recommender/
├── index.js              # Point d'entrée : config Express, CORS, routes, static, gestion d'erreurs
├── config.js              # Centralise la configuration lue depuis .env
├── helper.js               # Fonctions utilitaires (emptyOrRows, generateToken, verifyToken)
├── dbCreate.js              # Script de migration : crée la base de données
├── tableCreate.js            # Script de migration : crée la table "users"
├── routes/
│   ├── users.js            # POST /users/register, POST /users/login
│   └── music.js            # GET /music/search (protégée par JWT)
├── services/
│   ├── db.js              # Fonction générique query(sql, params) vers MySQL
│   ├── users.js             # Logique métier inscription/connexion
│   └── lastfm.js            # Appel à l'API Last.fm
└── public/
    ├── index.html            # Page unique (auth + recherche)
    ├── css/style.css          # Styles
    └── js/app.js             # Appels fetch() vers l'API back
```

## Installation

```bash
npm install
```

## Configuration

Copier `.env.example` en `.env` et renseigner les valeurs :

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=music_recommender
PORT=3000
JWT_SECRET=your_jwt_secret_here
LASTFM_API_KEY=your_lastfm_api_key_here
LASTFM_API_URL=http://ws.audioscrobbler.com/2.0/
```

La clé Last.fm s'obtient gratuitement sur [last.fm/api/account/create](https://www.last.fm/api/account/create).

## Migrations de la base de données

À exécuter une seule fois, dans cet ordre :

```bash
npm run db:create   # crée la base de données si elle n'existe pas
npm run db:tables    # crée la table "users" si elle n'existe pas
```

## Lancement

```bash
npm start
```

Le serveur démarre sur le port défini par `PORT` (par défaut `http://localhost:3000`).

## Fonctionnement

1. L'utilisateur s'inscrit (`POST /users/register`) puis se connecte (`POST /users/login`), ce qui renvoie un token JWT stocké côté client dans `localStorage`.
2. L'utilisateur choisit un genre musical (Rock, Jazz, Pop, Hip-hop, Electronic, Classical, Reggae).
3. Le front appelle `GET /music/search?genre=...` avec le token en header `Authorization: Bearer <token>`.
4. Le backend interroge l'API Last.fm avec la clé API (gardée côté serveur, jamais exposée au client) et renvoie la liste des morceaux les plus populaires du genre.
