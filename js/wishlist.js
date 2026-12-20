/** wishlist.js - wishlist actions. The navbar count refreshes via the "wishlist:changed" event. */
import { api } from "./api.js";

/** Adds the product if missing, removes it if present. Returns true when it is now in the wishlist. */
export async function toggleWishlist(productId) {
  const ids = await api.getWishlist();
  const next = ids.includes(productId) ? await api.removeFromWishlist(productId) : await api.addToWishlist(productId);
  window.dispatchEvent(new Event("wishlist:changed"));
  return next.includes(productId);
}

export async function removeFromWishlist(productId) {
  await api.removeFromWishlist(productId);
  window.dispatchEvent(new Event("wishlist:changed"));
}
