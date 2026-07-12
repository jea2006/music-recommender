const db = require("./db");
const helper = require("../helper");
const lastfmService = require("./lastfm");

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

// Renvoie les morceaux d'un ensemble de playlists, avec le nombre de likes
// et si l'utilisateur "viewerId" a lui-même liké chaque morceau.
async function getTracksForPlaylists(playlistIds, viewerId) {
  if (playlistIds.length === 0) {
    return [];
  }

  // mysql2 n'expanse pas un tableau dans IN (?) avec des requêtes préparées
  // (execute) : on génère donc un "?" par id.
  const placeholders = playlistIds.map(() => "?").join(", ");

  return db.query(
    `SELECT pt.id, pt.playlist_id, pt.name, pt.artist, pt.url, pt.listeners, pt.image, pt.added_at,
            COUNT(tl.id) AS likesCount,
            MAX(CASE WHEN tl.user_id = ? THEN 1 ELSE 0 END) AS likedByMe
     FROM playlist_tracks pt
     LEFT JOIN track_likes tl ON tl.playlist_track_id = pt.id
     WHERE pt.playlist_id IN (${placeholders})
     GROUP BY pt.id
     ORDER BY pt.added_at ASC`,
    [viewerId, ...playlistIds]
  );
}

// Regroupe une liste de playlists et de morceaux (par playlist_id) en un
// tableau de playlists contenant chacune leur propre liste "tracks".
function attachTracksToPlaylists(playlists, tracks) {
  return playlists.map((playlist) => ({
    ...playlist,
    tracks: tracks
      .filter((track) => track.playlist_id === playlist.id)
      .map((track) => ({
        ...track,
        likedByMe: Boolean(track.likedByMe),
      })),
  }));
}

// Crée une playlist à partir d'une recherche par genre : interroge Last.fm
// côté serveur (la clé API n'est jamais exposée au client) et sauvegarde
// les morceaux retournés dans la nouvelle playlist.
async function createPlaylist(userId, genre, name) {
  const tracks = await lastfmService.getTracksByGenre(genre);

  const result = await db.query(
    "INSERT INTO playlists (user_id, name, genre) VALUES (?, ?, ?)",
    [userId, name || genre, genre]
  );

  const playlistId = result.insertId;

  for (const track of tracks) {
    await db.query(
      "INSERT INTO playlist_tracks (playlist_id, name, artist, url, listeners, image) VALUES (?, ?, ?, ?, ?, ?)",
      [playlistId, track.name, track.artist, track.url, track.listeners, track.image]
    );
  }

  return listOwnPlaylists(userId, playlistId);
}

// Liste les playlists de l'utilisateur connecté. Si playlistId est fourni,
// ne renvoie que cette playlist (utilisé juste après sa création).
async function listOwnPlaylists(userId, playlistId) {
  const playlists = helper.emptyOrRows(
    playlistId
      ? await db.query("SELECT * FROM playlists WHERE user_id = ? AND id = ?", [userId, playlistId])
      : await db.query("SELECT * FROM playlists WHERE user_id = ? ORDER BY created_at DESC", [userId])
  );

  const tracks = await getTracksForPlaylists(playlists.map((p) => p.id), userId);
  return attachTracksToPlaylists(playlists, tracks);
}

// Liste les playlists d'un autre utilisateur (par username), pour pouvoir
// les consulter et liker ses morceaux.
async function listPlaylistsByUsername(username, viewerId) {
  const ownerId = await findUserIdByUsername(username);

  const playlists = helper.emptyOrRows(
    await db.query("SELECT * FROM playlists WHERE user_id = ? ORDER BY created_at DESC", [ownerId])
  );

  const tracks = await getTracksForPlaylists(playlists.map((p) => p.id), viewerId);
  return attachTracksToPlaylists(playlists, tracks);
}

// Vérifie qu'une playlist appartient bien à userId, sinon lève une 404.
async function assertOwnsPlaylist(userId, playlistId) {
  const rows = helper.emptyOrRows(
    await db.query("SELECT id FROM playlists WHERE id = ? AND user_id = ?", [playlistId, userId])
  );

  if (rows.length === 0) {
    const error = new Error("Playlist introuvable.");
    error.statusCode = 404;
    throw error;
  }
}

// Ajoute manuellement un morceau à une de ses propres playlists.
async function addTrackToPlaylist(userId, playlistId, track) {
  await assertOwnsPlaylist(userId, playlistId);

  await db.query(
    "INSERT INTO playlist_tracks (playlist_id, name, artist, url, listeners, image) VALUES (?, ?, ?, ?, ?, ?)",
    [playlistId, track.name, track.artist, track.url || null, track.listeners || null, track.image || null]
  );

  return listOwnPlaylists(userId, playlistId);
}

// Retire un morceau d'une de ses propres playlists.
async function removeTrackFromPlaylist(userId, playlistId, trackId) {
  await assertOwnsPlaylist(userId, playlistId);

  await db.query("DELETE FROM playlist_tracks WHERE id = ? AND playlist_id = ?", [trackId, playlistId]);

  return listOwnPlaylists(userId, playlistId);
}

module.exports = {
  createPlaylist,
  listOwnPlaylists,
  listPlaylistsByUsername,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
};
