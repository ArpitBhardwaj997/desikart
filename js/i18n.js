/** i18n.js - English / हिन्दी. Add data-i18n="key" to any element to translate it. */
import { CONFIG } from "./config.js";

const STRINGS = {
  en: {
    "nav.home": "Home", "nav.cart": "Cart", "nav.wishlist": "Wishlist", "nav.orders": "My Orders",
    "nav.login": "Log in", "nav.register": "Register", "nav.logout": "Log out", "nav.greeting": "Hi,",
    "search.placeholder": "Search products",
    "btn.addToCart": "Add to cart", "btn.buyNow": "Buy now", "btn.checkout": "Proceed to checkout", "btn.applyCoupon": "Apply",
    "heading.deals": "Festive deals", "heading.topRated": "Top rated", "heading.cart": "Your cart",
    "empty.cart": "Your cart is empty",
  },
  hi: {
    "nav.home": "होम", "nav.cart": "कार्ट", "nav.wishlist": "विशलिस्ट", "nav.orders": "मेरे ऑर्डर",
    "nav.login": "लॉग इन", "nav.register": "रजिस्टर करें", "nav.logout": "लॉग आउट", "nav.greeting": "नमस्ते,",
    "search.placeholder": "प्रोडक्ट खोजें",
    "btn.addToCart": "कार्ट में जोड़ें", "btn.buyNow": "अभी खरीदें", "btn.checkout": "चेकआउट करें", "btn.applyCoupon": "लगाएँ",
    "heading.deals": "त्योहार ऑफ़र", "heading.topRated": "टॉप रेटेड", "heading.cart": "आपका कार्ट",
    "empty.cart": "आपका कार्ट खाली है",
  },
};

let current = localStorage.getItem(CONFIG.KEYS.LANG) === "hi" ? "hi" : "en";

export const getLang = () => current;

export function t(key) {
  return STRINGS[current][key] ?? STRINGS.en[key] ?? key;
}

/** Translates every [data-i18n] text and [data-i18n-placeholder] input inside root. */
export function applyTranslations(root = document) {
  document.documentElement.lang = current;
  root.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
}

export function setLang(lang) {
  current = lang === "hi" ? "hi" : "en";
  localStorage.setItem(CONFIG.KEYS.LANG, current);
  applyTranslations();
}
