/** checkout.js - 3 steps: Address -> Payment -> Review. Login required (no real payment is taken). */
import { api } from "../api.js";
import { getUser, requireAuth } from "../auth.js";
import { getCartItems } from "../cart.js";
import { CONFIG } from "../config.js";
import { STATES, UNION_TERRITORIES } from "../data/states.js";
import { estimateDelivery } from "../delivery.js";
import { calculateTotals } from "../pricing.js";
import { initPage, setFieldError, showToast } from "../ui.js";
import { escapeHTML, formatINR } from "../utils.js";
import { validateEmail, validateMobile, validateName, validatePin, validateUPI } from "../validators.js";

const COUPON_KEY = "desikart_coupon";
const $ = (id) => document.getElementById(id);

/* ---------- Validation rules (one per field id) ---------- */
const required = (message) => (value) => (String(value).trim() ? "" : message);

function validateExpiry(value) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim());
  if (!match) return "Use MM/YY format";
  const firstDayAfterExpiry = new Date(2000 + Number(match[2]), Number(match[1]), 1);
  return firstDayAfterExpiry > new Date() ? "" : "This card has expired";
}

const RULES = {
  name: validateName, mobile: validateMobile, email: validateEmail,
  house: required("Enter your house or flat number"), area: required("Enter your area or street"),
  city: required("Enter your city"), state: required("Select your state or UT"), pin: validatePin,
  upi: validateUPI,
  cardNumber: (v) => (/^\d{16}$/.test(v.replace(/\s/g, "")) ? "" : "Enter a 16-digit card number"),
  cardName: required("Enter the name on the card"),
  expiry: validateExpiry,
  cvv: (v) => (/^\d{3}$/.test(v) ? "" : "Enter the 3-digit CVV"),
  bank: required("Select your bank"), wallet: required("Select a wallet"),
};

const ADDRESS_IDS = ["name", "mobile", "email", "house", "area", "city", "state", "pin"];
const PAYMENT_IDS = { upi: ["upi"], card: ["cardNumber", "cardName", "expiry", "cvv"], netbanking: ["bank"], wallet: ["wallet"], cod: [] };

/** Validates every id in the list and shows all errors. Returns true if all are valid. */
const validateIds = (ids) => ids.map((id) => setFieldError($(id), RULES[id]($(id).value))).every(Boolean);

/* ---------- State ---------- */
let items = [];
let couponCode = localStorage.getItem(COUPON_KEY) || "";
let method = "upi";
let address = {};
let paymentInfo = "";

/* ---------- Form markup ---------- */
const field = (id, label, control) => `<div class="field"><label for="${id}">${label}</label>${control}<p class="error" id="${id}-error"></p></div>`;
const input = (id, attrs = "") => `<input id="${id}" ${attrs}>`;
const options = (list) => list.map((o) => `<option>${escapeHTML(o)}</option>`).join("");
const select = (id, list, placeholder) => `<select id="${id}"><option value="">${placeholder}</option>${options(list)}</select>`;

function buildForms() {
  $("address-form").innerHTML = `
    <h2>Delivery address</h2>
    ${field("name", "Full name", input("name", 'autocomplete="name"'))}
    ${field("mobile", "Mobile number", `<div class="phone"><span>+91</span>${input("mobile", 'inputmode="numeric" maxlength="10" autocomplete="tel-national"')}</div>`)}
    ${field("email", "Email", input("email", 'type="email" autocomplete="email"'))}
    ${field("house", "House / flat no.", input("house", 'autocomplete="address-line1"'))}
    ${field("area", "Area / street", input("area", 'autocomplete="address-line2"'))}
    ${field("landmark", "Landmark (optional)", input("landmark"))}
    ${field("city", "City", input("city", 'autocomplete="address-level2"'))}
    ${field("state", "State / UT", `<select id="state"><option value="">Select state or UT</option><optgroup label="States">${options(STATES)}</optgroup><optgroup label="Union Territories">${options(UNION_TERRITORIES)}</optgroup></select>`)}
    ${field("pin", "PIN code", input("pin", 'inputmode="numeric" maxlength="6" autocomplete="postal-code"'))}
    <button class="btn btn-block">Continue to payment</button>`;

  const panels = {
    upi: field("upi", "UPI ID", input("upi", 'placeholder="name@bank" autocomplete="off"')),
    card: field("cardNumber", "Card number", input("cardNumber", 'inputmode="numeric" maxlength="19" autocomplete="cc-number"')) +
      field("cardName", "Name on card", input("cardName", 'autocomplete="cc-name"')) +
      field("expiry", "Expiry (MM/YY)", input("expiry", 'maxlength="5" placeholder="MM/YY" autocomplete="cc-exp"')) +
      field("cvv", "CVV", input("cvv", 'type="password" inputmode="numeric" maxlength="3" autocomplete="cc-csc"')),
    netbanking: field("bank", "Choose your bank", select("bank", ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Punjab National Bank", "Bank of Baroda"], "Select bank")),
    wallet: field("wallet", "Choose a wallet", select("wallet", ["Paytm Wallet", "PhonePe Wallet", "Amazon Pay", "MobiKwik"], "Select wallet")),
    cod: `<p class="muted">Pay in cash when your order arrives. A COD fee of ${formatINR(CONFIG.COD_FEE)} applies.</p>`,
  };
  const labels = { upi: "UPI", card: "Credit / Debit card", netbanking: "Net Banking", wallet: "Wallets", cod: `Cash on Delivery (+${formatINR(CONFIG.COD_FEE)})` };

  $("payment-form").innerHTML = `
    <h2>Payment method</h2>
    ${Object.keys(panels).map((key) => `
      <div class="pay-option" data-option="${key}">
        <label><input type="radio" name="payment" value="${key}" ${key === method ? "checked" : ""}> ${labels[key]}</label>
        <div class="pay-panel" data-panel="${key}" ${key === method ? "" : "hidden"}>${panels[key]}</div>
      </div>`).join("")}
    <div class="row">
      <button type="button" class="btn btn-outline" data-back="1">Back</button>
      <button class="btn">Review order</button>
    </div>`;
  selectMethod(method);
}

function selectMethod(next) {
  method = next;
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== method));
  document.querySelectorAll("[data-option]").forEach((o) => o.classList.toggle("selected", o.dataset.option === method));
  renderSummary(); // COD fee appears or disappears
}

/* ---------- Summary + review ---------- */
function renderSummary() {
  const t = calculateTotals({ items, couponCode, paymentMethod: method });
  $("summary").innerHTML = `
    <h2>Order summary</h2>
    <ul class="sum-items">${items.map((i) => `<li><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${formatINR(i.price * i.qty)}</span></li>`).join("")}</ul>
    <dl>
      <div><dt>Subtotal</dt><dd>${formatINR(t.subtotal)}</dd></div>
      ${t.discount ? `<div><dt>Coupon (${escapeHTML(t.couponCode)})</dt><dd class="ok">− ${formatINR(t.discount)}</dd></div>` : ""}
      <div><dt>Delivery</dt><dd>${t.shipping ? formatINR(t.shipping) : '<span class="ok">FREE</span>'}</dd></div>
      ${t.codFee ? `<div><dt>COD fee</dt><dd>${formatINR(t.codFee)}</dd></div>` : ""}
      <div class="total"><dt>Total</dt><dd>${formatINR(t.total)}</dd></div>
    </dl>
    <p class="muted small">Includes GST of ${formatINR(t.gstTotal)}</p>`;
}

function renderReview() {
  const eta = estimateDelivery(address.pin);
  $("review-body").innerHTML = `
    <h3>Deliver to</h3>
    <p>${escapeHTML(address.name)}, +91 ${escapeHTML(address.mobile)}<br>${escapeHTML(address.house)}, ${escapeHTML(address.area)}${address.landmark ? ", near " + escapeHTML(address.landmark) : ""}<br>${escapeHTML(address.city)}, ${escapeHTML(address.state)} - ${escapeHTML(address.pin)}</p>
    <h3>Payment</h3>
    <p>${escapeHTML(paymentInfo)}</p>
    <h3>Delivery</h3>
    <p>${escapeHTML(eta ? eta.label : "")}</p>
    <h3>Items</h3>
    <ul class="sum-items">${items.map((i) => `<li><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${formatINR(i.price * i.qty)}</span></li>`).join("")}</ul>`;
}

/* ---------- Steps ---------- */
function goTo(step) {
  $("address-form").hidden = step !== 1;
  $("payment-form").hidden = step !== 2;
  $("review").hidden = step !== 3;
  [...$("steps").children].forEach((li, index) => {
    li.classList.toggle("done", index + 1 < step);
    if (index + 1 === step) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  if (step === 3) renderReview();
  window.scrollTo({ top: 0 });
}

function describePayment() {
  const value = (id) => $(id).value.trim();
  const text = {
    upi: () => `UPI: ${value("upi")}`,
    card: () => `Card ending ${value("cardNumber").replace(/\s/g, "").slice(-4)}`, // never keep the full number
    netbanking: () => `Net Banking: ${value("bank")}`,
    wallet: () => `Wallet: ${value("wallet")}`,
    cod: () => "Cash on Delivery",
  };
  return text[method]();
}

async function placeOrder() {
  $("place").disabled = true;
  try {
    const order = await api.createOrder({
      items: items.map((i) => ({ productId: i.id, qty: i.qty })),
      address,
      paymentMethod: method,
      paymentInfo,
      couponCode,
    });
    localStorage.removeItem(COUPON_KEY);
    window.dispatchEvent(new Event("cart:changed"));
    location.href = `order-success.html?id=${encodeURIComponent(order.id)}`;
  } catch (error) {
    showToast(error.message, "error");
    $("place").disabled = false;
  }
}

/* ---------- Start ---------- */
async function start() {
  await initPage();
  try {
    items = await getCartItems();
  } catch (error) {
    $("checkout-root").innerHTML = `<div class="state"><p>Could not load your cart: ${escapeHTML(error.message)}</p></div>`;
    return;
  }
  if (items.length === 0) {
    $("checkout-root").innerHTML = `<div class="state"><p>Your cart is empty.</p><a class="btn" href="index.html">Continue shopping</a></div>`;
    return;
  }

  buildForms();
  renderSummary();
  const user = getUser();
  if (user) {
    $("name").value = user.name || "";
    $("email").value = user.email || "";
    $("mobile").value = user.mobile || "";
  }
  goTo(1);

  // Inline validation when leaving a field
  $("checkout-root").addEventListener("focusout", (event) => {
    const rule = RULES[event.target.id];
    if (rule && event.target.value !== "") setFieldError(event.target, rule(event.target.value));
  });

  $("address-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateIds(ADDRESS_IDS)) return;
    address = Object.fromEntries(["name", "mobile", "email", "house", "area", "landmark", "city", "state", "pin"].map((id) => [id, $(id).value.trim()]));
    address.mobile = address.mobile.replace(/\s|-/g, "").replace(/^\+91/, "");
    goTo(2);
  });

  $("payment-form").addEventListener("change", (event) => {
    if (event.target.name === "payment") selectMethod(event.target.value);
  });

  $("payment-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateIds(PAYMENT_IDS[method])) return;
    paymentInfo = describePayment();
    goTo(3);
  });

  $("checkout-root").addEventListener("click", (event) => {
    const back = event.target.closest("[data-back]");
    if (back) goTo(Number(back.dataset.back));
  });
  $("place").addEventListener("click", placeOrder);
}

if (requireAuth()) await start();
