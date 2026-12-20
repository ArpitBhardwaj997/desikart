/** wishlist-page.js - list saved products, move to cart, remove. Login required. */
import { api } from "../api.js";
import { requireAuth } from "../auth.js";
import { addToCart } from "../cart.js";
import { initPage, showToast, skeletonCards } from "../ui.js";
import { escapeHTML, formatINR } from "../utils.js";
import { removeFromWishlist } from "../wishlist.js";

let products = [];
const root = document.getElementById("wish-root");

function cardHTML(p) {
  const link = `product.html?id=${encodeURIComponent(p.id)}`;
  return `
    <article class="card">
      <a class="card-img" href="${link}"><img src="${p.images[0]}" alt="${escapeHTML(p.name)}" width="400" height="400" loading="lazy"></a>
      <div class="card-body">
        <p class="muted small">${escapeHTML(p.brand)}</p>
        <h3><a href="${link}">${escapeHTML(p.name)}</a></h3>
        <p class="price"><strong>${formatINR(p.price)}</strong> <s class="muted">${formatINR(p.mrp)}</s></p>
        ${p.stock === 0 ? '<p class="stock-out">Out of stock</p>' : ""}
        <button class="btn btn-block" data-move="${escapeHTML(p.id)}" ${p.stock === 0 ? "disabled" : ""}>Move to cart</button>
        <button class="btn btn-outline btn-block" data-unwish="${escapeHTML(p.id)}">Remove</button>
      </div>
    </article>`;
}

function render() {
  root.innerHTML = products.length
    ? `<div class="grid">${products.map(cardHTML).join("")}</div>`
    : `<div class="state"><p>Your wishlist is empty. Tap the heart on any product to save it here.</p><a class="btn" href="index.html">Browse products</a></div>`;
}

async function start() {
  await initPage();
  root.innerHTML = `<div class="grid">${skeletonCards(4)}</div>`;
  try {
    const ids = await api.getWishlist();
    products = await Promise.all(ids.map((id) => api.getProduct(id)));
    render();
  } catch (error) {
    root.innerHTML = `<div class="state"><p>Could not load your wishlist: ${escapeHTML(error.message)}</p></div>`;
  }

  root.addEventListener("click", async (event) => {
    const move = event.target.closest("[data-move]");
    const remove = event.target.closest("[data-unwish]");
    const id = (move || remove)?.dataset.move || remove?.dataset.unwish;
    if (!id) return;
    try {
      if (move) {
        await addToCart(id); // throws if stock limit is reached
        showToast("Moved to cart");
      } else {
        showToast("Removed from wishlist");
      }
      await removeFromWishlist(id);
      products = products.filter((p) => p.id !== id);
      render();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
}

if (requireAuth()) await start();
