const bcrypt = require("bcrypt");
const db = require("./db");
const helper = require("../helper");

const SALT_ROUNDS = 10;

// Crée un nouvel utilisateur : refuse les usernames déjà pris et stocke
// uniquement le hash bcrypt du mot de passe (jamais le mot de passe en clair).
async function register(username, password) {
  const existingRows = helper.emptyOrRows(
    await db.query("SELECT id FROM users WHERE username = ?", [username])
  );

  if (existingRows.length > 0) {
    const error = new Error("Ce nom d'utilisateur est déjà pris.");
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await db.query(
    "INSERT INTO users (username, password) VALUES (?, ?)",
    [username, hashedPassword]
  );

  return {
    id: result.insertId,
    username,
  };
}

// Vérifie les identifiants (comparaison du hash bcrypt) et, si valides,
// renvoie un token JWT que le frontend réutilisera pour les routes protégées.
async function login(username, password) {
  const rows = helper.emptyOrRows(
    await db.query("SELECT * FROM users WHERE username = ?", [username])
  );

  const user = rows[0];

  if (!user) {
    const error = new Error("Identifiants invalides.");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    const error = new Error("Identifiants invalides.");
    error.statusCode = 401;
    throw error;
  }

  const token = helper.generateToken(user);

  return { token };
}

// Liste les pseudos des autres utilisateurs (annuaire), pour permettre de
// parcourir la plateforme sans connaître un username à l'avance.
async function listUsernames(excludeUserId) {
  const rows = helper.emptyOrRows(
    await db.query("SELECT username FROM users WHERE id != ? ORDER BY username ASC", [excludeUserId])
  );

  return rows.map((row) => row.username);
}

module.exports = {
  register,
  login,
  listUsernames,
};
