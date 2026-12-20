/** delivery.js - mock delivery estimate from a PIN code (replace with a courier API later). */
import { validatePin } from "./validators.js";
import { formatShortDate } from "./utils.js";

const METRO_PREFIXES = ["110", "400", "560", "600", "700", "500"]; // Delhi, Mumbai, Bengaluru, Chennai, Kolkata, Hyderabad
const REMOTE_PREFIXES = ["18", "19", "78", "79", "744"]; // J&K, North-East, Andaman

/** Adds days but skips Sundays (no deliveries). */
function addDeliveryDays(from, days) {
  const date = new Date(from);
  while (days > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) days--;
  }
  return date;
}

/** Returns null for an invalid PIN, otherwise { days, date, label }. */
export function estimateDelivery(pin, from = new Date()) {
  if (validatePin(pin)) return null;
  const p = String(pin).trim();

  let days = 5; // default
  if (METRO_PREFIXES.some((m) => p.startsWith(m))) days = 2;
  else if (REMOTE_PREFIXES.some((r) => p.startsWith(r))) days = 8;

  const date = addDeliveryDays(from, days);
  return { days, date, label: `Delivery by ${formatShortDate(date)}` };
}
