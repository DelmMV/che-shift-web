import { createShift } from "./shift.js?v=79b5d0456a16e16c";
const byId = (id) => document.getElementById(id);
const form = byId("login"),
  teamLink = byId("team-link"),
  link = byId("invite"),
  paste = byId("paste"),
  pass = byId("pass"),
  show = byId("show"),
  retry = byId("retry");
const welcome = byId("welcome"),
  root = byId("che-returns"),
  message = byId("message");
// Pages and the API are separate sites. Safari can block third-party cookies.
// Only Pages keeps a revocable device key. Local previews use HttpOnly cookies.
const api = document.querySelector('meta[name="che-api"]')?.content;
const inviteKey = "che-shift-web:invite";
const deviceKey = "che-shift-web:device:" + api;
const validKey = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
let session = "", invite = "";
if (api) {
  invite = parseInvite(location.href);
  try {
    invite ||= localStorage.getItem(inviteKey) || "";
    const saved = localStorage.getItem(deviceKey);
    if (validKey(saved)) session = saved;
  } catch {}
  window.addEventListener("storage", (event) => {
    if (loggingOut || (event.key !== deviceKey && event.key !== null)) return;
    session = validKey(event.newValue) ? event.newValue : "";
    clear();
    form.reset();
    form.hidden = true;
    refresh();
  });
}
function parseInvite(value) {
  try {
    const url = new URL(value.trim());
    if (url.origin !== location.origin || url.pathname !== new URL("./", location.href).pathname) return "";
    const key = new URLSearchParams(url.hash.slice(1)).get("join");
    return validKey(key) ? key : "";
  } catch {
    return "";
  }
}
function showLogin() {
  teamLink.hidden = !api || validKey(invite);
  link.disabled = teamLink.hidden;
  link.required = !teamLink.hidden;
  paste.hidden = !navigator.clipboard?.readText;
  form.hidden = false;
}
paste.onclick = async () => {
  try {
    const value = await navigator.clipboard.readText();
    if (parseInvite(value)) {
      link.value = value.trim();
      message.textContent = "";
      return;
    }
    message.textContent = "Скопируйте полную ссылку команды, включая часть после #join=.";
  } catch {
    message.textContent = "Нажмите и удерживайте поле ссылки, затем выберите «Вставить».";
  }
  link.focus();
};
function forgetDevice() {
  if (!api) return;
  try {
    if (localStorage.getItem(deviceKey) === session) localStorage.removeItem(deviceKey);
  } catch {}
}
function call(path, options = {}) {
  if (!api) return fetch(path, options);
  const headers = new Headers(options.headers);
  if (session) headers.set("Authorization", "Bearer " + session);
  if (path === "/api/login") headers.set("X-Che-Invite", invite);
  const controller = options.signal ? null : new AbortController();
  const timer = controller && setTimeout(() => controller.abort(), 12000);
  return fetch(api + path, {
    ...options, headers, credentials: "omit", redirect: "error", cache: "no-store",
    signal: options.signal ?? controller.signal,
  }).finally(() => clearTimeout(timer));
}
let view,
  timer,
  request,
  loggingOut = false;
function clear() {
  clearTimeout(timer);
  request?.abort();
  view?.destroy();
  view = null;
  root.hidden = true;
  welcome.hidden = false;
  retry.hidden = true;
  message.textContent = "";
}
async function logout() {
  loggingOut = true;
  forgetDevice();
  clear();
  try {
    if (!(await call("/api/logout", { method: "POST" })).ok) throw Error();
    session = "";
    if (api) {
      try { localStorage.removeItem(inviteKey); } catch {}
    }
    loggingOut = false;
    form.reset();
    showLogin();
  } catch {
    retry.hidden = false;
    message.textContent = "Выход не подтверждён. Повторите при восстановлении связи.";
  }
}
async function refresh() {
  if (loggingOut) return logout();
  clearTimeout(timer);
  request?.abort();
  const controller = (request = new AbortController());
  const limit = setTimeout(() => controller.abort(), 12000);
  retry.hidden = true;
  try {
    if (api && !session) {
      clear();
      showLogin();
      return;
    }
    const response = await call("/api/shift", { cache: "no-store", signal: controller.signal });
    if (request !== controller) return;
    if (response.status === 401) {
      forgetDevice();
      session = "";
      clear();
      showLogin();
      return;
    }
    if (!response.ok) throw Error();
    const snapshot = await response.json();
    if (controller.signal.aborted) return;
    form.hidden = welcome.hidden = true;
    root.hidden = false;
    view ??= createShift(root, logout, refresh);
    view.update(snapshot);
  } catch (error) {
    if (controller !== request) return;
    if (view) view.failed();
    else {
      welcome.hidden = false;
      root.hidden = true;
      retry.hidden = false;
      message.textContent = "Не удалось обновить смену. Проверьте соединение.";
    }
  } finally {
    clearTimeout(limit);
  }
  timer = setTimeout(refresh, 15000);
}
show.onclick = () => {
  pass.type = pass.type === "password" ? "text" : "password";
  show.textContent = pass.type === "password" ? "Показать" : "Скрыть";
};
form.onsubmit = async (event) => {
  event.preventDefault();
  if (api && !teamLink.hidden) {
    invite = parseInvite(link.value);
    if (!invite) {
      message.textContent = "Вставьте полную ссылку команды, включая часть после #join=.";
      link.focus();
      return;
    }
  }
  const submit = form.querySelector(".submit");
  submit.disabled = true;
  message.textContent = "Проверяем вход…";
  try {
    const response = await call("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: byId("user").value.trim(), password: pass.value }),
    });
    if (response.ok) {
      if (api) {
        const key = (await response.json()).session;
        if (!validKey(key)) throw Error("Invalid device key");
        session = key;
        try {
          localStorage.setItem(deviceKey, session);
          localStorage.setItem(inviteKey, invite);
        } catch {}
      }
      pass.type = "password";
      show.textContent = "Показать";
      pass.value = "";
      link.value = "";
      form.hidden = true;
      return await refresh();
    }
    if (response.status === 403 && api) {
      invite = "";
      try { localStorage.removeItem(inviteKey); } catch {}
      showLogin();
      link.value = "";
      link.focus();
    }
    message.textContent =
      response.status === 429
        ? "Слишком много попыток. Попробуйте через минуту."
        : response.status === 403 && api
          ? "Ссылка недействительна. Вставьте новую ссылку команды."
        : response.status === 401
          ? "Неверный логин или пароль."
          : "Войти не удалось. Попробуйте ещё раз.";
  } catch {
    message.textContent = api
      ? "Сервер смены не отвечает. Попробуйте другую сеть или вход без VPN."
      : "Нет связи с сервером.";
  } finally {
    submit.disabled = false;
  }
};
retry.onclick = refresh;
window.addEventListener("pagehide", () => {
  clear();
  request = null;
});
window.addEventListener("pageshow", refresh);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && view) refresh();
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
