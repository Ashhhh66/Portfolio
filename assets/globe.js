import { onThemeChange } from "./theme.js";

const canvas = document.getElementById("globe");
if (canvas) boot(canvas);

async function boot(canvas) {
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const parent = canvas.parentElement;
  const marker = { lat: 53.5, lon: -1.35, label: "South Yorkshire, UK" };
  let rings = [];
  let rotY = -marker.lon * (Math.PI / 180);
  let rotX = marker.lat * (Math.PI / 180);
  let velY = 0;
  let velX = 0;
  let dragging = false;
  let last = 0;
  let frame = 0;

  try {
    const response = await fetch("/assets/land.json");
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.rings)) rings = data.rings;
    }
  } catch (_) {
    rings = [];
  }

  const css = () => {
    const style = getComputedStyle(document.documentElement);
    return {
      text: style.getPropertyValue("--text").trim() || "#f3f3ef",
      muted: style.getPropertyValue("--muted").trim() || "#b1b1a9",
      green: style.getPropertyValue("--green").trim() || "#3c9a68",
    };
  };

  const fit = () => {
    const width = parent.clientWidth || 320;
    const height = parent.clientHeight || width;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, radius: Math.min(width, height) * 0.42 };
  };

  // Orthographic projection. Longitude spins around Y, then latitude tilts around X.
  // Positive z faces the camera. Points with z <= 0 are on the far side.
  const project = (lat, lon) => {
    const φ = (lat * Math.PI) / 180;
    const λ = (lon * Math.PI) / 180;
    const x = Math.cos(φ) * Math.sin(λ);
    const y = Math.sin(φ);
    const z = Math.cos(φ) * Math.cos(λ);
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const cx = Math.cos(rotX);
    const sx = Math.sin(rotX);
    return { x: x1, y: y * cx - z1 * sx, z: y * sx + z1 * cx };
  };

  const clip = (a, b) => {
    if (a.z <= 0 && b.z <= 0) return null;
    if (a.z > 0 && b.z > 0) return [a, b];
    const t = a.z / (a.z - b.z);
    const mid = {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: 0,
    };
    return a.z > 0 ? [a, mid] : [mid, b];
  };

  const stroke = (segments, color, alpha, width) => {
    ctx.beginPath();
    for (const [a, b] of segments) {
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const draw = () => {
    const { width, height, radius } = fit();
    const palette = css();
    const cx = width / 2;
    const cy = height / 2;
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = palette.muted;
    ctx.lineWidth = 1;
    ctx.stroke();

    const toScreen = (point) => ({
      ...point,
      sx: cx + point.x * radius,
      sy: cy - point.y * radius,
    });

    const graticule = [];
    for (let lat = -75; lat <= 75; lat += 15) {
      let previous = null;
      for (let lon = -180; lon <= 180; lon += 6) {
        const current = project(lat, lon);
        if (previous) {
          const pair = clip(previous, current);
          if (pair) graticule.push(pair.map(toScreen));
        }
        previous = current;
      }
    }
    for (let lon = -180; lon < 180; lon += 15) {
      let previous = null;
      for (let lat = -90; lat <= 90; lat += 4) {
        const current = project(lat, lon);
        if (previous) {
          const pair = clip(previous, current);
          if (pair) graticule.push(pair.map(toScreen));
        }
        previous = current;
      }
    }
    stroke(graticule, palette.muted, 0.18, 1);

    const coasts = [];
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i += 1) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        if (Math.abs(a[0] - b[0]) > 180) continue;
        const pair = clip(project(a[1], a[0]), project(b[1], b[0]));
        if (pair) coasts.push(pair.map(toScreen));
      }
    }
    stroke(coasts, palette.text, 0.72, 1);

    const pin = toScreen(project(marker.lat, marker.lon));
    if (pin.z > 0.05) {
      const placeLeft = pin.sx > width * 0.62;
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.green;
      ctx.beginPath();
      ctx.arc(pin.sx, pin.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.text;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pin.sx + (placeLeft ? -8 : 8), pin.sy - 8);
      ctx.lineTo(pin.sx + (placeLeft ? -28 : 28), pin.sy - 22);
      ctx.stroke();
      ctx.font = "12px Cascadia Mono, ui-monospace, monospace";
      ctx.fillStyle = palette.text;
      const labelWidth = ctx.measureText(marker.label).width;
      ctx.fillText(
        marker.label,
        placeLeft ? pin.sx - 32 - labelWidth : pin.sx + 32,
        pin.sy - 18,
      );
    }
    ctx.globalAlpha = 1;
  };

  const kick = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  const step = (now) => {
    const dt = Math.min(32, last ? now - last : 16);
    last = now;
    if (!dragging) {
      velY *= 0.94;
      velX *= 0.94;
      if (Math.abs(velY) < 0.00001) velY = 0;
      if (Math.abs(velX) < 0.00001) velX = 0;
      rotY += velY * dt;
      rotX = Math.max(-1.15, Math.min(1.15, rotX + velX * dt));
      if (!reduce.matches && velY === 0 && velX === 0) rotY += 0.00012 * dt;
    }
    draw();
    const moving = dragging || velY !== 0 || velX !== 0 || !reduce.matches;
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    velX = 0;
    velY = 0;
    kick();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const radius = (parent.clientWidth || 320) * 0.42;
    rotY += event.movementX / radius;
    rotX = Math.max(-1.15, Math.min(1.15, rotX - event.movementY / radius));
    velY = event.movementX / radius / 16;
    velX = -event.movementY / radius / 16;
  });

  const release = () => {
    dragging = false;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  canvas.addEventListener("keydown", (event) => {
    const stepRad = 0.08;
    if (event.key === "ArrowLeft") rotY -= stepRad;
    else if (event.key === "ArrowRight") rotY += stepRad;
    else if (event.key === "ArrowUp") rotX = Math.max(-1.15, rotX - stepRad);
    else if (event.key === "ArrowDown") rotX = Math.min(1.15, rotX + stepRad);
    else return;
    event.preventDefault();
    velX = 0;
    velY = 0;
    if (reduce.matches) draw();
  });

  new ResizeObserver(() => draw()).observe(parent);
  onThemeChange(() => draw());
  reduce.addEventListener("change", () => draw());
  draw();
  kick();
}
