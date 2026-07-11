const jwt = require("jsonwebtoken");
const config = require("./config");

// Normalise le résultat d'une requête DB/API : évite de propager null/undefined
// et garantit qu'on manipule toujours un tableau côté appelant.
function emptyOrRows(rows) {
  if (!rows) {
    return [];
  }
  return rows;
}

// Génère le JWT renvoyé au login, valable 24h, contenant l'id et le username.
function generateToken(user) {
  const payload = {
    id: user.id,
    username: user.username,
  };

  return jwt.sign(payload, config.jwtSecret, { expiresIn: "24h" });
}

// Middleware Express : protège une route en exigeant un header
// "Authorization: Bearer <token>" valide. Injecte l'utilisateur décodé
// dans req.user pour les handlers suivants.
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token manquant." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token invalide ou expiré." });
  }
}

module.exports = {
  emptyOrRows,
  generateToken,
  verifyToken,
};
