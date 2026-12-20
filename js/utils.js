/** utils.js - small shared helpers. */
import { CONFIG } from "./config.js";

const rupee = new Intl.NumberFormat(CONFIG.LOCALE, {
  style: "currency",
  currency: CONFIG.CURRENCY,
  maximumFractionDigits: 0,
});

/** 129999 -> "₹1,29,999" */
export function formatINR(amount) {
  return rupee.format(Math.round(Number(amount) || 0));
}

/** XSS protection: ALWAYS wrap user-provided text with this before using innerHTML. */
export function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Percentage off, rounded: (mrp 1000, price 750) -> 25 */
export function discountPercent(mrp, price) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

/** Date -> "Tue, 24 Dec" */
export function formatShortDate(date) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(date);
}
