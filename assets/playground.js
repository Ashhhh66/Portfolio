import { projects } from "./catalog.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

function easingLab(root) {
  const easings = {
    linear: (t) => t,
    easeIn: (t) => t * t * t,
    easeOut: (t) => 1 - (1 - t) ** 3,
    easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  };
  const select = root.querySelector("select");
  const ball = root.querySelector(".ball");
  const path = root.querySelector("path");
  const dot = root.querySelector(".curve-dot");
  const readout = root.querySelector("[data-readout]");
  const play = root.querySelector("[data-play]");
  let frame = 0;

  const point = (t, progress) => {
    const x = 16 + t * (320 - 32);
    const y = 140 - 16 - progress * (140 - 32);
    return [x, y];
  };

  const drawCurve = () => {
    const fn = easings[select.value] || easings.linear;
    let d = "";
    for (let i = 0; i <= 48; i += 1) {
      const t = i / 48;
      const [x, y] = point(t, fn(t));
      d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    path.setAttribute("d", d);
  };

  const run = () => {
    cancelAnimationFrame(frame);
    const fn = easings[select.value] || easings.linear;
    const started = performance.now();
    const duration = reduce.matches ? 0 : 1100;
    const step = (now) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
      const progress = fn(t);
      ball.style.left = `calc(${progress * 100}% - ${progress * 28}px)`;
      const [x, y] = point(t, progress);
      dot.setAttribute("cx", x.toFixed(1));
      dot.setAttribute("cy", y.toFixed(1));
      readout.textContent = `t ${t.toFixed(2)} · progress ${progress.toFixed(2)}`;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  select.addEventListener("change", () => {
    drawCurve();
    run();
  });
  play.addEventListener("click", run);
  root.querySelector("[data-reset]").addEventListener("click", () => {
    select.value = "easeOut";
    drawCurve();
    run();
  });
  drawCurve();
  run();
}

function springLab(root) {
  const mass = root.querySelector("[data-mass]");
  const stiffness = root.querySelector("[data-stiffness]");
  const damping = root.querySelector("[data-damping]");
  const dot = root.querySelector(".spring-dot");
  const readouts = root.querySelectorAll("output");
  const position = root.querySelector("[data-readout]");
  const defaults = { mass: "1", stiffness: "120", damping: "12" };
  let x = 0;
  let v = 0;
  let target = 0;
  let last = 0;
  let frame = 0;

  const paint = () => {
    readouts[0].textContent = mass.value;
    readouts[1].textContent = stiffness.value;
    readouts[2].textContent = damping.value;
    mass.setAttribute("aria-valuenow", mass.value);
    stiffness.setAttribute("aria-valuenow", stiffness.value);
    damping.setAttribute("aria-valuenow", damping.value);
    dot.style.left = `calc(${(x + 1) * 50}% - 11px)`;
    position.textContent = `position ${x.toFixed(2)} · velocity ${v.toFixed(2)}`;
  };

  const step = (now) => {
    const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
    last = now;
    const force = -Number(stiffness.value) * (x - target) - Number(damping.value) * v;
    v += (force / Number(mass.value)) * dt;
    x += v * dt;
    paint();
    const moving = Math.abs(v) > 0.002 || Math.abs(x - target) > 0.002;
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const kick = () => {
    if (reduce.matches) {
      x = target;
      v = 0;
      paint();
      return;
    }
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(step);
    }
  };

  root.querySelector("[data-spring-go]").addEventListener("click", () => {
    target = target > 0 ? -0.82 : 0.82;
    kick();
  });
  root.querySelector("[data-reset]").addEventListener("click", () => {
    mass.value = defaults.mass;
    stiffness.value = defaults.stiffness;
    damping.value = defaults.damping;
    target = 0;
    x = 0;
    v = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    paint();
  });
  [mass, stiffness, damping].forEach((input) => input.addEventListener("input", paint));
  paint();
}

function cssLab(root) {
  const specimen = root.querySelector(".specimen");
  const pad = root.querySelector("[data-pad]");
  const gap = root.querySelector("[data-track]");
  const state = root.querySelector("[data-state]");
  const sync = () => {
    specimen.style.padding = `${pad.value}px ${Number(pad.value) + 10}px`;
    specimen.style.letterSpacing = `${gap.value}em`;
    specimen.dataset.state = state.value;
    root.querySelector("[data-pad-out]").textContent = `${pad.value}px`;
    root.querySelector("[data-track-out]").textContent = `${Number(gap.value).toFixed(2)}em`;
  };
  [pad, gap, state].forEach((input) => input.addEventListener("input", sync));
  root.querySelector("[data-reset]").addEventListener("click", () => {
    pad.value = "14";
    gap.value = "0";
    state.value = "rest";
    sync();
  });
  sync();
}

function colourLab(root) {
  const bg = root.querySelector("[data-bg]");
  const fg = root.querySelector("[data-fg]");
  const plate = root.querySelector(".swatch");
  const ratio = root.querySelector("[data-ratio]");
  const initial = { bg: bg.value, fg: fg.value };
  const channel = (hex) => {
    const value = hex.replace("#", "");
    const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
    return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) / 255);
  };
  const luminance = (hex) => {
    const linear = channel(hex).map((part) =>
      part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const paint = () => {
    plate.style.background = bg.value;
    plate.style.color = fg.value;
    const lighter = Math.max(luminance(bg.value), luminance(fg.value));
    const darker = Math.min(luminance(bg.value), luminance(fg.value));
    const score = (lighter + 0.05) / (darker + 0.05);
    const grade = score >= 7 ? "AAA" : score >= 4.5 ? "AA" : score >= 3 ? "AA large" : "below AA";
    ratio.textContent = `${score.toFixed(2)} : 1 · ${grade}`;
  };
  bg.addEventListener("input", paint);
  fg.addEventListener("input", paint);
  root.querySelector("[data-reset]").addEventListener("click", () => {
    bg.value = initial.bg;
    fg.value = initial.fg;
    paint();
  });
  paint();
}

function chartLab(root) {
  const counts = new Map();
  projects.forEach((project) => {
    counts.set(project.category, (counts.get(project.category) || 0) + 1);
  });
  const max = Math.max(...counts.values());
  const list = root.querySelector(".bars");
  const detail = root.querySelector("[data-chart-note]");
  counts.forEach((count, name) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    const track = document.createElement("div");
    track.className = "bar";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("span");
    track.append(fill);
    const value = document.createElement("span");
    value.textContent = String(count);
    button.addEventListener("click", () => {
      const names = projects.filter((project) => project.category === name).map((project) => project.name);
      detail.textContent = `${name}: ${names.join(", ")}`;
    });
    row.append(button, track, value);
    list.append(row);
    requestAnimationFrame(() => {
      fill.style.width = `${(count / max) * 100}%`;
    });
  });
}

function jsonLab(root) {
  const input = root.querySelector("textarea");
  const output = root.querySelector("pre");
  const sample = '{\n  "name": "Ashh66",\n  "openTo": "remote"\n}';
  const format = () => {
    const source = input.value.trim();
    if (!source) {
      output.textContent = "Paste JSON to format it.";
      return;
    }
    try {
      output.textContent = JSON.stringify(JSON.parse(source), null, 2);
    } catch (error) {
      output.textContent = error instanceof Error ? error.message : "Invalid JSON";
    }
  };
  root.querySelector("[data-format]").addEventListener("click", format);
  root.querySelector("[data-reset]").addEventListener("click", () => {
    input.value = sample;
    output.textContent = "Format to validate.";
  });
  input.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      format();
    }
  });
}

const labs = {
  easing: easingLab,
  spring: springLab,
  css: cssLab,
  colour: colourLab,
  chart: chartLab,
  json: jsonLab,
};

document.querySelectorAll("[data-lab]").forEach((root) => {
  const start = labs[root.dataset.lab];
  if (start) start(root);
});
