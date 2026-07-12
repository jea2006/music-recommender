const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");
const registerMessage = document.getElementById("register-message");
const loginMessage = document.getElementById("login-message");

const onboardingStartBtn = document.getElementById("onboarding-start-btn");

const searchForm = document.getElementById("search-form");
const genreSelect = document.getElementById("genre-select");
const resultsList = document.getElementById("results-list");
const searchMessage = document.getElementById("search-message");

const searchActions = document.getElementById("search-actions");
const savePlaylistBtn = document.getElementById("save-playlist-btn");
const savePlaylistMessage = document.getElementById("save-playlist-message");
const myPlaylistsMessage = document.getElementById("my-playlists-message");
const myPlaylistsList = document.getElementById("my-playlists-list");
const viewPlaylistsForm = document.getElementById("view-playlists-form");
const viewPlaylistsUsername = document.getElementById("view-playlists-username");
const viewPlaylistsMessage = document.getElementById("view-playlists-message");
const otherPlaylistsList = document.getElementById("other-playlists-list");
const allUsersList = document.getElementById("all-users-list");
const refreshRecommendationsBtn = document.getElementById("refresh-recommendations-btn");
const recommendationsMessage = document.getElementById("recommendations-message");
const recommendationsList = document.getElementById("recommendations-list");
const recommendationsBadge = document.getElementById("recommendations-badge");

const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = {
  search: document.getElementById("tab-search"),
  "my-playlists": document.getElementById("tab-my-playlists"),
  discover: document.getElementById("tab-discover"),
  recommendations: document.getElementById("tab-recommendations"),
};

const accountNavBtn = document.getElementById("account-nav-btn");
const avatarInitial = document.getElementById("avatar-initial");
const accountBackBtn = document.getElementById("account-back-btn");
const accountUsername = document.getElementById("account-username");
const accountAvatarLarge = document.getElementById("account-avatar-large");
const logoutBtn = document.getElementById("logout-btn");

const screens = {
  onboarding: document.getElementById("onboarding-screen"),
  auth: document.getElementById("auth-screen"),
  app: document.getElementById("app-screen"),
  account: document.getElementById("account-screen"),
};

let currentGenre = null;
let lastViewedUsername = null;

// Bascule entre les 4 écrans de l'app (onboarding, auth, app, compte) :
// un seul est visible à la fois.
function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== name);
  });
}

// Active l'onglet demandé dans l'écran principal (un seul panneau visible).
function showTab(name) {
  tabBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === name));
  Object.entries(tabPanels).forEach(([key, panel]) => {
    panel.classList.toggle("hidden", key !== name);
  });
}

function getToken() {
  return localStorage.getItem("token");
}

// Wrapper autour de fetch() qui ajoute automatiquement le token JWT
// (évite de le répéter dans chaque appel vers une route protégée).
function authFetch(url, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${getToken()}`,
    },
  });
}

function showApp(username) {
  const initial = username.charAt(0).toUpperCase();
  avatarInitial.textContent = initial;
  accountAvatarLarge.textContent = initial;
  accountUsername.textContent = username;

  showScreen("app");
  showTab("search");
  loadMyPlaylists();
  loadReceivedRecommendations();
  loadAllUsers();
}

// Dérive une teinte stable à partir d'un texte, pour générer un dégradé
// unique par morceau quand aucune pochette Last.fm n'est disponible.
function hashHue(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 360;
  }
  return hash;
}

// Vignette d'un morceau : la pochette Last.fm si disponible, sinon un carré
// à dégradé généré à partir du nom du morceau (jamais de case vide).
// size: "sm" (ligne de playlist/recommandation) ou "lg" (grille de recherche).
function trackThumbHTML(track, size = "lg") {
  const sizeClass = size === "sm" ? "track-thumb-sm" : "track-thumb-lg";

  if (track.image) {
    return `<img src="${track.image}" alt="" class="${sizeClass}" loading="lazy" />`;
  }

  const hue = hashHue(track.name || "");
  const gradient = `linear-gradient(135deg, hsl(${hue}, 70%, 60%), hsl(${(hue + 45) % 360}, 70%, 50%))`;
  return `<div class="track-thumb-fallback ${sizeClass}" style="background: ${gradient};">🎵</div>`;
}

// Récupère et affiche l'annuaire des autres utilisateurs (onglet Découvrir),
// pour parcourir la plateforme sans connaître un pseudo à l'avance.
async function loadAllUsers() {
  try {
    const response = await authFetch("/users");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors du chargement des utilisateurs.");
    }

    allUsersList.innerHTML = "";

    data.forEach((username) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "user-card";
      card.innerHTML = `
        <span class="user-card-avatar">${username.charAt(0).toUpperCase()}</span>
        <span class="user-card-name">${username}</span>
      `;
      card.addEventListener("click", () => {
        viewPlaylistsUsername.value = username;
        loadOtherPlaylists(username);
      });
      allUsersList.appendChild(card);
    });
  } catch (err) {
    allUsersList.innerHTML = `<p class="message error">${err.message}</p>`;
  }
}

// Construit une carte de playlist avec ses morceaux. `options.showLike` affiche
// un bouton like/unlike (playlists d'un autre utilisateur), `options.showRemove`
// affiche un bouton pour retirer un morceau (ses propres playlists).
function renderPlaylists(container, playlists, options) {
  container.innerHTML = "";

  if (playlists.length === 0) {
    container.innerHTML = '<p class="message">Aucune playlist.</p>';
    return;
  }

  playlists.forEach((playlist) => {
    const card = document.createElement("div");
    card.className = "playlist-card";

    const title = document.createElement("h3");
    title.textContent = playlist.genre ? `${playlist.name} · ${playlist.genre}` : playlist.name;
    card.appendChild(title);

    const ul = document.createElement("ul");

    playlist.tracks.forEach((track) => {
      const li = document.createElement("li");

      const main = document.createElement("div");
      main.className = "track-row-main";
      main.innerHTML = `
        ${trackThumbHTML(track, "sm")}
        <span><a href="${track.url}" target="_blank" rel="noopener">${track.name}</a> — ${track.artist}</span>
      `;
      li.appendChild(main);

      const actions = document.createElement("div");
      actions.className = "track-actions";

      if (options.showLike) {
        const likeBtn = document.createElement("button");
        likeBtn.type = "button";
        likeBtn.className = "like-heart-btn" + (track.likedByMe ? " liked" : "");
        likeBtn.innerHTML = `<span class="heart-icon">♥</span><span>${track.likesCount}</span>`;
        likeBtn.addEventListener("click", () => options.onToggleLike(playlist, track));
        actions.appendChild(likeBtn);
      }

      if (options.showRemove) {
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "remove-btn";
        removeBtn.textContent = "Retirer";
        removeBtn.addEventListener("click", () => options.onRemove(playlist, track));
        actions.appendChild(removeBtn);
      }

      li.appendChild(actions);
      ul.appendChild(li);
    });

    card.appendChild(ul);
    container.appendChild(card);
  });
}

// Récupère et affiche les playlists de l'utilisateur connecté, avec un
// bouton "Retirer" par morceau (on ne peut modifier que ses propres playlists).
async function loadMyPlaylists() {
  try {
    const response = await authFetch("/playlists");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors du chargement des playlists.");
    }

    myPlaylistsMessage.textContent = "";
    renderPlaylists(myPlaylistsList, data, {
      showRemove: true,
      onRemove: async (playlist, track) => {
        await authFetch(`/playlists/${playlist.id}/tracks/${track.id}`, { method: "DELETE" });
        loadMyPlaylists();
      },
    });
  } catch (err) {
    myPlaylistsMessage.textContent = err.message;
    myPlaylistsMessage.className = "message error";
  }
}

// Récupère et affiche le fil des recommandations reçues par l'utilisateur
// connecté (morceaux envoyés par d'autres utilisateurs via leur username).
async function loadReceivedRecommendations() {
  try {
    const response = await authFetch("/recommendations/received");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors du chargement des recommandations.");
    }

    recommendationsMessage.textContent = "";
    recommendationsList.innerHTML = "";

    if (data.length === 0) {
      recommendationsMessage.textContent = "Aucune recommandation reçue pour l'instant.";
      recommendationsBadge.classList.add("hidden");
    } else {
      recommendationsBadge.textContent = String(data.length);
      recommendationsBadge.classList.remove("hidden");
    }

    data.forEach((rec) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="track-row-main">
          ${trackThumbHTML(rec, "sm")}
          <span><a href="${rec.url}" target="_blank" rel="noopener">${rec.name}</a> — ${rec.artist}</span>
        </div>
        <span class="listeners">envoyé par ${rec.fromUsername}</span>
      `;
      recommendationsList.appendChild(li);
    });
  } catch (err) {
    recommendationsMessage.textContent = err.message;
    recommendationsMessage.className = "message error";
  }
}

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  registerMessage.textContent = "";

  const username = document.getElementById("register-username").value;
  const password = document.getElementById("register-password").value;

  try {
    const response = await fetch("/users/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors de l'inscription.");
    }

    registerMessage.textContent = "Inscription réussie, tu peux te connecter.";
    registerMessage.className = "message success";
    registerForm.reset();
  } catch (err) {
    registerMessage.textContent = err.message;
    registerMessage.className = "message error";
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginMessage.textContent = "";

  const username = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;

  try {
    const response = await fetch("/users/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur de connexion.");
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("username", username);
    loginForm.reset();
    showApp(username);
  } catch (err) {
    loginMessage.textContent = err.message;
    loginMessage.className = "message error";
  }
});

onboardingStartBtn.addEventListener("click", () => showScreen("auth"));

accountNavBtn.addEventListener("click", () => showScreen("account"));
accountBackBtn.addEventListener("click", () => showScreen("app"));

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => showTab(btn.dataset.tab));
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  resultsList.innerHTML = "";
  myPlaylistsList.innerHTML = "";
  otherPlaylistsList.innerHTML = "";
  recommendationsList.innerHTML = "";
  allUsersList.innerHTML = "";
  recommendationsBadge.classList.add("hidden");
  searchActions.classList.add("hidden");
  currentGenre = null;
  lastViewedUsername = null;
  showScreen("onboarding");
});

searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  searchMessage.textContent = "";
  resultsList.innerHTML = "";
  searchActions.classList.add("hidden");
  savePlaylistMessage.textContent = "";

  const genre = genreSelect.value;

  try {
    const response = await authFetch(`/music/search?genre=${encodeURIComponent(genre)}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors de la recherche.");
    }

    if (data.length === 0) {
      searchMessage.textContent = "Aucun résultat trouvé.";
      return;
    }

    currentGenre = genre;
    searchActions.classList.remove("hidden");

    data.forEach((track) => {
      const li = document.createElement("li");
      li.className = "track-card";
      const listenersText = track.listeners ? `<span class="listeners">${track.listeners} auditeurs</span>` : "";
      li.innerHTML = `
        ${trackThumbHTML(track, "lg")}
        <div class="track-card-body">
          <a href="${track.url}" target="_blank" rel="noopener">${track.name}</a>
          <span class="track-artist">${track.artist}</span>
          ${listenersText}
        </div>
      `;

      // Petit formulaire "Recommander" attaché à chaque résultat de recherche,
      // pour envoyer ce morceau précis à n'importe quel username existant.
      const recommendForm = document.createElement("form");
      recommendForm.className = "recommend-form";
      recommendForm.innerHTML = `
        <input type="text" placeholder="Nom d'utilisateur" required />
        <button type="submit" class="btn-secondary">Recommander</button>
        <span class="message"></span>
      `;
      recommendForm.addEventListener("submit", async (recEvent) => {
        recEvent.preventDefault();
        const usernameInput = recommendForm.querySelector("input");
        const recMessage = recommendForm.querySelector(".message");
        recMessage.textContent = "";

        try {
          const recResponse = await authFetch("/recommendations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              toUsername: usernameInput.value,
              name: track.name,
              artist: track.artist,
              url: track.url,
              image: track.image,
            }),
          });
          const recData = await recResponse.json();

          if (!recResponse.ok) {
            throw new Error(recData.message || "Erreur lors de l'envoi.");
          }

          recMessage.textContent = "Envoyé !";
          recMessage.className = "message success";
          usernameInput.value = "";
        } catch (err) {
          recMessage.textContent = err.message;
          recMessage.className = "message error";
        }
      });

      li.appendChild(recommendForm);
      resultsList.appendChild(li);
    });
  } catch (err) {
    searchMessage.textContent = err.message;
    searchMessage.className = "message error";
  }
});

// Sauvegarde la dernière recherche affichée comme nouvelle playlist
// (currentGenre est mémorisé lors du dernier submit de searchForm).
savePlaylistBtn.addEventListener("click", async () => {
  savePlaylistMessage.textContent = "";

  try {
    const response = await authFetch("/playlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ genre: currentGenre }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors de la création de la playlist.");
    }

    savePlaylistMessage.textContent = "Playlist enregistrée.";
    savePlaylistMessage.className = "message success";
    loadMyPlaylists();
  } catch (err) {
    savePlaylistMessage.textContent = err.message;
    savePlaylistMessage.className = "message error";
  }
});

// Récupère et affiche les playlists d'un autre utilisateur (par username),
// avec un bouton like/unlike par morceau. Rappelée après chaque like/unlike
// pour rafraîchir le compteur et l'état "likedByMe".
async function loadOtherPlaylists(username) {
  viewPlaylistsMessage.textContent = "";
  otherPlaylistsList.innerHTML = "";

  try {
    const response = await authFetch(`/playlists/user/${encodeURIComponent(username)}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors du chargement des playlists.");
    }

    lastViewedUsername = username;

    renderPlaylists(otherPlaylistsList, data, {
      showLike: true,
      onToggleLike: async (playlist, track) => {
        const method = track.likedByMe ? "DELETE" : "POST";
        await authFetch(`/playlists/${playlist.id}/tracks/${track.id}/like`, { method });
        loadOtherPlaylists(lastViewedUsername);
      },
    });
  } catch (err) {
    viewPlaylistsMessage.textContent = err.message;
    viewPlaylistsMessage.className = "message error";
  }
}

viewPlaylistsForm.addEventListener("submit", (e) => {
  e.preventDefault();
  loadOtherPlaylists(viewPlaylistsUsername.value);
});

refreshRecommendationsBtn.addEventListener("click", loadReceivedRecommendations);

const existingToken = getToken();
const existingUsername = localStorage.getItem("username");
if (existingToken && existingUsername) {
  showApp(existingUsername);
} else {
  showScreen("onboarding");
}
