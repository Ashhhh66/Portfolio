import { onThemeChange } from "./theme.js";

const canvas = document.getElementById("field");
if (!canvas) {
  // Pages can omit the field. The solid page background still renders.
} else {
  const ctx = canvas.getContext("2d", { alpha: false });
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dots = [];
  let mouse = null;
  let frame = 0;
  let spacing = 32;

  const colors = () => {
    const style = getComputedStyle(document.documentElement);
    return {
      bg: style.getPropertyValue("--bg").trim() || "#090909",
      dot: style.getPropertyValue("--dot").trim() || "#3a3a36",
      hot: style.getPropertyValue("--dot-hot").trim() || "#d9d9d2",
    };
  };

  const fit = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const bw = Math.max(1, Math.round(width * dpr));
    const bh = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  };

  const layout = () => {
    const { width, height } = fit();
    spacing = width < 720 ? 36 : 32;
    dots.length = 0;
    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        dots.push({
          ox: col * spacing + spacing * 0.5,
          oy: row * spacing + spacing * 0.5,
          x: col * spacing + spacing * 0.5,
          y: row * spacing + spacing * 0.5,
        });
      }
    }
  };

  const draw = () => {
    const { width, height } = fit();
    const palette = colors();
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);
    const still = reduce.matches;
    for (const dot of dots) {
      let x = dot.ox;
      let y = dot.oy;
      let hot = 0;
      if (!still && mouse) {
        const dx = dot.ox - mouse.x;
        const dy = dot.oy - mouse.y;
        const dist = Math.hypot(dx, dy);
        const reach = 120;
        if (dist < reach && dist > 0.01) {
          const influence = 1 - dist / reach;
          const push = influence * 8;
          x += (dx / dist) * push;
          y += (dy / dist) * push;
          hot = influence;
        }
      }
      dot.x += (x - dot.x) * (still ? 1 : 0.22);
      dot.y += (y - dot.y) * (still ? 1 : 0.22);
      ctx.fillStyle = hot > 0.45 ? palette.hot : palette.dot;
      ctx.globalAlpha = 0.55 + hot * 0.45;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const tick = () => {
    draw();
    if (!reduce.matches && !document.hidden) frame = requestAnimationFrame(tick);
    else frame = 0;
  };

  const start = () => {
    if (frame || document.hidden) return;
    frame = requestAnimationFrame(tick);
  };

  layout();
  draw();
  if (!reduce.matches) start();

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      layout();
      draw();
    }, 80);
  });

  window.addEventListener("pointermove", (event) => {
    if (reduce.matches) return;
    mouse = { x: event.clientX, y: event.clientY };
    if (!frame) start();
  });

  window.addEventListener("pointerdown", (event) => {
    if (reduce.matches || event.pointerType === "mouse") return;
    mouse = { x: event.clientX, y: event.clientY };
  });

  window.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") mouse = null;
  });

  window.addEventListener("pointerleave", () => {
    mouse = null;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    start();
  });

  reduce.addEventListener("change", () => {
    mouse = null;
    layout();
    if (reduce.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      draw();
    } else start();
  });

  onThemeChange(() => draw());
}
