const STORAGE_KEY = "ashh66-theme";
const colors = { dark: "#090909", light: "#f4f2ec" };
const media = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set();

export function preference() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch (_) {}
  return "dark";
}

export function resolvedTheme(pref = preference()) {
  if (pref === "system") return media.matches ? "dark" : "light";
  return pref === "light" ? "light" : "dark";
}

function paint(pref = preference()) {
  const theme = resolvedTheme(pref);
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.themePreference = pref;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", colors[theme]);
  const button = document.querySelector("[data-theme-toggle]");
  if (button) {
    const next = theme === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", `Switch to ${next} theme`);
    button.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
  }
  listeners.forEach((fn) => fn(theme, pref));
}

export function setPreference(pref) {
  const apply = () => {
    try {
      localStorage.setItem(STORAGE_KEY, pref);
    } catch (_) {}
    paint(pref);
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && typeof document.startViewTransition === "function") {
    document.startViewTransition(apply);
  } else {
    apply();
  }
  return resolvedTheme(pref);
}

export function toggleTheme() {
  const next = resolvedTheme() === "dark" ? "light" : "dark";
  return setPreference(next);
}

export function onThemeChange(fn) {
  listeners.add(fn);
}

media.addEventListener("change", () => {
  if (preference() === "system") paint("system");
});

paint();
requestAnimationFrame(() => document.documentElement.classList.add("theme-ready"));

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-theme-toggle]")) toggleTheme();
});
