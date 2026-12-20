/** order-success.js - confirmation page, also used as the order detail view. */
import { api } from "../api.js";
import { requireAuth } from "../auth.js";
import { initPage } from "../ui.js";
import { escapeHTML, formatINR, formatShortDate } from "../utils.js";

const root = document.getElementById("success-root");

function render(order) {
  const a = order.address;
  const t = order.totals;
  const cod = order.paymentMethod === "cod";
  const delivery = order.estimatedDelivery ? `Estimated delivery: ${formatShortDate(new Date(order.estimatedDelivery))}` : "";

  root.innerHTML = `
    <p class="tick" aria-hidden="true">✔</p>
    <h1>Order placed</h1>
    <p>Thank you, ${escapeHTML(a.name)}. Your order ID is <strong>${escapeHTML(order.id)}</strong>.</p>
    <p class="ok">${escapeHTML(delivery)}</p>
    <div class="summary">
      <h2>Items</h2>
      <ul class="sum-items">${order.items.map((i) => `<li><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${formatINR(i.price * i.qty)}</span></li>`).join("")}</ul>
      <dl>
        <div><dt>Delivery</dt><dd>${t.shipping ? formatINR(t.shipping) : "FREE"}</dd></div>
        ${t.discount ? `<div><dt>Coupon (${escapeHTML(t.couponCode)})</dt><dd class="ok">− ${formatINR(t.discount)}</dd></div>` : ""}
        ${t.codFee ? `<div><dt>COD fee</dt><dd>${formatINR(t.codFee)}</dd></div>` : ""}
        <div class="total"><dt>${cod ? "Pay on delivery" : "Total paid"}</dt><dd>${formatINR(t.total)}</dd></div>
      </dl>
      <p class="muted small">Includes GST of ${formatINR(t.gstTotal)}</p>
      <h2>Payment</h2>
      <p>${escapeHTML(order.paymentInfo || order.paymentMethod)}</p>
      <h2>Delivering to</h2>
      <p>${escapeHTML(a.name)}, +91 ${escapeHTML(a.mobile)}<br>${escapeHTML(a.house)}, ${escapeHTML(a.area)}${a.landmark ? ", near " + escapeHTML(a.landmark) : ""}<br>${escapeHTML(a.city)}, ${escapeHTML(a.state)} - ${escapeHTML(a.pin)}</p>
    </div>
    <p class="row"><a class="btn" href="orders.html">My orders</a><a class="btn btn-outline" href="index.html">Continue shopping</a></p>`;
}

async function start() {
  await initPage();
  const id = new URLSearchParams(location.search).get("id");
  try {
    render(await api.getOrder(id));
  } catch (error) {
    root.innerHTML = `<div class="state"><p>We could not find that order. ${escapeHTML(error.message)}</p><a class="btn" href="orders.html">My orders</a></div>`;
  }
}

if (requireAuth()) await start();
