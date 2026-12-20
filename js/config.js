/**
 * config.js - every tunable setting lives here.
 * To connect your real backend: set USE_MOCK = false and API_BASE_URL.
 */
export const CONFIG = {
  STORE_NAME: "DesiKart",
  API_BASE_URL: "http://localhost:5000/api",
  USE_MOCK: true,

  LOCALE: "en-IN",
  CURRENCY: "INR",

  FREE_SHIPPING_MIN: 499, // free delivery when payable amount is ₹499 or more
  SHIPPING_FEE: 49,
  COD_FEE: 40,
  DEFAULT_GST_RATE: 18, // used when a product has no gst field

  SALE: { title: "Republic Day Sale", endsAt: "2027-01-26T23:59:59+05:30" },

  COUPONS: {
    WELCOME10: { type: "percent", value: 10, maxDiscount: 200, minOrder: 299, label: "10% off up to ₹200 on orders above ₹299" },
    FESTIVE20: { type: "percent", value: 20, maxDiscount: 1000, minOrder: 1999, label: "20% off up to ₹1,000 on orders above ₹1,999" },
    FREESHIP: { type: "shipping", minOrder: 0, label: "Free delivery on any order" },
  },

  KEYS: {
    TOKEN: "desikart_token",
    USER: "desikart_user",
    USERS: "desikart_mock_users",
    CART: "desikart_cart",
    WISHLIST: "desikart_wishlist",
    ORDERS: "desikart_orders",
    LANG: "desikart_lang",
    THEME: "desikart_theme",
  },
};
