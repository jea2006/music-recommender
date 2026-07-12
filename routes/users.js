const express = require("express");
const router = express.Router();
const helper = require("../helper");
const usersService = require("../services/users");

// Création d'un compte utilisateur (username unique + mot de passe hashé en DB).
router.post("/register", async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const user = await usersService.register(username, password);
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// Connexion : vérifie les identifiants et renvoie un token JWT à utiliser
// dans le header Authorization des routes protégées (ex: /music/search).
router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const result = await usersService.login(username, password);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Annuaire des autres utilisateurs (pour l'onglet "Découvrir" du front).
router.get("/", helper.verifyToken, async (req, res, next) => {
  try {
    const usernames = await usersService.listUsernames(req.user.id);
    res.json(usernames);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
