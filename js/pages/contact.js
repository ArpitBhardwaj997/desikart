/** contact.js - validates the contact form. Mock mode keeps messages in localStorage; a backend would POST /contact. */
import { initPage, setFieldError, showToast } from "../ui.js";
import { validateEmail, validateMobile, validateName } from "../validators.js";

const $ = (id) => document.getElementById(id);
const MESSAGES_KEY = "desikart_messages";

const RULES = {
  name: validateName,
  email: validateEmail,
  mobile: (value) => (value.trim() ? validateMobile(value) : ""), // optional field
  subject: (value) => (value ? "" : "Choose a subject"),
  message: (value) => (value.trim().length >= 10 ? "" : "Write at least 10 characters"),
};

function saveMessage(message) {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]");
  } catch {
    list = [];
  }
  list.push({ ...message, sentAt: new Date().toISOString() });
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(list));
}

await initPage();

$("contact-form").addEventListener("focusout", (event) => {
  const rule = RULES[event.target.id];
  if (rule && event.target.value !== "") setFieldError(event.target, rule(event.target.value));
});

$("contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  $("form-status").textContent = "";

  const valid = Object.keys(RULES).map((id) => setFieldError($(id), RULES[id]($(id).value))).every(Boolean);
  if (!valid) return;

  saveMessage(Object.fromEntries(Object.keys(RULES).map((id) => [id, $(id).value.trim()])));
  event.target.reset();
  $("form-status").textContent = "Thank you! Your message has been sent. We will reply within 2 working days.";
  showToast("Message sent");
});
