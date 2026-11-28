
const API = "/api";

const token = localStorage.getItem("foundly_token");
const currentUser = JSON.parse(
  localStorage.getItem("foundly_user") || "null"
);

const $ = (id) => document.getElementById(id);

// Check admin login
if (!token || !currentUser || currentUser.role !== "admin") {
  alert("Access denied. Admin login required.");
  window.location.href = "index.html";
}

// API request
async function api(url, options = {}) {
  const response = await fetch(`${API}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

// Load dashboard statistics
async function loadStats() {
  try {
    const stats = await api("/admin/stats");

    $("totalItems").textContent = stats.totalItems;
    $("totalClaims").textContent = stats.totalClaims;

  } catch (error) {
    alert(error.message);
  }
}

// Load all items
async function loadItems() {
  try {
    const data = await api("/items");

    const items = data.items || [];

    $("totalItems").textContent = items.length;

    $("lostItems").textContent =
      items.filter(item => item.type === "lost").length;

    $("foundItems").textContent =
      items.filter(item => item.type === "found").length;

    if (items.length === 0) {
      $("itemsTable").innerHTML = `
        <tr><td colspan="5">No items found.</td></tr>
      `;
      return;
    }

    $("itemsTable").innerHTML = items.map(item => `
      <tr>
        <td>${escapeHtml(item.title)}</td>
        <td>${escapeHtml(item.type)}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${escapeHtml(item.location)}</td>
        <td>${escapeHtml(item.status)}</td>
      </tr>
    `).join("");

  } catch (error) {
    $("itemsTable").innerHTML = `
      <tr><td colspan="5">${escapeHtml(error.message)}</td></tr>
    `;
  }
}

// Load all claims
async function loadClaims() {
  try {
    const claims = await api("/admin/claims");

    $("totalClaims").textContent = claims.length;

    if (claims.length === 0) {
      $("claimsTable").innerHTML = `
        <tr><td colspan="5">No claims submitted yet.</td></tr>
      `;
      return;
    }

    $("claimsTable").innerHTML = claims.map(claim => `
      <tr>
        <td>${escapeHtml(claim.item?.title || "Deleted item")}</td>
        <td>${escapeHtml(claim.claimant?.name || "Unknown")}</td>
        <td>${escapeHtml(claim.message || "")}</td>
        <td>${escapeHtml(claim.status || "pending")}</td>
        <td>
          ${
            claim.status === "pending"
              ? `
                <button class="admin-btn approve-btn"
                  onclick="updateClaim('${claim._id}', 'approve')">
                  Approve
                </button>

                <button class="admin-btn reject-btn"
                  onclick="updateClaim('${claim._id}', 'reject')">
                  Reject
                </button>
              `
              : "Completed"
          }
        </td>
      </tr>
    `).join("");

  } catch (error) {
    $("claimsTable").innerHTML = `
      <tr><td colspan="5">${escapeHtml(error.message)}</td></tr>
    `;
  }
}

// Approve or reject claim
async function updateClaim(id, action) {
  const confirmed = confirm(
    `Are you sure you want to ${action} this claim?`
  );

  if (!confirmed) return;

  try {
    const result = await api(
      `/admin/claims/${id}/${action}`,
      { method: "PATCH" }
    );

    alert(result.message);
    loadClaims();

  } catch (error) {
    alert(error.message);
  }
}

// Prevent HTML injection
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// Refresh dashboard
$("refreshBtn").addEventListener("click", () => {
  loadDashboard();
});

async function loadDashboard() {
  await Promise.all([
    loadStats(),
    loadItems(),
    loadClaims()
  ]);
}

// Initial loading
loadDashboard();