/** product-page.js - product.html?id=... : gallery, price, stock, quantity, PIN check, add to cart, buy now, related items. */
import { api } from "../api.js";
import { isLoggedIn } from "../auth.js";
import { addToCart } from "../cart.js";
import { CONFIG } from "../config.js";
import { estimateDelivery } from "../delivery.js";
import { initPage, productCard, readWishIds, showToast, skeletonCards } from "../ui.js";
import { applyTranslations } from "../i18n.js";
import { discountPercent, escapeHTML, formatINR } from "../utils.js";
import { validatePin } from "../validators.js";

const root = document.getElementById("product-root");
const $ = (id) => document.getElementById(id);
let product;

function render(p) {
  const off = discountPercent(p.mrp, p.price);
  const gst = p.gst ?? CONFIG.DEFAULT_GST_RATE;
  const out = p.stock === 0;
  const wished = readWishIds().includes(p.id);
  const qtyOptions = Array.from({ length: Math.min(p.stock, 10) }, (_, i) => `<option>${i + 1}</option>`).join("");
  const stockLine = out
    ? '<p class="stock-out">Out of stock</p>'
    : p.stock <= 5 ? `<p class="stock-low">Hurry, only ${p.stock} left</p>` : '<p class="ok">In stock</p>';

  document.title = `${p.name} | ${CONFIG.STORE_NAME}`;
  root.innerHTML = `
    <p class="crumbs"><a href="index.html">Home</a> › ${escapeHTML(p.category)} › ${escapeHTML(p.name)}</p>
    <div class="product-layout">
      <section class="gallery" aria-label="Product images">
        <img id="main-img" class="main-img" src="${p.images[0]}" alt="${escapeHTML(p.name)}" width="600" height="600">
        <div class="thumbs">
          ${p.images.map((src, i) => `<button type="button" class="thumb" data-thumb="${i}" aria-pressed="${i === 0}" aria-label="Show image ${i + 1}"><img src="${src}" alt="" width="64" height="64" loading="lazy"></button>`).join("")}
        </div>
      </section>
      <section class="buy">
        <p class="muted">${escapeHTML(p.brand)}</p>
        <h1>${escapeHTML(p.name)}</h1>
        <p><span class="stars">★ ${p.rating}</span> <span class="muted">${p.reviews.toLocaleString("en-IN")} ratings</span></p>
        <p class="price-big"><strong>${formatINR(p.price)}</strong> <s class="muted">${formatINR(p.mrp)}</s> ${off ? `<span class="off">${off}% off</span>` : ""}</p>
        <p class="muted small">Inclusive of all taxes (GST ${gst}%)</p>
        ${stockLine}
        <div class="buy-row">
          ${out ? "" : `<label for="qty" class="sr-only">Quantity</label><select id="qty">${qtyOptions}</select>`}
          <button type="button" class="btn" data-action="add" ${out ? "disabled" : ""} data-i18n="btn.addToCart">Add to cart</button>
          <button type="button" class="btn btn-accent" data-action="buy" ${out ? "disabled" : ""} data-i18n="btn.buyNow">Buy now</button>
          <button type="button" class="heart" data-wish="${escapeHTML(p.id)}" aria-pressed="${wished}" aria-label="Add or remove from wishlist">${wished ? "♥" : "♡"}</button>
        </div>
        <form id="pin-form" class="pin-box" novalidate>
          <label for="pin"><strong>Check delivery date</strong></label>
          <div class="pw">
            <input id="pin" inputmode="numeric" maxlength="6" placeholder="6-digit PIN code">
            <button class="btn btn-sm">Check</button>
          </div>
          <p id="pin-note" role="status"></p>
        </form>
        <h2>About this item</h2>
        <p>${escapeHTML(p.description)}</p>
        <p class="muted small">Category: ${escapeHTML(p.category)} · Sold by ${escapeHTML(p.brand)}</p>
      </section>
    </div>
    <section id="related-section" aria-labelledby="related-h">
      <h2 id="related-h">Related products</h2>
      <div id="related" class="grid">${skeletonCards(4)}</div>
    </section>`;
  applyTranslations(root);
}

async function loadRelated(p) {
  try {
    const data = await api.getProducts({ category: p.category, limit: 5 });
    const related = data.items.filter((item) => item.id !== p.id).slice(0, 4);
    if (related.length === 0) return ($("related-section").hidden = true);
    $("related").innerHTML = related.map(productCard).join("");
    applyTranslations($("related"));
  } catch {
    $("related-section").hidden = true;
  }
}

async function addSelected(buyNow) {
  const buttons = root.querySelectorAll("[data-action]");
  buttons.forEach((b) => (b.disabled = true));
  try {
    await addToCart(product.id, Number($("qty").value)); // throws "Only N left in stock" when over the limit
    if (buyNow) location.href = isLoggedIn() ? "checkout.html" : "login.html?next=checkout.html";
    else showToast("Added to cart");
  } catch (error) {
    showToast(error.message, "error");
  }
  buttons.forEach((b) => (b.disabled = false));
}

root.addEventListener("click", async (event) => {
  const thumb = event.target.closest("[data-thumb]");
  if (thumb) {
    $("main-img").src = product.images[Number(thumb.dataset.thumb)];
    root.querySelectorAll("[data-thumb]").forEach((t) => t.setAttribute("aria-pressed", String(t === thumb)));
  }
  const action = event.target.closest("[data-action]");
  if (action) addSelected(action.dataset.action === "buy");

  const add = event.target.closest("#related [data-add]"); // "Add to cart" on related cards
  if (add) {
    try {
      await addToCart(add.dataset.add);
      showToast("Added to cart");
    } catch (error) {
      showToast(error.message, "error");
    }
  }
});

root.addEventListener("submit", (event) => {
  event.preventDefault();
  const pin = $("pin").value.trim();
  const error = validatePin(pin);
  $("pin-note").className = error ? "error" : "ok";
  $("pin-note").textContent = error || estimateDelivery(pin).label;
});

await initPage();
const id = new URLSearchParams(location.search).get("id");
root.innerHTML = `<div class="grid">${skeletonCards(2)}</div>`;
try {
  product = await api.getProduct(id);
  render(product);
  loadRelated(product);
} catch (error) {
  root.innerHTML = `<div class="state"><p>${error.status === 404 || !id ? "We could not find that product." : "Something went wrong: " + escapeHTML(error.message)}</p><a class="btn" href="index.html">Back to home</a></div>`;
}
