import "./theme.js";
import "./field.js";
import "./palette.js";
import "./terminal.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

if (document.getElementById("globe")) {
  import("./globe.js?v=2");
}

document.querySelectorAll("[data-alt]").forEach((node) => {
  if (!node.getAttribute("aria-label")) node.setAttribute("aria-label", node.dataset.alt);
});

const work = document.getElementById("work");
if (work) {
  const items = [...work.querySelectorAll("[data-category]")];
  const empty = work.querySelector(".filter-empty");
  const buttons = [...work.querySelectorAll("[data-filter]")];
  const used = new Set(items.map((item) => item.dataset.category));
  buttons.forEach((button) => {
    if (button.dataset.filter !== "all" && !used.has(button.dataset.filter)) button.hidden = true;
  });
  const apply = (name) => {
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.filter === name ? "true" : "false");
    });
    items.forEach((item) => {
      item.hidden = name !== "all" && item.dataset.category !== name;
    });
    const visible = items.some((item) => !item.hidden);
    if (empty) empty.hidden = visible;
  };
  buttons.forEach((button) => {
    button.addEventListener("click", () => apply(button.dataset.filter));
  });
}

const lightbox = document.createElement("dialog");
lightbox.className = "lightbox";
lightbox.setAttribute("aria-label", "Project screenshot");
lightbox.innerHTML = `
  <img alt="" />
  <div class="lightbox-bar">
    <button type="button" data-prev>Previous</button>
    <p class="caption"></p>
    <button type="button" data-next>Next</button>
    <button type="button" data-close>Close</button>
  </div>
`;
document.body.append(lightbox);
const lightboxImage = lightbox.querySelector("img");
const caption = lightbox.querySelector(".caption");
let gallery = [];
let galleryIndex = 0;

const showShot = (index) => {
  galleryIndex = (index + gallery.length) % gallery.length;
  const shot = gallery[galleryIndex];
  lightboxImage.src = shot.src;
  lightboxImage.alt = shot.alt;
  caption.textContent = shot.alt;
};

document.querySelectorAll("[data-gallery]").forEach((group) => {
  const shots = [...group.querySelectorAll("[data-src]")].map((node) => ({
    src: node.dataset.src,
    alt: node.dataset.alt || node.querySelector("img")?.alt || "Project screenshot",
    node,
  }));
  shots.forEach((shot, index) => {
    shot.node.addEventListener("click", () => {
      gallery = shots;
      showShot(index);
      lightbox.querySelector("[data-prev]").hidden = shots.length < 2;
      lightbox.querySelector("[data-next]").hidden = shots.length < 2;
      lightbox.showModal();
    });
  });
});

lightbox.querySelector("[data-prev]").addEventListener("click", () => showShot(galleryIndex - 1));
lightbox.querySelector("[data-next]").addEventListener("click", () => showShot(galleryIndex + 1));
lightbox.querySelector("[data-close]").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showShot(galleryIndex - 1);
  if (event.key === "ArrowRight") showShot(galleryIndex + 1);
});
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});

if (!reduce.matches) {
  document.querySelectorAll(".feature, .minor, .band, .page .prose").forEach((node) => {
    node.classList.add("reveal");
  });
}

const colophon = document.querySelector(".colophon");
if (colophon && !document.getElementById("uk-clock")) {
  const holder = document.createElement("p");
  const time = document.createElement("time");
  time.id = "uk-clock";
  time.className = "clock tip";
  time.tabIndex = 0;
  time.dataset.tip = "Europe/London, which covers South Yorkshire.";
  time.textContent = "UK —";
  holder.append(time);
  colophon.append(holder);
}
const clock = document.getElementById("uk-clock");
if (clock) {
  const paintClock = () => {
    const now = new Date();
    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      hour: "2-digit",
      minute: "2-digit",
      second: reduce.matches ? undefined : "2-digit",
      hourCycle: "h23",
    }).format(now);
    clock.textContent = `UK ${time}`;
    clock.dateTime = now.toISOString();
  };
  paintClock();
  window.setInterval(paintClock, reduce.matches ? 30000 : 1000);
}

const shortcuts = document.createElement("dialog");
shortcuts.className = "shortcuts";
shortcuts.innerHTML = `
  <h2>Keyboard</h2>
  <ul>
    <li><span>Command palette</span><kbd>Ctrl K</kbd></li>
    <li><span>This list</span><kbd>?</kbd></li>
    <li><span>Close a dialog</span><kbd>Esc</kbd></li>
    <li><span>Rotate the globe</span><kbd>Arrow keys</kbd></li>
    <li><span>Screenshot gallery</span><kbd>Left / Right</kbd></li>
  </ul>
  <form method="dialog"><button class="btn" type="submit">Close</button></form>
`;
document.body.append(shortcuts);
const openShortcuts = () => {
  if (!shortcuts.open) shortcuts.showModal();
};
window.addEventListener("ashh66:shortcuts", openShortcuts);
document.addEventListener("keydown", (event) => {
  const typing = event.target.closest("input, textarea, [contenteditable='true']");
  if (event.key === "?" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    openShortcuts();
  }
});

if (document.getElementById("labs")) import("./playground.js");
import("./notes.js").then(({ notes }) => {
  const published = Array.isArray(notes) && notes.length > 0;
  if (published) {
    document.querySelectorAll("[data-notes-link]").forEach((link) => {
      link.hidden = false;
    });
  }
  const host = document.getElementById("notes-list");
  if (!host || !published) return;
  host.replaceChildren();
  notes.forEach((note) => {
      const article = document.createElement("article");
      article.className = "lab";
      const heading = document.createElement("h2");
      heading.textContent = String(note.title || "Note");
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = String(note.date || "");
      const body = document.createElement("p");
      body.textContent = String(note.body || "");
      article.append(heading, meta, body);
      host.append(article);
    });
  });
