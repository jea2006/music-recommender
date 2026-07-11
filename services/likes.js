const db = require("./db");
const helper = require("../helper");

// Vérifie que le morceau de playlist existe, sinon lève une 404.
async function assertTrackExists(playlistTrackId) {
  const rows = helper.emptyOrRows(
    await db.query("SELECT id FROM playlist_tracks WHERE id = ?", [playlistTrackId])
  );

  if (rows.length === 0) {
    const error = new Error("Morceau introuvable.");
    error.statusCode = 404;
    throw error;
  }
}

// Like un morceau appartenant à une playlist (la sienne ou celle d'un autre).
async function likeTrack(userId, playlistTrackId) {
  await assertTrackExists(playlistTrackId);

  const existing = helper.emptyOrRows(
    await db.query("SELECT id FROM track_likes WHERE user_id = ? AND playlist_track_id = ?", [
      userId,
      playlistTrackId,
    ])
  );

  if (existing.length > 0) {
    const error = new Error("Morceau déjà liké.");
    error.statusCode = 409;
    throw error;
  }

  await db.query("INSERT INTO track_likes (user_id, playlist_track_id) VALUES (?, ?)", [
    userId,
    playlistTrackId,
  ]);
}

// Retire son like d'un morceau.
async function unlikeTrack(userId, playlistTrackId) {
  await db.query("DELETE FROM track_likes WHERE user_id = ? AND playlist_track_id = ?", [
    userId,
    playlistTrackId,
  ]);
}

module.exports = {
  likeTrack,
  unlikeTrack,
};
