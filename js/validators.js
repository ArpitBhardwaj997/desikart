/**
 * validators.js - every function returns "" when valid,
 * or a human-readable error message when invalid.
 */

export function validateName(value) {
  return String(value).trim().length >= 2 ? "" : "Enter your full name (at least 2 characters)";
}

/** Indian mobile: 10 digits, first digit 6-9. An optional +91 prefix is ignored. */
export function validateMobile(value) {
  const digits = String(value).replace(/\s|-/g, "").replace(/^\+91/, "");
  return /^[6-9]\d{9}$/.test(digits) ? "" : "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9";
}

/** PIN code: exactly 6 digits, cannot start with 0. */
export function validatePin(value) {
  return /^[1-9]\d{5}$/.test(String(value).trim()) ? "" : "Enter a valid 6-digit PIN code (cannot start with 0)";
}

export function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? "" : "Enter a valid email address";
}

/** UPI VPA such as name@oksbi or 9876543210@ybl */
export function validateUPI(value) {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(String(value).trim()) ? "" : "Enter a valid UPI ID, e.g. name@bank";
}

/** Minimum 8 characters with at least one letter and one number. */
export function validatePassword(value) {
  const pw = String(value);
  if (pw.length < 8) return "Password must be at least 8 characters";
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return "Use both letters and numbers";
  return "";
}

/** Returns { score: 0-4, label } for the strength meter. */
export function passwordStrength(value) {
  const pw = String(value);
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  return { score, label: ["Too weak", "Weak", "Fair", "Good", "Strong"][score] };
}
