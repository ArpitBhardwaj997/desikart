/**
 * auth.js - token storage and route guard.
 * "Remember me" ON  -> localStorage (survives closing the browser)
 * "Remember me" OFF -> sessionStorage (cleared when the tab closes)
 */
import { CONFIG } from "./config.js";

const { TOKEN, USER } = CONFIG.KEYS;

export function saveSession(token, user, remember = false) {
  clearSession();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(TOKEN, token);
  store.setItem(USER, JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem(TOKEN) || sessionStorage.getItem(TOKEN);
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER) || sessionStorage.getItem(USER));
  } catch {
    return null;
  }
}

/** Keeps the stored user in sync after a profile edit. */
export function updateStoredUser(user) {
  const store = localStorage.getItem(TOKEN) ? localStorage : sessionStorage;
  store.setItem(USER, JSON.stringify(user));
}

export const isLoggedIn = () => Boolean(getToken());

export function clearSession() {
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(TOKEN);
    s.removeItem(USER);
  });
}

export function logout() {
  clearSession();
  location.href = "index.html";
}

/** login.html?next=checkout.html so the user returns after logging in. */
export function loginUrl() {
  const page = location.pathname.split("/").pop() + location.search;
  return `login.html?next=${encodeURIComponent(page)}`;
}

/** Call at the top of protected pages (checkout, orders, profile, wishlist). */
export function requireAuth() {
  if (isLoggedIn()) return true;
  location.replace(loginUrl());
  return false;
}

/** Where to go after login. Only same-site relative pages are allowed (blocks open-redirect attacks). */
export function getNextUrl() {
  const next = new URLSearchParams(location.search).get("next") || "";
  const safe = /^[\w\-./?=&%]+$/.test(next) && !next.startsWith("//");
  return safe ? next : "index.html";
}
