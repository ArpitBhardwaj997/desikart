/**
 * products.data.js - mock catalogue (14 products now; the full 28 come with the next group).
 * Images are generated SVG data-URIs, so nothing external can break during your demo.
 * Replace `images` with real photo URLs whenever you like.
 */
const art = (bg, emoji) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><rect width='400' height='400' fill='${bg}'/><text x='200' y='250' font-size='160' text-anchor='middle'>${emoji}</text></svg>`
  );

// P(id, name, brand, category, mrp, price, gst%, rating, reviews, stock, emoji, colour, extra)
const P = (id, name, brand, category, mrp, price, gst, rating, reviews, stock, emoji, colour, extra = {}) => ({
  id, name, brand, category, mrp, price, gst, rating, reviews, stock,
  images: [art(colour, emoji), art("#2b2d42", emoji), art("#8d99ae", emoji)], // placeholders: use real photo URLs later
  description: `${name} by ${brand}. Genuine quality, GST invoice included.`,
  ...extra,
});

export const PRODUCTS = [
  P("f1", "Cotton Chikankari Kurta", "Lucknowi Loom", "Fashion", 1999, 1199, 5, 4.4, 2312, 25, "👘", "#7a3e9d"),
  P("f2", "Banarasi Silk Saree", "Kashi Weaves", "Fashion", 7999, 4999, 5, 4.6, 1280, 8, "🥻", "#b5179e"),
  P("e1", "Wireless Earbuds with Mic", "Bolt Audio", "Electronics", 4999, 1299, 18, 4.2, 18450, 60, "🎧", "#1d3557"),
  P("e2", "43-inch Smart LED TV", "Vision India", "Electronics", 38999, 21999, 18, 4.3, 5230, 5, "📺", "#2a6f97"),
  P("h1", "Triply Pressure Cooker 5L", "Pyaara Kitchen", "Home & Kitchen", 2850, 1799, 12, 4.5, 9021, 40, "🍲", "#bc4749"),
  P("h2", "Cast Iron Tawa 12 inch", "Lohar & Sons", "Home & Kitchen", 1299, 749, 12, 4.4, 3340, 30, "🍳", "#4a4e69"),
  P("g1", "Kerala Green Cardamom 100g", "Malabar Spice Co.", "Groceries & Spices", 450, 349, 5, 4.6, 1520, 100, "🌿", "#2d6a4f"),
  P("g2", "Assam Masala Chai 500g", "Brahmaputra Tea", "Groceries & Spices", 399, 299, 5, 4.5, 7800, 0, "☕", "#6f4518"),
  P("b1", "Ashwagandha Capsules (60)", "Veda Wellness", "Beauty & Wellness", 799, 479, 12, 4.3, 6410, 70, "🌱", "#386641"),
  P("b2", "Kumkumadi Face Oil 30ml", "Ayur Roots", "Beauty & Wellness", 1099, 699, 18, 4.2, 980, 35, "🧴", "#e07a5f"),
  P("k1", "Panchatantra Stories for Children", "Bharat Books", "Books", 299, 199, 0, 4.7, 4300, 80, "📚", "#0077b6"),
  P("k2", "Indian Cooking Made Easy", "Bharat Books", "Books", 599, 399, 0, 4.4, 760, 22, "📖", "#9d4edd"),
  P("d1", "Handcrafted Brass Diya (Set of 6)", "Shubh Aarti", "Festive", 899, 549, 12, 4.6, 2210, 45, "🪔", "#e09f3e", { festive: true }),
  P("d2", "Rakhi Gift Combo with Sweets", "Pyaar Gifts", "Festive", 699, 399, 12, 4.3, 1190, 3, "🎁", "#d00000", { festive: true }),
];
