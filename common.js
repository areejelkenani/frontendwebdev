// common.js
// Helpers shared by every page: talking to the API, escaping text,
// the navigation bar, toast messages and the pop-up modal.

// Escapes text before it is placed in the page with innerHTML.
// Without this, a product or business name containing <script> could run code (XSS).
function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
    return `EGP ${Number(amount).toFixed(2)}`;
}

function formatDate(value) {
    return new Date(value).toLocaleString();
}

// Connects a click on one element (found by its id) to a function.
// If the element is not on the page (for example a button this user does not see), nothing happens.
function onClick(elementId, handler) {
    const element = document.getElementById(elementId);
    if (element) {
        element.addEventListener('click', handler);
    }
}

// Every request to the API goes through here.
// credentials: 'include' tells the browser to send the HttpOnly authToken cookie.
// The page never reads or stores the token itself.
async function apiRequest(path, options = {}) {
    const settings = {
        method: options.method || 'GET',
        credentials: 'include',
        headers: {}
    };
    if (options.body !== undefined) {
        settings.headers['Content-Type'] = 'application/json';
        settings.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${API_URL}${path}`, settings);

    let data = {};
    try {
        data = await response.json();
    } catch (error) {
        data = {};
    }

    if (!response.ok) {
        const error = new Error(data.message || 'Something went wrong. Please try again');
        error.status = response.status;
        throw error;
    }
    return data;
}

// ---------- Logged-in user and navigation bar ----------

function homePageFor(user) {
    return user.role === 'admin' ? 'admin.html' : 'index.html';
}

// Asks the API who is logged in (GET /auth/me).
// Not logged in -> login page. Wrong role for this page -> that user's own home page.
async function loadCurrentUser(requiredRole) {
    try {
        const data = await apiRequest('/auth/me');
        const user = data.user;
        if (requiredRole && user.role !== requiredRole) {
            window.location.href = homePageFor(user);
            return null;
        }
        renderNav(user);
        return user;
    } catch (error) {
        window.location.href = 'login.html';
        return null;
    }
}

function renderNav(user) {
    const nav = document.getElementById('nav');
    if (!nav) return;

    const links = user.role === 'admin'
        ? '<a href="admin.html">Dashboard</a><a href="index.html">Catalog</a>'
        : '<a href="index.html">Catalog</a><a href="orders.html">My Orders</a>';

    nav.innerHTML = `
        <a class="brand" href="${homePageFor(user)}">Provisions</a>
        <nav class="nav-links">${links}</nav>
        <div class="nav-user">
            <span>${esc(user.businessName)}</span>
            <span class="badge badge-${esc(user.approvalStatus)}">${esc(user.role === 'admin' ? 'Supplier' : user.approvalStatus)}</span>
            <button id="logoutBtn" class="btn btn-light">Log out</button>
        </div>`;

    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try {
            await apiRequest('/auth/logout', { method: 'POST' });
        } finally {
            window.location.href = 'login.html';
        }
    });
}

// ---------- Toast messages (slide in, fade out) ----------

function showToast(message, type = 'success') {
    let box = document.getElementById('toastBox');
    if (!box) {
        box = document.createElement('div');
        box.id = 'toastBox';
        document.body.appendChild(box);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message; // textContent never runs HTML, so no escaping is needed
    box.appendChild(toast);

    setTimeout(() => toast.classList.add('toast-hide'), 3200);
    setTimeout(() => toast.remove(), 3600);
}

// ---------- Modal (pop-up window) ----------

function openModal(html) {
    let overlay = document.getElementById('modalOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'modalOverlay';
        overlay.className = 'modal-overlay';
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) closeModal();
        });
        document.body.appendChild(overlay);
    }
    overlay.innerHTML = `<div class="modal"><button class="modal-close" aria-label="Close">&times;</button>${html}</div>`;
    overlay.querySelector('.modal-close').addEventListener('click', closeModal);
    overlay.classList.add('open');
}

function closeModal() {
    const overlay = document.getElementById('modalOverlay');
    if (overlay) overlay.classList.remove('open');
}

// A small spinner shown while data loads
function spinnerHtml() {
    return '<div class="spinner" role="status" aria-label="Loading"></div>';
}
