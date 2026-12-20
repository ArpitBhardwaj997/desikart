/**
 * pricing.js - the ONE place where cart/checkout money is calculated.
 * Prices are GST-INCLUSIVE, so GST shown = price * rate / (100 + rate).
 */
import { CONFIG } from "./config.js";
import { formatINR } from "./utils.js";

/** Checks a coupon against the current subtotal. */
export function validateCoupon(code, subtotal) {
  const key = String(code || "").trim().toUpperCase();
  if (!key) return { valid: false, message: "Enter a coupon code" };

  const coupon = CONFIG.COUPONS[key];
  if (!coupon) return { valid: false, message: "Invalid coupon code" };

  if (subtotal < coupon.minOrder) {
    return { valid: false, message: `Add ${formatINR(coupon.minOrder - subtotal)} more to use ${key}` };
  }
  return { valid: true, code: key, coupon, message: `${key} applied` };
}

/**
 * items: [{ price, mrp, qty, gst }]
 * Returns every number the cart, checkout and order summary need.
 */
export function calculateTotals({ items, couponCode = "", paymentMethod = "" }) {
  const mrpTotal = items.reduce((sum, i) => sum + i.mrp * i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  // Coupon
  const check = couponCode ? validateCoupon(couponCode, subtotal) : { valid: false, message: "" };
  let discount = 0;
  if (check.valid && check.coupon.type === "percent") {
    discount = Math.min(Math.round((subtotal * check.coupon.value) / 100), check.coupon.maxDiscount);
  }
  const payable = subtotal - discount;

  // Shipping and COD fee
  const freeByCoupon = check.valid && check.coupon.type === "shipping";
  const shipping = items.length === 0 || freeByCoupon || payable >= CONFIG.FREE_SHIPPING_MIN ? 0 : CONFIG.SHIPPING_FEE;
  const codFee = paymentMethod === "cod" ? CONFIG.COD_FEE : 0;

  // GST included in the payable amount, grouped by slab (5 / 12 / 18)
  const gstByRate = {};
  const ratio = subtotal > 0 ? payable / subtotal : 0;
  items.forEach((i) => {
    const rate = i.gst ?? CONFIG.DEFAULT_GST_RATE;
    const gst = ((i.price * i.qty * ratio) * rate) / (100 + rate);
    gstByRate[rate] = (gstByRate[rate] || 0) + gst;
  });
  const gstTotal = Object.values(gstByRate).reduce((a, b) => a + b, 0);

  return {
    mrpTotal,
    subtotal,
    productSavings: mrpTotal - subtotal,
    couponCode: check.valid ? check.code : "",
    couponMessage: check.message,
    couponValid: check.valid,
    discount,
    shipping,
    codFee,
    gstByRate,
    gstTotal: Math.round(gstTotal),
    total: payable + shipping + codFee,
    freeDeliveryLeft: Math.max(0, CONFIG.FREE_SHIPPING_MIN - payable),
    freeDeliveryProgress: Math.min(100, Math.round((payable / CONFIG.FREE_SHIPPING_MIN) * 100)),
  };
}
