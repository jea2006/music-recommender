const express = require("express");
const router = express.Router();
const helper = require("../helper");
const recommendationsService = require("../services/recommendations");

// Envoie une recommandation de morceau à un autre utilisateur (par username).
router.post("/", helper.verifyToken, async (req, res, next) => {
  try {
    const { toUsername, name, artist, url, image } = req.body;
    await recommendationsService.sendRecommendation(req.user.id, toUsername, { name, artist, url, image });
    res.json({ message: "Recommandation envoyée." });
  } catch (err) {
    next(err);
  }
});

// Liste les recommandations reçues par l'utilisateur connecté.
router.get("/received", helper.verifyToken, async (req, res, next) => {
  try {
    const recommendations = await recommendationsService.listReceived(req.user.id);
    res.json(recommendations);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
