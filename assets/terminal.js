import { profile, projects, skills } from "./catalog.js";
import { notes } from "./notes.js";
import { resolvedTheme, setPreference, toggleTheme } from "./theme.js";

const lines = [];
const history = [];
let historyAt = -1;
let root;
let log;
let input;

const write = (text) => {
  lines.push(text);
  if (lines.length > 200) lines.shift();
  if (log) {
    log.textContent = lines.join("\n");
    log.scrollTop = log.scrollHeight;
  }
};

const help = `help        list commands
whoami      who this site is about
about       short introduction
projects    featured projects
skills      technologies used in projects
github      open GitHub
contact     email and availability
location    where I am based
playground  open the playground
${Array.isArray(notes) && notes.length ? "notes       open development notes\n" : ""}theme       switch dark and light
clear       clear this terminal
exit        close the terminal`;

function respond(raw) {
  const command = raw.trim().toLowerCase();
  if (!command) return;
  write(`> ${raw.trim()}`);
  if (command === "help") write(help);
  else if (command === "whoami") {
    write(`${profile.name}\n${profile.title}\n${profile.location}\n${profile.availability}`);
  } else if (command === "about") write(profile.about);
  else if (command === "projects") {
    write(projects.map((item) => `${item.name} — ${item.summary}`).join("\n"));
  } else if (command === "skills") {
    write(skills.join("\n"));
  } else if (command === "github") {
    write(profile.github);
    window.open(profile.github, "_blank", "noopener,noreferrer");
  } else if (command === "contact") {
    write(`${profile.email}\n${profile.github}\n${profile.availability}`);
  } else if (command === "location") write(profile.location);
  else if (command === "playground") {
    write("Opening the playground.");
    window.location.href = "/playground/";
  } else if (command === "notes") {
    write("Opening notes.");
    window.location.href = "/notes/";
  } else if (command === "66") {
    write("South Yorkshire. The marker on the globe is the county, not a street.");
  } else if (command === "theme") {
    const next = toggleTheme();
    write(`Theme is ${next}.`);
  } else if (command === "theme system") {
    setPreference("system");
    write(`Following the system appearance. Currently ${resolvedTheme()}.`);
  } else if (command === "clear") {
    lines.length = 0;
    if (log) log.textContent = "";
  } else if (command === "exit") closeTerminal();
  else write("Unknown command. Type help.");
}

function ensure() {
  if (root) return;
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "term-toggle";
  toggle.textContent = "Terminal";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "terminal");

  root = document.createElement("section");
  root.id = "terminal";
  root.className = "term";
  root.hidden = true;
  root.setAttribute("aria-label", "Interactive terminal");
  root.innerHTML = `
    <div class="term-bar"><span>ashh66 — simulated</span><button type="button" data-term-close>Close</button></div>
    <pre class="term-log" aria-live="polite"></pre>
    <form class="term-form">
      <span aria-hidden="true">&gt;</span>
      <label class="sr-only" for="term-input">Terminal command</label>
      <input id="term-input" name="command" autocomplete="off" spellcheck="false" />
    </form>
  `;
  document.body.append(toggle, root);
  log = root.querySelector(".term-log");
  input = root.querySelector("input");
  write("Type help. This terminal does not run system commands.");

  toggle.addEventListener("click", () => {
    if (root.hidden) openTerminal();
    else closeTerminal();
  });
  root.querySelector("[data-term-close]").addEventListener("click", closeTerminal);
  root.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    if (value.trim()) {
      history.unshift(value);
      if (history.length > 50) history.pop();
    }
    historyAt = -1;
    respond(value);
    input.value = "";
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) return;
      historyAt = Math.min(history.length - 1, historyAt + 1);
      input.value = history[historyAt];
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyAt <= 0) {
        historyAt = -1;
        input.value = "";
        return;
      }
      historyAt -= 1;
      input.value = history[historyAt];
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeTerminal();
    }
  });
}

export function openTerminal() {
  ensure();
  root.hidden = false;
  document.querySelector(".term-toggle")?.setAttribute("aria-expanded", "true");
  input.focus();
}

export function closeTerminal() {
  if (!root) return;
  root.hidden = true;
  document.querySelector(".term-toggle")?.setAttribute("aria-expanded", "false");
  document.querySelector(".term-toggle")?.focus();
}

window.addEventListener("ashh66:terminal", (event) => {
  if (event.detail === "open") openTerminal();
});

ensure();
