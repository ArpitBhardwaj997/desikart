/** ui.js - shared interface helpers: navbar, footer, theme, toasts, skeletons, product card. */
import { CONFIG } from "./config.js";
import { getUser, isLoggedIn, loginUrl, logout } from "./auth.js";
import { toggleWishlist } from "./wishlist.js";
import { getCartCount } from "./cart.js";
import { applyTranslations, getLang, setLang } from "./i18n.js";
import { escapeHTML, formatINR, discountPercent } from "./utils.js";

/* ---------- Theme (dark mode) ---------- */
export function initTheme() {
  const saved = localStorage.getItem(CONFIG.KEYS.THEME);
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(CONFIG.KEYS.THEME, next);
}

/* ---------- Toasts (use instead of alert) ---------- */
export function showToast(message, type = "success") {
  let box = document.getElementById("toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    box.setAttribute("aria-live", "polite");
    document.body.append(box);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message; // textContent = safe from XSS
  box.append(toast);
  setTimeout(() => toast.remove(), 3200);
}

/* ---------- Loading skeletons ---------- */
export function skeletonCards(count = 4) {
  return Array.from({ length: count }, () => `<div class="card skeleton" aria-hidden="true"><div class="card-img"></div><div class="card-body"><i></i><i></i><i></i></div></div>`).join("");
}

/* ---------- Product card ---------- */
export function productCard(p) {
  const wished = readWishIds().includes(p.id);
  const off = discountPercent(p.mrp, p.price);
  const link = `product.html?id=${encodeURIComponent(p.id)}`;
  const stock = p.stock === 0 ? `<p class="stock-out">Out of stock</p>` : p.stock <= 5 ? `<p class="stock-low">Only ${p.stock} left</p>` : "";
  return `
    <article class="card">
      <button type="button" class="heart" data-wish="${escapeHTML(p.id)}" aria-pressed="${wished}" aria-label="Add or remove ${escapeHTML(p.name)} from wishlist">${wished ? "♥" : "♡"}</button>
      <a class="card-img" href="${link}">
        <img src="${p.images[0]}" alt="${escapeHTML(p.name)}" width="400" height="400" loading="lazy">
        ${off ? `<span class="badge">${off}% off</span>` : ""}
      </a>
      <div class="card-body">
        <p class="muted small">${escapeHTML(p.brand)}</p>
        <h3><a href="${link}">${escapeHTML(p.name)}</a></h3>
        <p class="small" aria-label="Rated ${p.rating} out of 5"><span class="stars">★ ${p.rating}</span> <span class="muted">(${p.reviews.toLocaleString("en-IN")})</span></p>
        <p class="price"><strong>${formatINR(p.price)}</strong> <s class="muted">${formatINR(p.mrp)}</s></p>
        ${stock}
        <button class="btn btn-block" data-add="${escapeHTML(p.id)}" data-i18n="btn.addToCart" ${p.stock === 0 ? "disabled" : ""}>Add to cart</button>
      </div>
    </article>`;
}

/* ---------- Navbar (one function, used on every page) ---------- */
function renderNavbar() {
  const user = getUser();
  const search = new URLSearchParams(location.search).get("search") || "";
  const wishCount = (JSON.parse(localStorage.getItem(CONFIG.KEYS.WISHLIST) || "[]")).length;

  const accountLinks = user
    ? `<a href="orders.html" data-i18n="nav.orders">My Orders</a>
       <span class="greet"><span data-i18n="nav.greeting">Hi,</span> ${escapeHTML(user.name.split(" ")[0])}</span>
       <button class="link-btn" id="logout-btn" data-i18n="nav.logout">Log out</button>`
    : `<a href="login.html" data-i18n="nav.login">Log in</a>
       <a class="btn btn-sm" href="register.html" data-i18n="nav.register">Register</a>`;

  document.getElementById("site-header").innerHTML = `
    <div class="nav">
      <a class="brand" href="index.html">${escapeHTML(CONFIG.STORE_NAME)}</a>
      <form class="search" action="index.html" role="search">
        <label class="sr-only" for="q">Search products</label>
        <input id="q" name="search" type="search" value="${escapeHTML(search)}" data-i18n-placeholder="search.placeholder" placeholder="Search products">
      </form>
      <nav class="nav-links" aria-label="Main">
        <a href="wishlist.html"><span data-i18n="nav.wishlist">Wishlist</span> <span class="count" id="wish-count">${wishCount}</span></a>
        <a href="cart.html"><span data-i18n="nav.cart">Cart</span> <span class="count" id="cart-count">0</span></a>
        ${accountLinks}
        <button class="icon-btn" id="lang-btn" aria-label="Change language">${getLang() === "en" ? "हिन्दी" : "English"}</button>
        <button class="icon-btn" id="theme-btn" aria-label="Toggle dark mode">◐</button>
      </nav>
    </div>`;

  document.getElementById("theme-btn").addEventListener("click", toggleTheme);
  document.getElementById("logout-btn")?.addEventListener("click", logout);
  document.getElementById("lang-btn").addEventListener("click", (e) => {
    setLang(getLang() === "en" ? "hi" : "en");
    e.currentTarget.textContent = getLang() === "en" ? "हिन्दी" : "English";
  });
}

async function refreshCartCount() {
  const el = document.getElementById("cart-count");
  if (el) el.textContent = await getCartCount();
}

function renderFooter() {
  document.getElementById("site-footer").innerHTML = `
    <div class="footer-inner">
      <p><strong>${escapeHTML(CONFIG.STORE_NAME)}</strong> - a student project. No real payments are taken.</p>
      <nav aria-label="Footer">
        <a href="about.html">About</a> <a href="contact.html">Contact</a> <a href="privacy-policy.html">Privacy</a>
        <a href="terms.html">Terms</a> <a href="returns-policy.html">Returns</a>
      </nav>
    </div>`;
}

/** Call once at the top of every page script. */
export async function initPage() {
  initTheme();
  renderNavbar();
  renderFooter();
  applyTranslations();
  window.addEventListener("cart:changed", refreshCartCount);
  refreshCartCount();
  window.addEventListener("wishlist:changed", refreshWishCount);
  document.addEventListener("click", onWishClick);
}

/* ---------- Wishlist heart buttons (work on every page) ---------- */
export function readWishIds() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.KEYS.WISHLIST) || "[]");
  } catch {
    return [];
  }
}

function refreshWishCount() {
  const el = document.getElementById("wish-count");
  if (el) el.textContent = readWishIds().length;
}

async function onWishClick(event) {
  const button = event.target.closest("[data-wish]");
  if (!button) return;
  if (!isLoggedIn()) {
    location.href = loginUrl(); // wishlist needs an account
    return;
  }
  button.disabled = true;
  try {
    const nowInList = await toggleWishlist(button.dataset.wish);
    button.textContent = nowInList ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(nowInList));
    showToast(nowInList ? "Added to wishlist" : "Removed from wishlist");
  } catch (error) {
    showToast(error.message, "error");
  }
  button.disabled = false;
}

/* ---------- Form helpers ---------- */
/** Shows (or clears) the error under a field. Returns true when the field is valid. */
export function setFieldError(input, message) {
  document.getElementById(`${input.id}-error`).textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

/** Wires every [data-toggle-password="inputId"] button to show/hide that password field. */
export function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.togglePassword);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.textContent = show ? "Hide" : "Show";
      button.setAttribute("aria-pressed", String(show));
    });
  });
}
