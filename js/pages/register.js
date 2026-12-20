/** register.js - validation, password strength meter, then api.register. */
import { api } from "../api.js";
import { getNextUrl, saveSession } from "../auth.js";
import { initPage, initPasswordToggles, setFieldError } from "../ui.js";
import { passwordStrength, validateEmail, validateMobile, validateName, validatePassword } from "../validators.js";

const $ = (id) => document.getElementById(id);

await initPage();
initPasswordToggles();
$("login-link").href = "login.html" + location.search;

$("password").addEventListener("input", () => {
  const value = $("password").value;
  const { score, label } = passwordStrength(value);
  $("meter-bar").dataset.score = value ? score : 0;
  $("meter-label").textContent = value ? `Password strength: ${label}` : "";
});

$("register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("form-error").textContent = "";

  const results = [
    setFieldError($("name"), validateName($("name").value)),
    setFieldError($("email"), validateEmail($("email").value)),
    setFieldError($("mobile"), validateMobile($("mobile").value)),
    setFieldError($("password"), validatePassword($("password").value)),
    setFieldError($("confirm"), $("confirm").value === $("password").value ? "" : "Passwords do not match"),
  ];
  if (results.includes(false)) return;

  $("submit").disabled = true;
  try {
    const { token, user } = await api.register({
      name: $("name").value.trim(),
      email: $("email").value.trim(),
      mobile: $("mobile").value.replace(/\s|-/g, "").replace(/^\+91/, ""),
      password: $("password").value,
    });
    saveSession(token, user, false);
    location.href = getNextUrl();
  } catch (error) {
    $("form-error").textContent = error.message;
    $("submit").disabled = false;
  }
});
