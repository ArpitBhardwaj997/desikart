/** cart-page.js - cart lines, quantity, coupon, PIN delivery check, GST + shipping breakdown. */
import { isLoggedIn } from "../auth.js";
import { getCartItems, removeItem, setQty } from "../cart.js";
import { estimateDelivery } from "../delivery.js";
import { applyTranslations } from "../i18n.js";
import { calculateTotals, validateCoupon } from "../pricing.js";
import { initPage, showToast, skeletonCards } from "../ui.js";
import { escapeHTML, formatINR } from "../utils.js";
import { validatePin } from "../validators.js";

const COUPON_KEY = "desikart_coupon";
const root = document.getElementById("cart-root");

let items = [];
let couponCode = localStorage.getItem(COUPON_KEY) || "";
let couponNote = "";
let pin = "";
let pinNote = { text: "", isError: false };

function itemHTML(p) {
  const link = `product.html?id=${encodeURIComponent(p.id)}`;
  const name = escapeHTML(p.name);
  return `
    <li class="cart-item">
      <a href="${link}"><img src="${p.images[0]}" alt="${name}" width="90" height="90" loading="lazy"></a>
      <div>
        <h3><a href="${link}">${name}</a></h3>
        <p class="muted small">${escapeHTML(p.brand)}</p>
        <p class="price"><strong>${formatINR(p.price)}</strong> <s class="muted">${formatINR(p.mrp)}</s></p>
        <div class="cart-actions">
          <div class="qty">
            <button type="button" data-qty="${escapeHTML(p.id)}" data-delta="-1" aria-label="Decrease quantity of ${name}">−</button>
            <span>${p.qty}</span>
            <button type="button" data-qty="${escapeHTML(p.id)}" data-delta="1" aria-label="Increase quantity of ${name}" ${p.qty >= p.stock ? "disabled" : ""}>+</button>
          </div>
          <button type="button" class="link-btn" data-remove="${escapeHTML(p.id)}">Remove</button>
          <strong class="line-total">${formatINR(p.price * p.qty)}</strong>
        </div>
      </div>
    </li>`;
}

function render() {
  if (items.length === 0) {
    root.innerHTML = `<div class="state"><p data-i18n="empty.cart">Your cart is empty</p><a class="btn" href="index.html">Continue shopping</a></div>`;
    applyTranslations(root);
    return;
  }

  const t = calculateTotals({ items, couponCode });
  const gstText = Object.entries(t.gstByRate).filter(([, amount]) => amount > 0).map(([rate, amount]) => `${rate}%: ${formatINR(amount)}`).join(", ");
  const note = couponNote || (couponCode && !t.couponValid ? t.couponMessage : "");

  root.innerHTML = `
    <div class="cart-layout">
      <section aria-label="Cart items">
        <div class="free-ship">
          <p>${t.freeDeliveryLeft > 0 ? `Add <strong>${formatINR(t.freeDeliveryLeft)}</strong> more for free delivery` : "<strong>You get free delivery</strong> on this order"}</p>
          <progress max="100" value="${t.freeDeliveryProgress}" aria-label="Progress to free delivery"></progress>
        </div>
        <ul class="cart-list">${items.map(itemHTML).join("")}</ul>
        <form id="pin-form" class="pin-box" novalidate>
          <label for="pin"><strong>Check delivery date</strong></label>
          <div class="pw">
            <input id="pin" inputmode="numeric" maxlength="6" placeholder="6-digit PIN code" value="${escapeHTML(pin)}">
            <button class="btn btn-sm">Check</button>
          </div>
          <p class="${pinNote.isError ? "error" : "ok"}" role="status">${escapeHTML(pinNote.text)}</p>
        </form>
      </section>

      <aside class="summary" aria-label="Price details">
        <h2>Price details</h2>
        <dl>
          <div><dt>MRP total</dt><dd>${formatINR(t.mrpTotal)}</dd></div>
          <div><dt>Product discount</dt><dd class="ok">− ${formatINR(t.productSavings)}</dd></div>
          ${t.discount ? `<div><dt>Coupon (${escapeHTML(t.couponCode)})</dt><dd class="ok">− ${formatINR(t.discount)}</dd></div>` : ""}
          <div><dt>Delivery</dt><dd>${t.shipping ? formatINR(t.shipping) : '<span class="ok">FREE</span>'}</dd></div>
          <div class="total"><dt>Total</dt><dd>${formatINR(t.total)}</dd></div>
        </dl>
        <p class="muted small">Includes GST of ${formatINR(t.gstTotal)}${gstText ? ` (${gstText})` : ""}</p>
        <form id="coupon-form" class="coupon" novalidate>
          <label class="sr-only" for="coupon">Coupon code</label>
          <input id="coupon" placeholder="Coupon code" value="${escapeHTML(couponCode)}">
          <button class="btn btn-sm" data-i18n="btn.applyCoupon">Apply</button>
        </form>
        <p class="${t.couponValid ? "ok" : "error"}" role="status">${escapeHTML(t.couponValid ? t.couponMessage : note)}</p>
        <p class="muted small">Try WELCOME10, FESTIVE20 or FREESHIP</p>
        <button type="button" class="btn btn-block" id="checkout" data-i18n="btn.checkout">Proceed to checkout</button>
      </aside>
    </div>`;
  applyTranslations(root);
}

async function changeQty(id, delta) {
  const item = items.find((i) => i.id === id);
  const next = item.qty + delta; // a quantity of 0 removes the item
  try {
    await setQty(id, next);
  } catch (error) {
    showToast(error.message, "error");
    return;
  }
  items = next <= 0 ? items.filter((i) => i.id !== id) : items.map((i) => (i.id === id ? { ...i, qty: next } : i));
  render();
}

root.addEventListener("click", async (event) => {
  const qty = event.target.closest("[data-qty]");
  if (qty) return changeQty(qty.dataset.qty, Number(qty.dataset.delta));

  const remove = event.target.closest("[data-remove]");
  if (remove) {
    await removeItem(remove.dataset.remove);
    items = items.filter((i) => i.id !== remove.dataset.remove);
    showToast("Item removed");
    return render();
  }

  if (event.target.id === "checkout") {
    // Checkout needs login; come back to checkout.html afterwards.
    location.href = isLoggedIn() ? "checkout.html" : "login.html?next=checkout.html";
  }
});

root.addEventListener("submit", (event) => {
  event.preventDefault();

  if (event.target.id === "pin-form") {
    pin = document.getElementById("pin").value.trim();
    const error = validatePin(pin);
    const result = error ? null : estimateDelivery(pin);
    pinNote = { text: error || result.label, isError: Boolean(error) };
  }

  if (event.target.id === "coupon-form") {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const result = validateCoupon(document.getElementById("coupon").value, subtotal);
    couponCode = result.valid ? result.code : "";
    couponNote = result.valid ? "" : result.message;
    localStorage.setItem(COUPON_KEY, couponCode);
  }
  render();
});

/* ---------- Start ---------- */
await initPage();
root.innerHTML = `<div class="grid">${skeletonCards(3)}</div>`;
try {
  items = await getCartItems();
  render();
} catch (error) {
  root.innerHTML = `<div class="state"><p>Could not load your cart: ${escapeHTML(error.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
}
