const db = require("./db");
const helper = require("../helper");

// Récupère l'id d'un utilisateur à partir de son username, ou lève une 404.
async function findUserIdByUsername(username) {
  const rows = helper.emptyOrRows(
    await db.query("SELECT id FROM users WHERE username = ?", [username])
  );

  if (rows.length === 0) {
    const error = new Error("Utilisateur introuvable.");
    error.statusCode = 404;
    throw error;
  }

  return rows[0].id;
}

// Envoie une recommandation de morceau à un autre utilisateur, identifié
// par son username (pas de notion d'ami : n'importe quel username existant).
async function sendRecommendation(fromUserId, toUsername, track) {
  const toUserId = await findUserIdByUsername(toUsername);

  await db.query(
    "INSERT INTO recommendations (from_user_id, to_user_id, name, artist, url, image) VALUES (?, ?, ?, ?, ?, ?)",
    [fromUserId, toUserId, track.name, track.artist || null, track.url || null, track.image || null]
  );
}

// Liste les recommandations reçues par un utilisateur, les plus récentes
// en premier, avec le username de la personne qui l'a envoyée.
async function listReceived(userId) {
  return helper.emptyOrRows(
    await db.query(
      `SELECT r.id, r.name, r.artist, r.url, r.image, r.created_at, u.username AS fromUsername
       FROM recommendations r
       JOIN users u ON u.id = r.from_user_id
       WHERE r.to_user_id = ?
       ORDER BY r.created_at DESC`,
      [userId]
    )
  );
}

module.exports = {
  sendRecommendation,
  listReceived,
};
