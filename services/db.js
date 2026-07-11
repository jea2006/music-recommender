const mysql = require("mysql2/promise");
const config = require("../config");

// Exécute une requête SQL paramétrée (protège contre les injections SQL) :
// ouvre une connexion, exécute la requête, la ferme, et renvoie les résultats.
async function query(sql, params) {
  const connection = await mysql.createConnection(config.db);
  const [results] = await connection.execute(sql, params);
  await connection.end();
  return results;
}

module.exports = {
  query,
};
