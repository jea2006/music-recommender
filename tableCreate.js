// Script one-shot (npm run db:tables) : crée la table "users" si elle n'existe
// pas encore. À lancer après dbCreate.js.
const mysql = require("mysql2");
const config = require("./config");

const connection = mysql.createConnection(config.db);

connection.connect((err) => {
  if (err) {
    console.error("Erreur de connexion à la base :", err);
    process.exit(1);
  }

  console.log(`Connecté à la base "${config.db.database}"`);

  const usersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  connection.query(usersTable, (err) => {
    if (err) {
      console.error("Erreur lors de la création de la table users :", err);
      process.exit(1);
    }

    console.log('Table "users" prête.');
    connection.end();
  });
});
