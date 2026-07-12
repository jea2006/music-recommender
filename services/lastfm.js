const config = require("../config");
const helper = require("../helper");

// Nombre de morceaux tirés au hasard renvoyés à chaque recherche.
const RESULT_COUNT = 20;
// Taille du pool dans lequel piocher (Last.fm classe par popularité : sans un
// pool large, on retomberait toujours sur les mêmes morceaux en tête de liste).
const POOL_SIZE = 200;

// Last.fm ne fournit quasiment plus de vraies pochettes depuis 2019 : la
// plupart des morceaux renvoient cette icône générique grise plutôt qu'une
// absence d'image. On la filtre pour laisser le front afficher son propre
// visuel de remplacement à la place.
const GENERIC_PLACEHOLDER_HASH = "2a96cbd8b46e442fc41c2b86b821562f";
const IMAGE_SIZE_PREFERENCE = ["extralarge", "large", "medium", "small"];

// Extrait la meilleure pochette disponible dans le tableau "image" de Last.fm
// (plusieurs tailles), ou null si absente / générique.
function extractImage(track) {
  const images = Array.isArray(track.image) ? track.image : [];

  for (const size of IMAGE_SIZE_PREFERENCE) {
    const match = images.find((img) => img.size === size);
    const url = match && match["#text"];

    if (url && !url.includes(GENERIC_PLACEHOLDER_HASH)) {
      return url;
    }
  }

  return null;
}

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
      image: extractImage(track),
    }));
}

module.exports = {
  getTracksByGenre,
};
