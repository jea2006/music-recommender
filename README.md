# Music Recommender

Application web de recommandation musicale : inscription/connexion utilisateur avec authentification JWT, recherche aléatoire de morceaux par genre via l'API Last.fm, playlists personnelles, likes et recommandations de morceaux entre utilisateurs.

Projet réalisé dans le cadre du cours de perfectionnement **Back & API**.

## Stack technique

- **Backend** : Node.js, Express
- **Base de données** : MySQL (via `mysql2`)
- **Authentification** : bcrypt (hash des mots de passe), JSON Web Token (JWT)
- **API externe** : [Last.fm](https://www.last.fm/api) (méthode `tag.gettoptracks`, échantillon aléatoire tiré d'un pool de morceaux)
- **Frontend** : HTML/CSS/JS vanilla, servi en statique par Express

## Structure du projet

```
music-recommender/
├── index.js                    # Point d'entrée : config Express, CORS, routes, static, gestion d'erreurs
├── config.js                    # Centralise la configuration lue depuis .env
├── helper.js                     # Fonctions utilitaires (emptyOrRows, generateToken, verifyToken)
├── dbCreate.js                    # Script de migration : crée la base de données
├── tableCreate.js                  # Script de migration : crée les tables (users, playlists, playlist_tracks, track_likes, recommendations)
├── routes/
│   ├── users.js                  # POST /users/register, POST /users/login, GET /users (annuaire)
│   ├── music.js                   # GET /music/search (protégée par JWT)
│   ├── playlists.js                # CRUD playlists + likes (protégée par JWT)
│   └── recommendations.js           # Envoi/réception de recommandations (protégée par JWT)
├── services/
│   ├── db.js                     # Fonction générique query(sql, params) vers MySQL
│   ├── users.js                    # Logique métier inscription/connexion
│   ├── lastfm.js                    # Appel à l'API Last.fm + tirage aléatoire
│   ├── playlists.js                 # Logique métier playlists
│   ├── likes.js                     # Logique métier likes
│   └── recommendations.js            # Logique métier recommandations
└── public/
    ├── index.html                  # Onboarding, auth, app (navigation par onglets), compte
    ├── css/style.css                # Styles (direction "Vibrant SaaS moderne")
    └── js/app.js                   # Appels fetch() vers l'API back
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
npm run db:tables    # crée les tables si elles n'existent pas
```

`tableCreate.js` crée 5 tables : `users`, `playlists`, `playlist_tracks`, `track_likes`, `recommendations`.

## Lancement

```bash
npm start
```

Le serveur démarre sur le port défini par `PORT` (par défaut `http://localhost:3000`).

## Fonctionnement

1. L'utilisateur arrive sur un écran d'onboarding, puis s'inscrit (`POST /users/register`) et se connecte (`POST /users/login`), ce qui renvoie un token JWT stocké côté client dans `localStorage`.
2. Dans l'onglet **Rechercher**, l'utilisateur choisit un genre musical (Rock, Jazz, Pop, Hip-hop, Electronic, Classical, Reggae). Le front appelle `GET /music/search?genre=...` ; le backend interroge Last.fm avec la clé API (gardée côté serveur) et renvoie 20 morceaux tirés au hasard parmi les 200 les plus populaires du genre, affichés en grille. Chaque morceau affiche sa pochette Last.fm si elle existe, sinon un visuel généré (Last.fm ne fournit quasiment plus de vraies pochettes depuis 2019).
3. Depuis un résultat de recherche, l'utilisateur peut **enregistrer la recherche comme playlist** (`POST /playlists`) ou **recommander un morceau** à un autre utilisateur par son pseudo (`POST /recommendations`).
4. Dans l'onglet **Mes playlists**, l'utilisateur gère ses playlists : ajout/suppression manuelle de morceaux.
5. Dans l'onglet **Découvrir**, l'utilisateur parcourt un annuaire de tous les autres utilisateurs (`GET /users`) ou recherche un pseudo précis, consulte ses playlists et peut liker/déliker chacun de ses morceaux (icône cœur).
6. Dans l'onglet **Reçues**, l'utilisateur voit le fil des recommandations que d'autres utilisateurs lui ont envoyées.
7. La page **Compte** (accessible via l'avatar) affiche le profil et permet de se déconnecter.
