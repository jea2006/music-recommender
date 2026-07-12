const express = require("express");
const router = express.Router();
const helper = require("../helper");
const playlistsService = require("../services/playlists");
const likesService = require("../services/likes");

// Crée une playlist à partir d'une recherche par genre.
router.post("/", helper.verifyToken, async (req, res, next) => {
  try {
    const { genre, name } = req.body;
    const playlists = await playlistsService.createPlaylist(req.user.id, genre, name);
    res.json(playlists[0]);
  } catch (err) {
    next(err);
  }
});

// Liste les playlists de l'utilisateur connecté.
router.get("/", helper.verifyToken, async (req, res, next) => {
  try {
    const playlists = await playlistsService.listOwnPlaylists(req.user.id);
    res.json(playlists);
  } catch (err) {
    next(err);
  }
});

// Liste les playlists d'un autre utilisateur, pour les consulter/liker.
router.get("/user/:username", helper.verifyToken, async (req, res, next) => {
  try {
    const playlists = await playlistsService.listPlaylistsByUsername(req.params.username, req.user.id);
    res.json(playlists);
  } catch (err) {
    next(err);
  }
});

// Ajoute manuellement un morceau à une de ses propres playlists.
router.post("/:id/tracks", helper.verifyToken, async (req, res, next) => {
  try {
    const { name, artist, url, listeners, image } = req.body;
    const playlists = await playlistsService.addTrackToPlaylist(req.user.id, req.params.id, {
      name,
      artist,
      url,
      listeners,
      image,
    });
    res.json(playlists[0]);
  } catch (err) {
    next(err);
  }
});

// Retire un morceau d'une de ses propres playlists.
router.delete("/:id/tracks/:trackId", helper.verifyToken, async (req, res, next) => {
  try {
    const playlists = await playlistsService.removeTrackFromPlaylist(
      req.user.id,
      req.params.id,
      req.params.trackId
    );
    res.json(playlists[0]);
  } catch (err) {
    next(err);
  }
});

// Like le morceau d'une playlist (la sienne ou celle d'un autre utilisateur).
router.post("/:id/tracks/:trackId/like", helper.verifyToken, async (req, res, next) => {
  try {
    await likesService.likeTrack(req.user.id, req.params.trackId);
    res.json({ message: "Morceau liké." });
  } catch (err) {
    next(err);
  }
});

// Retire son like d'un morceau.
router.delete("/:id/tracks/:trackId/like", helper.verifyToken, async (req, res, next) => {
  try {
    await likesService.unlikeTrack(req.user.id, req.params.trackId);
    res.json({ message: "Like retiré." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
