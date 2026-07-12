const config = require("../config");
const helper = require("../helper");

// Nombre de morceaux tirés au hasard renvoyés à chaque recherche.
const RESULT_COUNT = 20;
// Taille du pool dans lequel piocher (Last.fm classe par popularité : sans un
// pool large, on retomberait toujours sur les mêmes morceaux en tête de liste).
const POOL_SIZE = 200;

// Mélange un tableau (Fisher-Yates) sans modifier l'original.
function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

// Appelle l'API publique Last.fm (méthode tag.gettoptracks) pour récupérer un
// large pool de morceaux d'un genre donné, puis en tire un échantillon
// aléatoire (plutôt que de toujours renvoyer le même classement par popularité).
async function getTracksByGenre(genre) {
  const url = new URL(config.lastfm.apiUrl);
  url.searchParams.set("method", "tag.gettoptracks");
  url.searchParams.set("tag", genre);
  url.searchParams.set("api_key", config.lastfm.apiKey);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(POOL_SIZE));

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

  return shuffle(trackList)
    .slice(0, RESULT_COUNT)
    .map((track) => ({
      name: track.name,
      artist: track.artist ? track.artist.name : null,
      url: track.url,
      listeners: track.listeners ? Number(track.listeners) : null,
    }));
}

module.exports = {
  getTracksByGenre,
};
