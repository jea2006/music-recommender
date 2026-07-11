require("dotenv").config({ quiet: true });

// Centralise toute la config lue depuis le fichier .env (voir .env.example)
// pour éviter de disperser des process.env.XXX dans tout le code.
const config = {
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
  port: process.env.PORT,
  jwtSecret: process.env.JWT_SECRET,
  lastfm: {
    apiKey: process.env.LASTFM_API_KEY,
    apiUrl: process.env.LASTFM_API_URL,
  },
};

module.exports = config;
