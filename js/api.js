/**
 * api.js - the ONLY file that talks to a server (or to the mock database).
 * Every other module calls the `api` object at the bottom and gets back the
 * same JSON a REST backend would return, so switching = USE_MOCK = false.
 *
 * ENDPOINTS YOU WILL BUILD (send "Authorization: Bearer <token>" on protected ones)
 *   POST   /auth/register        { name, email, mobile, password }      -> { token, user }
 *   POST   /auth/login           { email, password }                    -> { token, user }
 *   GET    /products             ?search&category&minPrice&maxPrice&sort&page&limit -> { items, total, page, pages }
 *   GET    /products/:id                                                -> product
 *   GET    /cart                                                        -> [{ productId, qty }]
 *   POST   /cart                 { productId, qty }  (adds qty)         -> cart
 *   PUT    /cart/:productId      { qty }  (0 removes)                   -> cart
 *   DELETE /cart/:productId  |  DELETE /cart (clear)                    -> cart
 *   POST   /orders  [auth]       { items, address, paymentMethod, couponCode } -> order
 *   GET    /orders   [auth]                                             -> [order]
 *   GET    /orders/:id [auth]                                           -> order
 * Extra endpoints needed later: GET/POST/DELETE /wishlist, GET/PUT /users/me,
 * address CRUD under /users/me/addresses, POST /coupons/validate.
 */
import { CONFIG } from "./config.js";
import { getToken, clearSession, loginUrl } from "./auth.js";
import { calculateTotals } from "./pricing.js";
import { estimateDelivery } from "./delivery.js";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/* ---------- Single entry point ---------- */
async function request(method, path, body) {
  try {
    return CONFIG.USE_MOCK ? await mockRequest(method, path, body) : await realRequest(method, path, body);
  } catch (err) {
    // 401 = missing/expired token -> clear session and go to login
    if (err.status === 401 && !path.startsWith("/auth/")) {
      clearSession();
      location.replace(loginUrl());
    }
    throw err;
  }
}

async function realRequest(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(CONFIG.API_BASE_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message || "Something went wrong", response.status);
  return data;
}

/* ================= MOCK BACKEND (localStorage) ================= */
const { USERS, CART, ORDERS, WISHLIST } = CONFIG.KEYS;
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** NOTE: SHA-256 is for the mock only. The real backend must hash with bcrypt/argon2. */
async function sha256(text) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const publicUser = ({ passwordHash, ...rest }) => rest;

async function mockUsers() {
  let users = read(USERS, []);
  if (users.length === 0) {
    users = [{ id: "u1", name: "Demo User", email: "demo@desikart.in", mobile: "9876543210", passwordHash: await sha256("Demo@123"), addresses: [] }];
    write(USERS, users);
  }
  return users;
}

function mockCurrentUser() {
  const token = getToken() || "";
  return token.startsWith("mock.") ? read(USERS, []).find((u) => u.id === token.slice(5)) : null;
}

async function loadProducts() {
  return (await import("./data/products.data.js")).PRODUCTS; // lazy: file arrives in the next group
}

function mockListProducts(all, params) {
  const search = (params.get("search") || "").toLowerCase();
  const category = params.get("category");
  const min = Number(params.get("minPrice")) || 0;
  const max = Number(params.get("maxPrice")) || Infinity;

  let list = all.filter((p) =>
    (!search || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(search)) &&
    (!category || p.category === category) &&
    p.price >= min && p.price <= max);

  const sorters = {
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    discount: (a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp,
  };
  if (sorters[params.get("sort")]) list.sort(sorters[params.get("sort")]);

  const limit = Number(params.get("limit")) || 12;
  const page = Math.max(1, Number(params.get("page")) || 1);
  return { items: list.slice((page - 1) * limit, page * limit), total: list.length, page, pages: Math.ceil(list.length / limit) || 1 };
}

/** Sets a cart quantity (0 removes) and enforces stock. */
async function setCartQty(productId, qty) {
  const product = (await loadProducts()).find((p) => p.id === productId);
  if (!product) throw new ApiError("Product not found", 404);
  if (qty > product.stock) throw new ApiError(`Only ${product.stock} left in stock`, 400);

  let cart = read(CART, []).filter((i) => i.productId !== productId);
  if (qty > 0) cart.push({ productId, qty });
  write(CART, cart);
  return cart;
}

async function mockRequest(method, fullPath, body = {}) {
  await wait(200); // pretend network delay so loading skeletons are visible
  const [path, query] = fullPath.split("?");
  const params = new URLSearchParams(query || "");
  const need = () => mockCurrentUser() || Promise.reject(new ApiError("Please log in", 401));
  let m;

  // ----- Auth -----
  if (method === "POST" && path === "/auth/register") {
    const users = await mockUsers();
    const email = String(body.email).trim().toLowerCase();
    if (users.some((u) => u.email === email)) throw new ApiError("This email is already registered", 409);
    const user = { id: "u" + Date.now(), name: body.name, email, mobile: body.mobile, passwordHash: await sha256(body.password), addresses: [] };
    write(USERS, [...users, user]);
    return { token: "mock." + user.id, user: publicUser(user) };
  }
  if (method === "POST" && path === "/auth/login") {
    const user = (await mockUsers()).find((u) => u.email === String(body.email).trim().toLowerCase());
    if (!user || user.passwordHash !== (await sha256(body.password))) throw new ApiError("Incorrect email or password", 401);
    return { token: "mock." + user.id, user: publicUser(user) };
  }

  // ----- Products -----
  if (method === "GET" && path === "/products") return mockListProducts(await loadProducts(), params);
  if (method === "GET" && (m = path.match(/^\/products\/([\w-]+)$/))) {
    const product = (await loadProducts()).find((p) => p.id === m[1]);
    if (!product) throw new ApiError("Product not found", 404);
    return product;
  }

  // ----- Cart (works for guests too) -----
  if (method === "GET" && path === "/cart") return read(CART, []);
  if (method === "POST" && path === "/cart") {
    const existing = read(CART, []).find((i) => i.productId === body.productId);
    return setCartQty(body.productId, (existing ? existing.qty : 0) + (body.qty || 1));
  }
  if (method === "PUT" && (m = path.match(/^\/cart\/([\w-]+)$/))) return setCartQty(m[1], Number(body.qty));
  if (method === "DELETE" && (m = path.match(/^\/cart\/([\w-]+)$/))) return setCartQty(m[1], 0);
  if (method === "DELETE" && path === "/cart") {
    write(CART, []);
    return [];
  }

  // ----- Wishlist (login required; stored per browser in mock mode) -----
  if (method === "GET" && path === "/wishlist") {
    await need();
    return read(WISHLIST, []);
  }
  if (method === "POST" && path === "/wishlist") {
    await need();
    const ids = [...new Set([...read(WISHLIST, []), body.productId])];
    write(WISHLIST, ids);
    return ids;
  }
  if (method === "DELETE" && (m = path.match(/^\/wishlist\/([\w-]+)$/))) {
    await need();
    const ids = read(WISHLIST, []).filter((id) => id !== m[1]);
    write(WISHLIST, ids);
    return ids;
  }

  // ----- Orders (login required) -----
  if (method === "POST" && path === "/orders") {
    const user = await need();
    const products = await loadProducts();
    const items = body.items.map(({ productId, qty }) => {
      const p = products.find((x) => x.id === productId);
      if (!p || qty > p.stock) throw new ApiError(`${p ? p.name : "An item"} is out of stock`, 400);
      return { productId, name: p.name, image: p.images[0], price: p.price, mrp: p.mrp, gst: p.gst, qty };
    });
    // The server recalculates totals - never trust totals sent by the browser.
    const totals = calculateTotals({ items, couponCode: body.couponCode, paymentMethod: body.paymentMethod });
    const order = {
      id: "DK" + Date.now().toString().slice(-8),
      userId: user.id,
      items,
      totals,
      address: body.address,
      paymentMethod: body.paymentMethod,
      paymentInfo: body.paymentInfo || "",
      status: "Ordered",
      createdAt: new Date().toISOString(),
      estimatedDelivery: estimateDelivery(body.address.pin)?.date.toISOString(),
    };
    write(ORDERS, [order, ...read(ORDERS, [])]);
    write(CART, []);
    return order;
  }
  if (method === "GET" && path === "/orders") {
    const user = await need();
    return read(ORDERS, []).filter((o) => o.userId === user.id);
  }
  if (method === "GET" && (m = path.match(/^\/orders\/([\w-]+)$/))) {
    const user = await need();
    const order = read(ORDERS, []).find((o) => o.id === m[1] && o.userId === user.id);
    if (!order) throw new ApiError("Order not found", 404);
    return order;
  }

  throw new ApiError(`Mock endpoint not found: ${method} ${path}`, 404);
}

/* ---------- Public API used by the rest of the app ---------- */
export const api = {
  register: (data) => request("POST", "/auth/register", data),
  login: (data) => request("POST", "/auth/login", data),
  getProducts: (query = {}) => request("GET", "/products?" + new URLSearchParams(query)),
  getProduct: (id) => request("GET", `/products/${id}`),
  getCart: () => request("GET", "/cart"),
  addToCart: (productId, qty = 1) => request("POST", "/cart", { productId, qty }),
  setCartQty: (productId, qty) => request("PUT", `/cart/${productId}`, { qty }),
  removeFromCart: (productId) => request("DELETE", `/cart/${productId}`),
  clearCart: () => request("DELETE", "/cart"),
  createOrder: (data) => request("POST", "/orders", data),
  getWishlist: () => request("GET", "/wishlist"),
  addToWishlist: (productId) => request("POST", "/wishlist", { productId }),
  removeFromWishlist: (productId) => request("DELETE", `/wishlist/${productId}`),
  getOrders: () => request("GET", "/orders"),
  getOrder: (id) => request("GET", `/orders/${id}`),
};
