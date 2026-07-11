const express = require("express");
const cors = require("cors");
const config = require("./config");

const usersRouter = require("./routes/users");
const musicRouter = require("./routes/music");
const playlistsRouter = require("./routes/playlists");
const recommendationsRouter = require("./routes/recommendations");

const app = express();

// Autorise les appels cross-origin depuis n'importe quelle origine.
const corsOptions = {
  origin: "*",
  credentials: true,
  optionSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json()); // parse les body JSON (POST /users/register, /users/login)
app.use(express.urlencoded({ extended: true }));

// API : gestion des comptes utilisateurs (inscription/connexion)
app.use("/users", usersRouter);
// API : recherche de morceaux par genre (nécessite un token JWT)
app.use("/music", musicRouter);
// API : playlists (création depuis une recherche, ajout/suppression manuelle, likes)
app.use("/playlists", playlistsRouter);
// API : recommandations de morceaux envoyées entre utilisateurs
app.use("/recommendations", recommendationsRouter);

// Sert le frontend statique (public/index.html, css, js)
app.use(express.static("public"));

// Middleware d'erreur global : toute erreur passée à next(err) dans les routes/services
// atterrit ici et est renvoyée au client sous forme JSON avec le bon code HTTP.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.statusCode || 500).json({ message: err.message });
});

app.listen(config.port, () => {
  console.log(`Serveur démarré sur le port ${config.port}`);
});
