const express = require("express");
const router = express.Router();
const helper = require("../helper");
const lastfmService = require("../services/lastfm");

// Recherche de morceaux par genre via l'API Last.fm.
// Protégée par verifyToken : il faut être connecté (JWT valide) pour l'utiliser.
router.get("/search", helper.verifyToken, async (req, res, next) => {
  try {
    const { genre } = req.query;
    const tracks = await lastfmService.getTracksByGenre(genre);
    res.json(tracks);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
