import { COLORES } from "../dibujos/guaguas";
import { E, pname } from "../estado";
import { act } from "../red/conexion";
import { sfx } from "../sonido/audio";

/* reacciones */
export const RX = ["😂", "💀", "🔥", "🤡", "👏", "😱"];
export let lastRx = 0;
export function sendRx(e: number) {
  const t = Date.now();
  if (t - lastRx < 350) return;
  lastRx = t;
  act({ t: "react", e });
}
export function showRx(e: number, id: string) {
  const em = RX[e];
  if (!em) return;
  try {
    const d = document.createElement("div");
    d.className = "rxf";
    d.style.left = 8 + Math.random() * 84 + "%";
    const sp = document.createElement("span");
    sp.textContent = em;
    if (em.length > 2) sp.className = "tx";
    const nm = document.createElement("small");
    nm.textContent = id === E.myPeer ? "Tú" : pname(id);
    d.append(sp, nm);
    document.body.append(d);
    sfx.rx();
    setTimeout(() => d.remove(), 2600);
  } catch (err) {
    console.error("rx", err);
  }
}
export const rxBar = () =>
  `<div class="rxbar" role="group" aria-label="Reacciones">${RX.map((e, i) => `<button data-rx="${i}" class="${e.length > 2 ? "tx" : ""}" aria-label="Reaccionar ${e}">${e}</button>`).join("")}</div>`;
/* confeti */
export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("i");
    c.className = "cf";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = COLORES[i % COLORES.length];
    c.style.animationDelay = Math.random() * 0.8 + "s";
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.append(c);
    setTimeout(() => c.remove(), 4200);
  }
}
