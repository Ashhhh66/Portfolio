import { profile, projects } from "./catalog.js";
import { notes } from "./notes.js";
import { resolvedTheme, setPreference, toggleTheme } from "./theme.js";

const commands = [
  { title: "Home", group: "Navigate", href: "/" },
  { title: "Selected work", group: "Navigate", href: "/#work" },
  { title: "Playground", group: "Navigate", href: "/playground/" },
  ...(Array.isArray(notes) && notes.length ? [{ title: "Notes", group: "Navigate", href: "/notes/" }] : []),
  { title: "About", group: "Navigate", href: "/about/" },
  { title: "Contact", group: "Navigate", href: "/contact/" },
  { title: "Keyboard shortcuts", group: "Navigate", run: "shortcuts" },
  ...projects.map((project) => ({
    title: project.name,
    hint: project.category,
    group: "Projects",
    href: project.href,
  })),
  { title: "Open GitHub", group: "Open", run: "github" },
  { title: "Copy email address", hint: profile.email, group: "Open", run: "email" },
  { title: "Toggle theme", group: "Appearance", run: "theme" },
  { title: "Use system appearance", group: "Appearance", run: "system" },
  { title: "Open terminal", group: "Open", run: "terminal" },
];

let dialog;
let input;
let list;
let active = 0;
let matches = commands;
let previous = null;

function ensure() {
  if (dialog) return;
  dialog = document.createElement("dialog");
  dialog.className = "palette";
  dialog.setAttribute("aria-label", "Command palette");
  dialog.innerHTML = `
    <form method="dialog">
      <input type="text" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="palette-list" placeholder="Search pages, projects, actions" />
    </form>
    <ul class="palette-list" id="palette-list" role="listbox"></ul>
    <p class="palette-hint">Arrow keys to move · Enter to open · Esc to close</p>
  `;
  document.body.append(dialog);
  input = dialog.querySelector("input");
  list = dialog.querySelector("ul");
  input.addEventListener("input", () => {
    active = 0;
    render();
  });
  input.addEventListener("keydown", onKey);
  list.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    run(matches[Number(button.dataset.index)]);
  });
  dialog.addEventListener("close", () => {
    previous?.focus();
  });
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) dialog.close();
  });
}

function filtered() {
  const query = input.value.trim().toLowerCase();
  if (!query) return commands;
  return commands.filter((command) =>
    `${command.title} ${command.hint || ""} ${command.group}`.toLowerCase().includes(query),
  );
}

function render() {
  matches = filtered();
  if (active >= matches.length) active = 0;
  list.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("li");
    empty.textContent = "No matches";
    empty.style.padding = "10px";
    empty.style.color = "var(--faint)";
    list.append(empty);
    return;
  }
  matches.forEach((command, index) => {
    const item = document.createElement("li");
    item.setAttribute("role", "presentation");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.index = String(index);
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", index === active ? "true" : "false");
    const label = document.createElement("span");
    label.textContent = command.title;
    const hint = document.createElement("small");
    hint.textContent = command.hint || command.group;
    button.append(label, hint);
    item.append(button);
    list.append(item);
  });
  list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}

function run(command) {
  if (!command) return;
  dialog.close();
  if (command.href) {
    window.location.href = command.href;
    return;
  }
  if (command.run === "github") {
    window.open(profile.github, "_blank", "noopener,noreferrer");
  } else if (command.run === "email") {
    copyEmail();
  } else if (command.run === "theme") {
    toggleTheme();
    announce(`Theme set to ${resolvedTheme()}`);
  } else if (command.run === "system") {
    setPreference("system");
    announce(`Theme following system, currently ${resolvedTheme()}`);
  } else if (command.run === "terminal") {
    window.dispatchEvent(new CustomEvent("ashh66:terminal", { detail: "open" }));
  } else if (command.run === "shortcuts") {
    window.dispatchEvent(new CustomEvent("ashh66:shortcuts"));
  }
}

function onKey(event) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!matches.length) return;
    active = (active + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
    render();
  } else if (event.key === "Enter") {
    event.preventDefault();
    run(matches[active]);
  } else if (event.key === "Home") {
    active = 0;
    render();
  } else if (event.key === "End") {
    active = Math.max(0, matches.length - 1);
    render();
  }
}

export function openPalette() {
  ensure();
  previous = document.activeElement;
  input.value = "";
  active = 0;
  render();
  if (!dialog.open) dialog.showModal();
  input.focus();
}

export async function copyEmail() {
  const value = profile.email;
  let ok = false;
  try {
    await navigator.clipboard.writeText(value);
    ok = true;
  } catch (_) {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-999px";
    document.body.append(area);
    area.select();
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    area.remove();
  }
  announce(ok ? `Copied ${value}` : "Could not copy the email address");
  return ok;
}

function announce(message) {
  let live = document.getElementById("live");
  if (!live) {
    live = document.createElement("p");
    live.id = "live";
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    document.body.append(live);
  }
  live.textContent = message;
}

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-open-palette]")) openPalette();
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (dialog?.open) dialog.close();
    else openPalette();
  }
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const original = button.textContent;
  copyEmail().then((ok) => {
    if (!ok) return;
    button.textContent = "Copied";
    window.setTimeout(() => {
      button.textContent = original;
    }, 1200);
  });
});
