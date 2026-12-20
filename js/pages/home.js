/** home.js - index.html: sale countdown, deal rows, filters, product grid with "Load more". */
import { api } from "../api.js";
import { addToCart } from "../cart.js";
import { CONFIG } from "../config.js";
import { applyTranslations } from "../i18n.js";
import { initPage, productCard, skeletonCards, showToast } from "../ui.js";
import { escapeHTML } from "../utils.js";

const CATEGORIES = ["Fashion", "Electronics", "Home & Kitchen", "Groceries & Spices", "Beauty & Wellness", "Books", "Festive"];
const $ = (selector) => document.querySelector(selector);

const query = {
  search: new URLSearchParams(location.search).get("search") || "",
  category: "",
  maxPrice: "",
  sort: "",
  page: 1,
  limit: 8,
};

/* ---------- Sale countdown ---------- */
function startCountdown() {
  const end = new Date(CONFIG.SALE.endsAt).getTime();
  $("#sale-title").textContent = CONFIG.SALE.title;
  const tick = () => {
    const left = Math.max(0, end - Date.now());
    const parts = [
      [Math.floor(left / 864e5), "days"],
      [Math.floor((left % 864e5) / 36e5), "hrs"],
      [Math.floor((left % 36e5) / 6e4), "min"],
      [Math.floor((left % 6e4) / 1e3), "sec"],
    ];
    $("#countdown").innerHTML = parts.map(([n, label]) => `<div><b>${String(n).padStart(2, "0")}</b><span>${label}</span></div>`).join("");
  };
  tick();
  setInterval(tick, 1000);
}

/* ---------- Small rows (festive deals, top rated) ---------- */
async function loadRow(selector, params) {
  const row = $(selector);
  row.innerHTML = skeletonCards(4);
  try {
    const data = await api.getProducts({ ...params, limit: 4 });
    row.innerHTML = data.items.map(productCard).join("");
    applyTranslations(row);
  } catch (err) {
    row.innerHTML = `<p class="state">Could not load products. ${escapeHTML(err.message)}</p>`;
  }
}

/* ---------- Main grid ---------- */
async function loadGrid(append = false) {
  const grid = $("#grid");
  if (!append) grid.innerHTML = skeletonCards(8);
  $("#more").hidden = true;

  try {
    const params = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== ""));
    const data = await api.getProducts(params);
    const html = data.items.map(productCard).join("");

    if (append) grid.insertAdjacentHTML("beforeend", html);
    else grid.innerHTML = data.items.length ? html : `<div class="state"><p>No products match your filters.</p><button class="btn" id="reset">Clear filters</button></div>`;

    $("#result-count").textContent = `${data.total} products`;
    $("#more").hidden = data.page >= data.pages;
    applyTranslations(grid);
  } catch (err) {
    grid.innerHTML = `<div class="state"><p>Something went wrong: ${escapeHTML(err.message)}</p><button class="btn" id="retry">Try again</button></div>`;
  }
}

function setFilter(key, value) {
  query[key] = value;
  query.page = 1;
  loadGrid();
}

/* ---------- Start ---------- */
await initPage();
startCountdown();

$("#category").innerHTML += CATEGORIES.map((c) => `<option>${escapeHTML(c)}</option>`).join("");
$("#tiles").innerHTML = CATEGORIES.map((c) => `<button class="tile" data-cat="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join("");

$("#category").addEventListener("change", (e) => setFilter("category", e.target.value));
$("#price").addEventListener("change", (e) => setFilter("maxPrice", e.target.value));
$("#sort").addEventListener("change", (e) => setFilter("sort", e.target.value));
$("#more").addEventListener("click", () => {
  query.page++;
  loadGrid(true);
});

document.addEventListener("click", async (e) => {
  const tile = e.target.closest("[data-cat]");
  if (tile) {
    $("#category").value = tile.dataset.cat;
    setFilter("category", tile.dataset.cat);
    $("#shop").scrollIntoView({ behavior: "smooth" });
  }
  if (e.target.id === "retry") loadGrid();
  if (e.target.id === "reset") {
    ["category", "price", "sort"].forEach((id) => ($(`#${id}`).value = ""));
    Object.assign(query, { search: "", category: "", maxPrice: "", sort: "", page: 1 });
    loadGrid();
  }
  const add = e.target.closest("[data-add]");
  if (add) {
    add.disabled = true;
    try {
      await addToCart(add.dataset.add);
      showToast("Added to cart");
    } catch (err) {
      showToast(err.message, "error");
    }
    add.disabled = false;
  }
});

loadRow("#deals", { category: "Festive" });
loadRow("#top-rated", { sort: "rating" });
loadGrid();
