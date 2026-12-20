/** cart.js - cart actions. The cart header count refreshes via the "cart:changed" event. */
import { api } from "./api.js";

export async function getCartCount() {
  const cart = await api.getCart();
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

export async function addToCart(productId, qty = 1) {
  const cart = await api.addToCart(productId, qty); // throws "Only N left in stock" if over the limit
  window.dispatchEvent(new Event("cart:changed"));
  return cart;
}

/** Cart lines joined with full product details: [{ ...product, qty }] */
export async function getCartItems() {
  const cart = await api.getCart();
  const products = await Promise.all(cart.map((line) => api.getProduct(line.productId)));
  return cart.map((line, index) => ({ ...products[index], qty: line.qty }));
}

/** Sets a quantity. 0 removes the item. Throws if the stock limit is exceeded. */
export async function setQty(productId, qty) {
  await api.setCartQty(productId, qty);
  window.dispatchEvent(new Event("cart:changed"));
}

export async function removeItem(productId) {
  await api.removeFromCart(productId);
  window.dispatchEvent(new Event("cart:changed"));
}
