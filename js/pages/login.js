/** login.js - validates, calls api.login, then returns the user to the page they came from. */
import { api } from "../api.js";
import { getNextUrl, isLoggedIn, saveSession } from "../auth.js";
import { initPage, initPasswordToggles, setFieldError } from "../ui.js";
import { validateEmail } from "../validators.js";

const $ = (id) => document.getElementById(id);

await initPage();
initPasswordToggles();
if (isLoggedIn()) location.replace(getNextUrl());
$("register-link").href = "register.html" + location.search; // keep ?next= when switching pages

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("form-error").textContent = "";

  const emailOk = setFieldError($("email"), validateEmail($("email").value));
  const passwordOk = setFieldError($("password"), $("password").value ? "" : "Enter your password");
  if (!emailOk || !passwordOk) return;

  $("submit").disabled = true;
  try {
    const { token, user } = await api.login({ email: $("email").value, password: $("password").value });
    saveSession(token, user, $("remember").checked);
    location.href = getNextUrl();
  } catch (error) {
    $("form-error").textContent = error.message;
    $("submit").disabled = false;
  }
});
