const API = "/api";

let token = localStorage.getItem("foundly_token") || "";

let currentUser = JSON.parse(
  localStorage.getItem("foundly_user") || "null"
);

let activeType = "all";

const $ = (id) => document.getElementById(id);

const modalBackdrop = $("modalBackdrop");


// Safe element visibility
function setHidden(id, hidden) {
  const element = $(id);

  if (element) {
    element.classList.toggle("hidden", hidden);
  }
}


// Toast message
function toast(message) {
  const el = $("toast");

  if (!el) {
    alert(message);
    return;
  }

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => {
    el.classList.remove("show");
  }, 2800);
}


// Authentication headers
function authHeaders() {
  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}


// API request
async function api(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
    ...authHeaders()
  };

  if (
    !(options.body instanceof FormData) &&
    options.body
  ) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API}${url}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Request failed."
    );
  }

  return data;
}


// Get current user details from backend
async function refreshCurrentUser() {
  if (!token) {
    currentUser = null;
    return;
  }

  try {
    const data = await api("/auth/me");

    currentUser = data.user;

    localStorage.setItem(
      "foundly_user",
      JSON.stringify(currentUser)
    );

  } catch (error) {
    token = "";
    currentUser = null;

    localStorage.removeItem("foundly_token");
    localStorage.removeItem("foundly_user");
  }
}


// Open modal
function openModal(content) {
  if (!$("modalContent") || !modalBackdrop) {
    console.error("Modal elements are missing in index.html");
    return;
  }

  $("modalContent").innerHTML = content;
  modalBackdrop.classList.remove("hidden");
}


// Close modal
function closeModal() {
  if (modalBackdrop) {
    modalBackdrop.classList.add("hidden");
  }
}


// Modal event listeners
if ($("closeModal")) {
  $("closeModal").addEventListener("click", closeModal);
}

if (modalBackdrop) {
  modalBackdrop.addEventListener("click", e => {
    if (e.target === modalBackdrop) {
      closeModal();
    }
  });
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeModal();
  }
});


// Update authentication UI
function updateAuthUI() {
  setHidden("loginBtn", !!currentUser);

  setHidden("postBtn", false);

  setHidden("userAvatar", !currentUser);

  setHidden("dashboardBtn", !currentUser);

  if (currentUser && $("userAvatar")) {
    $("userAvatar").textContent =
      (currentUser.name || "U")
        .slice(0, 1)
        .toUpperCase();
  }
}


// Sign out
if ($("userAvatar")) {
  $("userAvatar").addEventListener("click", () => {
    if (confirm("Sign out of Foundly?")) {
      token = "";
      currentUser = null;

      localStorage.removeItem("foundly_token");
      localStorage.removeItem("foundly_user");

      updateAuthUI();

      toast("You have signed out.");
    }
  });
}


// Login and Register modal
function authModal(mode = "login") {
  const register = mode === "register";

  openModal(`
    <div class="eyebrow">WELCOME TO FOUNDLY</div>

    <h2>
      ${register ? "Create your account" : "Good to see you again."}
    </h2>

    <p class="sub">
      ${
        register
          ? "Join your campus community and help make reunions happen."
          : "Sign in to post listings and submit claims."
      }
    </p>

    <form id="authForm">

      ${
        register
          ? `
            <div class="field">
              <label>YOUR NAME</label>
              <input
                name="name"
                required
                maxlength="70"
                placeholder="Your full name"
              >
            </div>
          `
          : ""
      }

      <div class="field">
        <label>CAMPUS EMAIL</label>
        <input
          name="email"
          type="email"
          required
          placeholder="you@college.edu"
        >
      </div>

      <div class="field">
        <label>PASSWORD</label>
        <input
          name="password"
          type="password"
          minlength="6"
          required
          placeholder="At least 6 characters"
        >
      </div>

      <button
        class="btn btn-primary form-submit"
        type="submit"
      >
        ${register ? "Create account →" : "Sign in →"}
      </button>

    </form>

    <p class="switch-text">
      ${
        register
          ? "Already part of Foundly?"
          : "New to your campus board?"
      }

      <button id="switchAuth">
        ${register ? "Log in" : "Create an account"}
      </button>
    </p>
  `);


  $("switchAuth").onclick = () => {
    authModal(register ? "login" : "register");
  };


  $("authForm").onsubmit = async e => {
    e.preventDefault();

    const form = new FormData(e.target);

    const payload = Object.fromEntries(form.entries());

    try {
      const data = await api(
        `/auth/${register ? "register" : "login"}`,
        {
          method: "POST",
          body: JSON.stringify(payload)
        }
      );

      token = data.token;

      localStorage.setItem("foundly_token", token);

      // Fetch complete user details, including role
      await refreshCurrentUser();

      if (!currentUser) {
        throw new Error("Could not load user details.");
      }

      // Redirect admin to admin dashboard
      if (currentUser.role === "admin") {
        window.location.href = "admin.html";
        return;
      }

      updateAuthUI();

      closeModal();

      toast(
        `Welcome${register ? " to Foundly" : " back"}, ${
          currentUser.name.split(" ")[0]
        }!`
      );

    } catch (err) {
      toast(err.message);
    }
  };
}


// Login button
if ($("loginBtn")) {
  $("loginBtn").onclick = () => authModal("login");
}


// Post item modal
function postModal() {
  if (!currentUser) {
    return authModal("login");
  }

  openModal(`
    <div class="eyebrow">ADD TO THE COMMUNITY BOARD</div>

    <h2>Share the details.</h2>

    <p class="sub">
      A few clues can help the right person find their way here.
    </p>

    <form id="postForm">

      <div class="form-grid">

        <div class="field">
          <label>THIS ITEM IS</label>
          <select name="type" required>
            <option value="lost">I lost something</option>
            <option value="found">I found something</option>
          </select>
        </div>

        <div class="field">
          <label>CATEGORY</label>
          <select name="category" required>
            <option>Electronics</option>
            <option>Accessories</option>
            <option>Books</option>
            <option>Clothing</option>
            <option>ID & Cards</option>
            <option>Keys</option>
            <option>Other</option>
          </select>
        </div>

        <div class="field full">
          <label>ITEM NAME</label>
          <input
            name="title"
            required
            maxlength="100"
            placeholder="e.g. Blue water bottle"
          >
        </div>

        <div class="field full">
          <label>DESCRIPTION / IDENTIFYING DETAILS</label>
          <textarea
            name="description"
            required
            placeholder="Colour, brand, stickers, anything that helps identify it..."
          ></textarea>
        </div>

        <div class="field">
          <label>WHERE?</label>
          <input
            name="location"
            required
            placeholder="Library, Block B..."
          >
        </div>

        <div class="field">
          <label>WHEN?</label>
          <input
            name="date"
            type="date"
            required
          >
        </div>

        <div class="field">
          <label>CONTACT NAME</label>
          <input
            name="contactName"
            required
            value="${escapeHtml(currentUser.name)}"
          >
        </div>

        <div class="field">
          <label>CONTACT EMAIL</label>
          <input
            name="contactEmail"
            type="email"
            required
            value="${escapeHtml(currentUser.email)}"
          >
        </div>

        <div class="field full">
          <label>PHOTO (OPTIONAL, MAX 5 MB)</label>
          <input
            name="image"
            type="file"
            accept="image/*"
          >
        </div>

      </div>

      <button
        class="btn btn-primary form-submit"
        type="submit"
      >
        Publish listing ↗
      </button>

    </form>
  `);


  $("postForm").onsubmit = async e => {
    e.preventDefault();

    const fd = new FormData(e.target);

    const file = fd.get("image");

    if (!file || !file.size) {
      fd.delete("image");
    }

    try {
      await api("/items", {
        method: "POST",
        body: fd
      });

      closeModal();

      toast("Your listing is live!");

      loadItems();

    } catch (err) {
      toast(err.message);
    }
  };
}


// Post buttons
[
  "postBtn",
  "heroPost",
  "ctaPost",
  "emptyPost"
].forEach(id => {
  if ($(id)) {
    $(id).onclick = postModal;
  }
});


// Escape HTML
function escapeHtml(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c])
  );
}


// Category emojis
const emoji = {
  Electronics: "🎧",
  Accessories: "👜",
  Books: "📚",
  Clothing: "🧥",
  "ID & Cards": "🪪",
  Keys: "🔑",
  Other: "📦"
};


// Item card
function itemCard(item) {
  const found = item.type === "found";

  const image = item.image
    ? `
      <img
        src="${escapeHtml(item.image)}"
        alt="${escapeHtml(item.title)}"
      >
    `
    : `<span>${emoji[item.category] || "📦"}</span>`;

  const date = new Date(item.date).toLocaleDateString(
    undefined,
    {
      day: "numeric",
      month: "short"
    }
  );

  return `
    <article class="item-card">

      <div class="item-image">
        ${image}

        <span class="tag ${
          found ? "tag-found" : "tag-lost"
        }">
          ${found ? "FOUND" : "LOST"}
        </span>
      </div>

      <div class="item-body">

        <div class="item-meta">
          <span>${escapeHtml(item.category)}</span>
          <span>${date}</span>
        </div>

        <h3>${escapeHtml(item.title)}</h3>

        <p>${escapeHtml(item.description)}</p>

        <div class="item-foot">

          <span>
            ⌖ ${escapeHtml(item.location)}
            · ${escapeHtml(item.status)}
          </span>

          <button
            class="claim-btn"
            data-claim="${item._id}"
          >
            ${found ? "This is mine ↗" : "I can help ↗"}
          </button>

        </div>
      </div>
    </article>
  `;
}


// Load items
async function loadItems() {
  const searchInput = $("searchInput");
  const categoryFilter = $("categoryFilter");
  const listingGrid = $("listingGrid");
  const totalCount = $("totalCount");

  if (!searchInput || !categoryFilter || !listingGrid) {
    console.error("Listing elements are missing in index.html");
    return;
  }

  const q = searchInput.value.trim();

  const category = categoryFilter.value;

  const params = new URLSearchParams();

  if (q) {
    params.set("q", q);
  }

  if (category) {
    params.set("category", category);
  }

  if (activeType !== "all") {
    params.set("type", activeType);
  }

  try {
    const data = await api(
      `/items?${params.toString()}`
    );

    const items = Array.isArray(data.items)
      ? data.items
      : [];

    if (totalCount) {
      totalCount.textContent = items.length;
    }

    listingGrid.innerHTML = items.map(itemCard).join("");

    setHidden("emptyState", items.length !== 0);

    setHidden("listingGrid", items.length === 0);

    document.querySelectorAll("[data-claim]").forEach(btn => {
      btn.onclick = () => {
        claimItem(btn.dataset.claim);
      };
    });

  } catch (err) {
    listingGrid.innerHTML = `
      <div class="loading-card">
        Could not load listings. Make sure the server and database are running.
      </div>
    `;

    if (totalCount) {
      totalCount.textContent = "—";
    }

    console.error("Load items error:", err);
  }
}


// Submit claim
async function claimItem(id) {
  if (!currentUser) {
    return authModal("login");
  }

  openModal(`
    <div class="eyebrow">START A REUNION</div>

    <h2>Think this is yours?</h2>

    <p class="sub">
      Share a detail that helps the person who posted it verify the match.
      Avoid sharing sensitive personal information.
    </p>

    <form id="claimForm">

      <div class="field">
        <label>YOUR MESSAGE</label>

        <textarea
          name="message"
          required
          maxlength="600"
          placeholder="I believe this is mine because..."
        ></textarea>
      </div>

      <button class="btn btn-primary form-submit">
        Send claim →
      </button>

    </form>
  `);


  $("claimForm").onsubmit = async e => {
    e.preventDefault();

    try {
      await api(`/items/${id}/claims`, {
        method: "POST",

        body: JSON.stringify({
          message: new FormData(e.target).get("message")
        })
      });

      closeModal();

      toast(
        "Claim sent. The listing owner can follow up with you."
      );

      if (window.location.hash === "#dashboard") {
        loadDashboard();
      }

    } catch (err) {
      toast(err.message);
    }
  };
}


// Filters
document.querySelectorAll(".filter").forEach(btn => {
  btn.addEventListener("click", () => {

    document.querySelectorAll(".filter").forEach(b => {
      b.classList.remove("active");
    });

    btn.classList.add("active");

    activeType = btn.dataset.type;

    loadItems();
  });
});


// Search input
if ($("searchInput")) {
  $("searchInput").addEventListener(
    "input",
    debounce(loadItems, 300)
  );
}


// Category filter
if ($("categoryFilter")) {
  $("categoryFilter").addEventListener(
    "change",
    loadItems
  );
}


// All listings button
if ($("allListings")) {
  $("allListings").onclick = () => {

    activeType = "all";

    if ($("searchInput")) {
      $("searchInput").value = "";
    }

    if ($("categoryFilter")) {
      $("categoryFilter").value = "";
    }

    document.querySelectorAll(".filter").forEach(b => {
      b.classList.toggle(
        "active",
        b.dataset.type === "all"
      );
    });

    loadItems();
  };
}


// Dashboard navigation and data
function showDashboardPage() {
  [".hero", ".stats-strip", "#discover", "#how", ".cta"].forEach(selector => {
    const section = document.querySelector(selector);
    if (section) section.classList.add("hidden");
  });

  setHidden("dashboard", false);

  window.location.hash = "dashboard";
  loadDashboard();
  window.scrollTo({ top: 0, behavior: "smooth" });
}


function showDiscoverPage() {
  [".hero", ".stats-strip", "#discover", "#how", ".cta"].forEach(selector => {
    const section = document.querySelector(selector);
    if (section) section.classList.remove("hidden");
  });

  setHidden("dashboard", true);

  if (window.location.hash === "#dashboard") {
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search
    );
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}


function getArrayFromResponse(data, possibleKeys) {
  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data && data[key])) return data[key];
  }

  return [];
}


function dashboardItemRow(item) {
  const title = item.title || "Untitled item";
  const type = item.type || "item";
  const status = item.status || "open";
  const location = item.location || "Location not provided";

  return `
    <article class="dashboard-entry">
      <div>
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(type.toUpperCase())} · ${escapeHtml(location)}</p>
      </div>
      <span class="dashboard-status">${escapeHtml(status)}</span>
    </article>
  `;
}


function dashboardClaimRow(claim) {
  const item = claim.item || claim.itemId || claim.listing || {};

  const itemTitle =
    (item && typeof item === "object" && item.title) ||
    claim.itemTitle ||
    "Claimed item";

  const status = claim.status || "pending";
  const message = claim.message || "";

  return `
    <article class="dashboard-entry">
      <div>
        <strong>${escapeHtml(itemTitle)}</strong>
        <p>${escapeHtml(message || "No message provided")}</p>
      </div>
      <span class="dashboard-status">${escapeHtml(status)}</span>
    </article>
  `;
}


async function loadDashboard() {
  if (!currentUser || !token) {
    authModal("login");
    showDiscoverPage();
    return;
  }

  const itemsContainer = $("myItems");
  const claimsContainer = $("myClaims");

  if (itemsContainer) {
    itemsContainer.innerHTML = "<p>Loading your items...</p>";
  }

  if (claimsContainer) {
    claimsContainer.innerHTML = "<p>Loading your claims...</p>";
  }

  try {
    const [itemsResponse, claimsResponse] = await Promise.all([
      api("/items/mine"),
      api("/items/claims/mine")
    ]);

    const myItems = getArrayFromResponse(
      itemsResponse,
      ["items", "myItems", "data"]
    );

    const myClaims = getArrayFromResponse(
      claimsResponse,
      ["claims", "items", "myClaims", "data"]
    );

    if ($("myItemsCount")) {
      $("myItemsCount").textContent = myItems.length;
    }

    if ($("myClaimsCount")) {
      $("myClaimsCount").textContent = myClaims.length;
    }

    if (itemsContainer) {
      itemsContainer.innerHTML = myItems.length
        ? myItems.map(dashboardItemRow).join("")
        : "<p>You have not posted any items yet.</p>";
    }

    if (claimsContainer) {
      claimsContainer.innerHTML = myClaims.length
        ? myClaims.map(dashboardClaimRow).join("")
        : "<p>You have not submitted any claims yet.</p>";
    }

  } catch (error) {
    console.error("Dashboard loading error:", error);

    if (itemsContainer) {
      itemsContainer.innerHTML =
        `<p>Could not load your listings: ${escapeHtml(error.message)}</p>`;
    }

    if (claimsContainer) {
      claimsContainer.innerHTML =
        `<p>Could not load your claims: ${escapeHtml(error.message)}</p>`;
    }
  }
}


// Dashboard button
if ($("dashboardBtn")) {
  $("dashboardBtn").addEventListener("click", () => {

    if (!currentUser) {
      return authModal("login");
    }

    if (currentUser.role === "admin") {
      window.location.href = "admin.html";
      return;
    }

    showDashboardPage();
  });
}


// Back to Discover button
if ($("backToDiscover")) {
  $("backToDiscover").addEventListener(
    "click",
    showDiscoverPage
  );
}


// Handle direct dashboard hash navigation
window.addEventListener("hashchange", () => {
  if (window.location.hash === "#dashboard") {
    if (currentUser && currentUser.role !== "admin") {
      showDashboardPage();
    }
  }
});


// Debounce
function debounce(fn, wait) {
  let timer;

  return (...args) => {
    clearTimeout(timer);

    timer = setTimeout(() => {
      fn(...args);
    }, wait);
  };
}


// Initial setup
async function initializeApp() {

  // Get latest user role from backend
  await refreshCurrentUser();

  // Update login, avatar and dashboard buttons
  updateAuthUI();

  // Redirect admin users
  if (
    currentUser &&
    currentUser.role === "admin"
  ) {
    window.location.href = "admin.html";
    return;
  }

  // Load listings
  loadItems();

  // Restore the dashboard if the page was refreshed on its URL hash
  if (window.location.hash === "#dashboard" && currentUser) {
    showDashboardPage();
  }
}


// Start application
initializeApp();