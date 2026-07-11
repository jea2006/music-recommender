const config = require("../config");
const helper = require("../helper");

// Appelle l'API publique Last.fm (méthode tag.gettoptracks) pour récupérer
// les morceaux les plus populaires d'un genre donné, et reformate la réponse
// pour ne garder que les champs utiles au frontend (name, artist, url, listeners).
async function getTracksByGenre(genre) {
  const url = new URL(config.lastfm.apiUrl);
  url.searchParams.set("method", "tag.gettoptracks");
  url.searchParams.set("tag", genre);
  url.searchParams.set("api_key", config.lastfm.apiKey);
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  const data = await response.json();

  if (data.error) {
    const error = new Error(data.message || "Erreur Last.fm.");
    error.statusCode = 502;
    throw error;
  }

  // Last.fm renvoie un objet unique (pas un tableau) quand il n'y a qu'un seul
  // résultat : on normalise donc toujours vers un tableau avant de mapper.
  const tracks = helper.emptyOrRows(data.tracks && data.tracks.track);
  const trackList = Array.isArray(tracks) ? tracks : [tracks];

  return trackList.map((track) => ({
    name: track.name,
    artist: track.artist ? track.artist.name : null,
    url: track.url,
    listeners: track.listeners ? Number(track.listeners) : null,
  }));
}

module.exports = {
  getTracksByGenre,
};
