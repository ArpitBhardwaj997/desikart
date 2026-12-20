/** orders-page.js - order history for the logged-in user. */
import { api } from "../api.js";
import { requireAuth } from "../auth.js";
import { initPage, skeletonCards } from "../ui.js";
import { escapeHTML, formatINR, formatShortDate } from "../utils.js";

const root = document.getElementById("orders-root");

function orderHTML(order) {
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const count = order.items.reduce((sum, i) => sum + i.qty, 0);
  const delivery = order.estimatedDelivery ? `Delivery by ${formatShortDate(new Date(order.estimatedDelivery))}` : "";
  return `
    <article class="order-card">
      <div class="order-head">
        <div><strong>Order ${escapeHTML(order.id)}</strong><br><span class="muted small">Placed on ${date}</span></div>
        <span class="status">${escapeHTML(order.status)}</span>
      </div>
      <div class="order-items">
        ${order.items.slice(0, 5).map((i) => `<img src="${i.image}" alt="${escapeHTML(i.name)}" width="56" height="56" loading="lazy">`).join("")}
      </div>
      <details>
        <summary>${count} item${count > 1 ? "s" : ""}</summary>
        <ul class="sum-items">${order.items.map((i) => `<li><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${formatINR(i.price * i.qty)}</span></li>`).join("")}</ul>
      </details>
      <div class="order-foot">
        <span><strong>${formatINR(order.totals.total)}</strong> <span class="muted small">${escapeHTML(delivery)}</span></span>
        <a class="btn btn-sm btn-outline" href="order-success.html?id=${encodeURIComponent(order.id)}">View details</a>
      </div>
    </article>`;
}

async function start() {
  await initPage();
  root.innerHTML = `<div class="grid">${skeletonCards(2)}</div>`;
  try {
    const orders = await api.getOrders();
    root.innerHTML = orders.length
      ? orders.map(orderHTML).join("")
      : `<div class="state"><p>You have not placed any orders yet.</p><a class="btn" href="index.html">Start shopping</a></div>`;
  } catch (error) {
    root.innerHTML = `<div class="state"><p>Could not load orders: ${escapeHTML(error.message)}</p></div>`;
  }
}

if (requireAuth()) await start();
