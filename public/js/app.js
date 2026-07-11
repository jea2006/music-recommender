const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");
const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const userStatus = document.getElementById("user-status");
const logoutBtn = document.getElementById("logout-btn");
const searchForm = document.getElementById("search-form");
const genreSelect = document.getElementById("genre-select");
const resultsList = document.getElementById("results-list");
const searchMessage = document.getElementById("search-message");
const registerMessage = document.getElementById("register-message");
const loginMessage = document.getElementById("login-message");

function showApp(username) {
  authSection.classList.add("hidden");
  appSection.classList.remove("hidden");
  userStatus.textContent = `Connecté en tant que ${username}`;
}

function showAuth() {
  authSection.classList.remove("hidden");
  appSection.classList.add("hidden");
}

function getToken() {
  return localStorage.getItem("token");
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

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  resultsList.innerHTML = "";
  showAuth();
});

searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  searchMessage.textContent = "";
  resultsList.innerHTML = "";

  const genre = genreSelect.value;
  const token = getToken();

  try {
    const response = await fetch(`/music/search?genre=${encodeURIComponent(genre)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erreur lors de la recherche.");
    }

    if (data.length === 0) {
      searchMessage.textContent = "Aucun résultat trouvé.";
      return;
    }

    data.forEach((track) => {
      const li = document.createElement("li");
      const listenersText = track.listeners ? `<span class="listeners">${track.listeners} auditeurs</span>` : "";
      li.innerHTML = `<a href="${track.url}" target="_blank" rel="noopener">${track.name}</a> — ${track.artist} ${listenersText}`;
      resultsList.appendChild(li);
    });
  } catch (err) {
    searchMessage.textContent = err.message;
    searchMessage.className = "message error";
  }
});

const existingToken = getToken();
const existingUsername = localStorage.getItem("username");
if (existingToken && existingUsername) {
  showApp(existingUsername);
}
