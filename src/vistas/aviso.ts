import { esc } from "../util";
import { tone } from "../sonido/audio";

/* Avisar de que te toca: cartel, sonido, vibración y, si la página está en segundo plano, el título parpadea */
const calma = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function capa(): HTMLElement {
  let c = document.querySelector<HTMLElement>("#capa");
  if (!c) {
    c = document.createElement("div");
    c.id = "capa";
    c.setAttribute("aria-hidden", "true");
    document.body.append(c);
  }
  return c;
}
const TITULO = document.title;
let parpadeo: ReturnType<typeof setInterval> | undefined;
export function dejaDeAvisar() {
  clearInterval(parpadeo);
  parpadeo = undefined;
  document.title = TITULO;
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) dejaDeAvisar();
});
export function avisa(texto: string, sub = "", dentro = "") {
  const c = document.createElement("div");
  c.className = "teToca";
  c.innerHTML = `${dentro}<div><b>${esc(texto)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`;
  capa().querySelector(".teToca")?.remove();
  capa().append(c);
  setTimeout(() => c.remove(), 2100);
  [659, 880, 1175].forEach((f, i) => tone(f, 0.32, { type: "triangle", g: 0.2, at: i * 0.13 }));
  try {
    navigator.vibrate?.([140, 70, 140]);
  } catch {}
  if (document.hidden && !parpadeo) {
    let k = false;
    parpadeo = setInterval(() => {
      k = !k;
      document.title = k ? "🔔 " + texto : TITULO;
    }, 900);
  }
}
/* una línea que cuenta lo que acaba de pasar y se va sola */
export function cuenta(html: string) {
  const c = capa(),
    d = document.createElement("div");
  d.className = "cuento";
  d.innerHTML = html;
  let caja = c.querySelector(".cuentos");
  if (!caja) {
    caja = document.createElement("div");
    caja.className = "cuentos";
    c.append(caja);
  }
  caja.append(d);
  while (caja.children.length > 3) caja.firstElementChild.remove();
  setTimeout(() => d.remove(), 2900);
}
type Punto = { x: number; y: number };
export const centro = (e: Element | null | undefined): Punto | null => {
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
};
/* algo que vuela de un sitio a otro; con «por», se para allí para que dé tiempo a verlo */
export function vuela(
  html: string,
  de: Punto | null,
  a: Punto | null,
  { espera = 0, por = null as Punto | null, dura = 750, quieto = 850 } = {},
) {
  if (!de || !a || calma()) return;
  const e = document.createElement("div");
  e.className = "vuela";
  e.innerHTML = html;
  capa().append(e);
  const T = (p: Punto, s: number) => `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${s})`,
    tot = por ? 450 + quieto + 450 : dura,
    pasos: Keyframe[] = por
      ? [
          { transform: T(de, 0.3), opacity: 0 },
          { transform: T(por, 1.55), opacity: 1, offset: 450 / tot, easing: "ease-in" },
          { transform: T(por, 1.55), opacity: 1, offset: (450 + quieto) / tot, easing: "ease-in" },
          { transform: T(a, 0.7), opacity: 0.6 },
        ]
      : [
          { transform: T(de, 0.4), opacity: 0 },
          { transform: T(de, 0.9), opacity: 1, offset: 0.2 },
          { transform: T(a, 0.55), opacity: 0.7 },
        ];
  const an = e.animate(pasos, {
    duration: tot,
    delay: espera,
    easing: "cubic-bezier(.3,.7,.3,1)",
    fill: "both",
  });
  an.onfinish = an.oncancel = () => e.remove();
}
