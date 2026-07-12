// Script one-shot (npm run db:tables) : crée les tables si elles n'existent
// pas encore. À lancer après dbCreate.js.
const mysql = require("mysql2/promise");
const config = require("./config");

const tables = [
  {
    name: "users",
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `,
  },
  {
    name: "playlists",
    sql: `
      CREATE TABLE IF NOT EXISTS playlists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        genre VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `,
  },
  {
    name: "playlist_tracks",
    sql: `
      CREATE TABLE IF NOT EXISTS playlist_tracks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        playlist_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        artist VARCHAR(255),
        url VARCHAR(500),
        listeners INT,
        image VARCHAR(500),
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE
      )
    `,
  },
  {
    name: "track_likes",
    sql: `
      CREATE TABLE IF NOT EXISTS track_likes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        playlist_track_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_like (user_id, playlist_track_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (playlist_track_id) REFERENCES playlist_tracks(id) ON DELETE CASCADE
      )
    `,
  },
  {
    name: "recommendations",
    sql: `
      CREATE TABLE IF NOT EXISTS recommendations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        from_user_id INT NOT NULL,
        to_user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        artist VARCHAR(255),
        url VARCHAR(500),
        image VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `,
  },
];

async function main() {
  const connection = await mysql.createConnection(config.db);
  console.log(`Connecté à la base "${config.db.database}"`);

  for (const table of tables) {
    await connection.query(table.sql);
    console.log(`Table "${table.name}" prête.`);
  }

  await connection.end();
}

main().catch((err) => {
  console.error("Erreur lors de la création des tables :", err);
  process.exit(1);
});
