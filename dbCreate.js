// Script one-shot (npm run db:create) : crée la base de données MySQL si elle
// n'existe pas encore. À lancer une seule fois avant tableCreate.js.
const mysql = require("mysql2");
const config = require("./config");

const connection = mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
});

connection.connect((err) => {
  if (err) {
    console.error("Erreur de connexion à MySQL :", err);
    process.exit(1);
  }

  console.log("Connecté à MySQL");

  connection.query(
    `CREATE DATABASE IF NOT EXISTS ${config.db.database}`,
    (err) => {
      if (err) {
        console.error("Erreur lors de la création de la base :", err);
        process.exit(1);
      }

      console.log(`Base de données "${config.db.database}" prête.`);
      connection.end();
    }
  );
});
