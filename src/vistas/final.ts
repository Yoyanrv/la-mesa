import { $, esc } from "../util";
import { houseG } from "../dibujos/paisajes";
import { bunting, crowdG } from "../dibujos/escenas";
import { DEST } from "../rutas/rutas";
import { LX, ROADY, bigBus, fitLand, layers, place } from "../rutas/fondo";
import { E, aspectoDe, colorOf, pname } from "../estado";
import { noise } from "../sonido/audio";
import { confetti } from "./reacciones";
import { calm } from "./efectos";
import { ambTick } from "./ritmo";

/* llegada al pueblo */
export let finTm: Reloj = 0;
export let finRaf = 0;
export function endFin() {
  clearTimeout(finTm);
  cancelAnimationFrame(finRaf);
  document.body.classList.remove("fin");
  $("#fire")?.remove();
  $("#fint")?.remove();
  const el = $("#lbus");
  if (el) {
    el.textContent = "";
    el.className = "";
    el.dataset.fx = "";
  }
  fitLand();
}
export function finale() {
  const w = E.sala.win,
    el = $("#lbus");
  if (!w || !el || calm()) {
    confetti();
    return;
  }
  const id = aspectoDe(w),
    X = LX,
    W = ROADY ? 300 : 290,
    H = (W * 54) / 76,
    tx = X - W / 2,
    ty = 876 - H * 0.925,
    k = ROADY ? 1 : 1.2,
    gx = X + (ROADY ? 70 : 210);
  const house = [
    [-300, 2.1, "#e2573f"],
    [-215, 1.7, ""],
    [150, 2.2, "#e2573f"],
    [245, 1.8, ""],
    [325, 2.3, "#e2573f"],
  ]
    .filter(([x]) => !ROADY || Math.abs(+x) < 330)
    .map(([x, a, puerta]) => houseG(X + +x * k, 822, +a * (ROADY ? 0.95 : 1.1), "#0b62ad", String(puerta)))
    .join("");
  el.dataset.fx = "fin";
  el.className = "fly";
  el.style.setProperty("--u", String(W / 76));
  layers(
    house +
      `<g>${crowdG(X - 320 * k, 826, 1.45, 7)}${crowdG(X + 175 * k, 826, 1.45, 7)}</g><g transform="translate(${gx - 150} 0)"><path d="M0 826V640M300 826V640" stroke="#fff" stroke-width="12"/><path d="M-14 640H314V590Q150 560 -14 590Z" fill="#0b62ad"/><path d="M-14 640H314V632H-14Z" fill="#ffc629"/><text x="150" y="622" font-size="${DEST().length > 12 ? 26 : 40}" font-weight="800" text-anchor="middle" fill="#fff" font-family="Bricolage Grotesque Variable,sans-serif">${esc(DEST())}</text>${bunting(-14, 314, 642, 13, 11)}</g><g class="arrive">${bigBus(colorOf(w), id, tx, ty, W)}</g>`,
    el,
  );
  document.body.classList.add("fin");
  ambTick();
  scrollTo(0, 0);
  if (ROADY) {
    const H2 = 1150,
      k2 = innerHeight / H2;
    place(k2, innerWidth / 2 - (X + 20) * k2, 0);
  }
  const t = document.createElement("div");
  t.id = "fint";
  t.innerHTML = `<p class="title sm">${w === E.myPeer ? "¡Has llegado a " + esc(DEST()) + "!" : esc(pname(w)) + " llega a " + esc(DEST())}</p><small>Toca para seguir</small>`;
  document.body.append(t);
  fireworks();
  finTm = setTimeout(() => {
    endFin();
    confetti();
  }, 5600);
  setTimeout(
    () =>
      addEventListener(
        "pointerdown",
        () => {
          if (document.body.classList.contains("fin")) {
            endFin();
            confetti();
          }
        },
        { once: true },
      ),
    700,
  );
}
export function fireworks() {
  const cv = document.createElement("canvas");
  cv.id = "fire";
  cv.setAttribute("aria-hidden", "true");
  document.body.append(cv);
  const d = Math.min(2, devicePixelRatio || 1),
    w = (cv.width = innerWidth * d),
    h = (cv.height = innerHeight * d),
    c = cv.getContext("2d"),
    Ps: { x: number; y: number; vx: number; vy: number; l: number; c: string }[] = [],
    t0 = performance.now(),
    C = ["#ffc629", "#ff6f5e", "#7fd6ff", "#fff", "#9df0a8", "#ffa6dd"];
  let nx = 900,
    last = t0;
  const top = h * 0.46,
    boom = () => {
      const x = w * (0.12 + Math.random() * 0.76),
        y = top * (0.2 + Math.random() * 0.7),
        col = C[(Math.random() * C.length) | 0],
        n = 54,
        sp = (ROADY ? 120 : 210) * d * (0.7 + Math.random() * 0.5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          s = sp * (i % 3 ? 1 : 0.6) * (0.9 + Math.random() * 0.2);
        Ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c: i % 3 ? col : "#fff" });
      }
      noise(0.35, { type: "lowpass", f: 700, f2: 120, g: 0.16 });
    };
  const st = (n: number) => {
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    if (n - t0 > nx && n - t0 < 5000) {
      boom();
      if (Math.random() < 0.4) boom();
      nx += 330 + Math.random() * 320;
    }
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    for (let i = Ps.length - 1; i >= 0; i--) {
      const p = Ps[i],
        ox = p.x,
        oy = p.y;
      p.vx *= 1 - 1.7 * dt;
      p.vy = p.vy * (1 - 1.7 * dt) + 70 * d * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.l -= dt * 0.75;
      if (p.l <= 0) {
        Ps.splice(i, 1);
        continue;
      }
      c.globalAlpha = Math.min(1, p.l * 1.6);
      c.strokeStyle = p.c;
      c.lineWidth = 2.8 * d * p.l + 0.6;
      c.beginPath();
      c.moveTo(ox - (p.x - ox) * 2, oy - (p.y - oy) * 2);
      c.lineTo(p.x, p.y);
      c.stroke();
    }
    finRaf = requestAnimationFrame(st);
  };
  finRaf = requestAnimationFrame(st);
}
