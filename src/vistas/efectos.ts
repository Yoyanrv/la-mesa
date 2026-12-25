import type { Borondon, Chiringuito, Radio, Recado, Silbo } from "../tipos";
import { pantalla } from "./mesa";
import { esc } from "../util";
import { finale } from "./final";
import { T5 } from "../rutas/rutas";
import { E, guaguaDe, hostNow, pname } from "../estado";
import { revAt } from "../reglas/carrera";
import { confetti } from "./reacciones";
import { pluck, sfx } from "../sonido/audio";

/* efectos al cambiar de fase */
export let fxKey = "";
export let lastSec = -1;
export let lobN = 0;
export let revTm: NodeJS.Timeout[] = [];
export function revShow() {
  revTm.forEach(clearTimeout);
  revTm = [];
  const r = E.sala.rev,
    qk = E.sala.qn + "-" + E.sala.q.r,
    n = r.list.length;
  let z = 0;
  r.list.forEach((x, ix) => {
    const d = revAt(r, ix) - hostNow();
    if (d < -300) return;
    revTm.push(
      setTimeout(
        () => {
          if (E.sala?.ph !== "rev" || E.sala.qn + "-" + E.sala.q.r !== qk) return;
          const top = x[6] && x[10] === 5;
          if (top) {
            sfx.luna();
            flash();
            if (!r.anon && z < 3) zoomBus(x[0], x[1], z++);
          } else if (!r.anon)
            pluck([392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319][Math.min(9, n - 1 - ix)], 0, 0.11);
          else if (ix === 0) sfx.reveal();
        },
        Math.max(0, d),
      ),
    );
  });
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function flash() {
  if (calm()) return;
  const e = document.createElement("i");
  e.className = "flash";
  document.body.append(e);
  setTimeout(() => e.remove(), 900);
}
/* una respuesta del nivel más raro: la guagua de quien la dijo cruza la pantalla a toda velocidad */
export function zoomBus(id: string, ans: unknown, k: string | number) {
  if (calm() || !E.sala?.pl?.[id]) return;
  const e = document.createElement("div");
  e.className = "zoomb";
  e.setAttribute("aria-hidden", "true");
  e.style.setProperty("--k", String(k));
  e.innerHTML = `<span class="zl"><b>${esc(ans)}</b><small>${esc(T5())}, ${esc(id === E.myPeer ? "la tuya" : pname(id))}</small></span>${guaguaDe(id, { fly: true })}<i></i><i></i><i></i>`;
  document.body.append(e);
  setTimeout(() => e.remove(), 2300);
}
export function efectosDeFase() {
  if (!E.sala || E.view !== "room") return;
  const me = E.myPeer;
  if (E.sala.ph === "lobby") {
    if (lobN && E.sala.ord.length > lobN) sfx.join();
    lobN = E.sala.ord.length;
  } else lobN = 0;
  let k =
    E.sala.ph +
    "|" +
    E.sala.qn +
    "|" +
    (E.sala.q?.r || "") +
    "|" +
    (E.sala.pt?.said?.length || 0) +
    "|" +
    (E.sala.pt?.ex || 0) +
    (E.sala.rm ? "|" + E.sala.rm.f + E.sala.rm.hist.length : "") +
    (E.sala.jg ? "|" + claveJuego() : "");
  if (k === fxKey) return;
  const prev = fxKey;
  fxKey = k;
  if (!prev) return;
  if (E.sala.ph === "rm") sonidoRomeria();
  if (E.sala.ph === "jm") {
    subeSiHaceFalta(".jm .qbox");
    pantalla()?.suena(E.sala.jg.f);
  }
  if (E.sala.ph === "evt") sfx.evt();
  if (E.sala.ph === "q" && !prev.startsWith("q|")) sfx.go();
  if (E.sala.ph === "rev") revShow();
  if (E.sala.ph === "res") {
    const ev = E.sala.res.ev;
    if (ev.some((e) => e[0] === me && e[1] === "out")) sfx.out();
    else if (ev.some((e) => e[0] === me && e[1] === "motor")) sfx.lose();
    else if (ev.some((e) => e[1] === "luna")) sfx.luna();
    else sfx.reveal();
  }
  if (E.sala.ph === "pt" && E.sala.pt.boom && E.sala.pt.boom.at !== E.ptBoomAt) {
    E.ptBoomAt = E.sala.pt.boom.at;
    burn();
  } else if (E.sala.ph === "pt" && prev.startsWith("pt|")) {
    const l = E.sala.pt.said[E.sala.pt.said.length - 1];
    if (l && l[3] === 5) sfx.luna();
    else sfx.pass();
  }
  if (E.sala.ph === "pt" && prev.startsWith("lobby|")) sfx.go();
  if (E.sala.ph === "boom") burn();
  if (E.sala.ph === "cr" && !prev.startsWith("cr|")) sfx.go();
  if (E.sala.ph === "crr") {
    const ev = E.sala.crr.ev;
    if (ev.some((e) => e[0] === me && e[1] === "out")) sfx.out();
    else if (ev.some((e) => e[0] === me && e[1] === "motor")) sfx.lose();
    else sfx.reveal();
  }
  if (E.sala.ph === "over") {
    sfx.win();
    finale();
  }
}
/* cuándo ha pasado algo nuevo en un juego de mesa */
function claveJuego() {
  const j = E.sala.jg as Partial<Omit<Borondon, "f">> & Partial<Chiringuito & Radio & Recado & Silbo>;
  return [
    j.f,
    j.ron,
    j.turno,
    j.qn,
    j.p,
    j.c,
    j.pags?.length,
    j.hist?.length,
    j.tiradas,
    j.fund,
    !!j.oferta,
    JSON.stringify(j.diario?.at(-1)),
    j.ver?.filter((v) => v != null).length,
  ].join();
}
/* en el móvil, lo nuevo que hay que hacer siempre a la vista */
function subeSiHaceFalta(s: string) {
  const q = document.querySelector(s);
  if (q && q.getBoundingClientRect().top < 0)
    q.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
}
function sonidoRomeria() {
  const m = E.sala.rm;
  subeSiHaceFalta(".rom .qbox");
  if (m.f === "rol") sfx.go();
  if (m.f === "prop") sfx.pass();
  if (m.f === "voto" || m.f === "caza") sfx.evt();
  if (m.f === "recuento") sfx.reveal();
  if (m.f === "saca") {
    if (m.res[m.res.length - 1].ok) sfx.luna();
    else burn();
  }
  if (m.f === "fin") {
    if (m.fin.gana === "pueblo") {
      sfx.win();
      confetti();
    } else sfx.out();
  }
}
export const burn = () => {
  sfx.boom();
  document.body.classList.remove("shake");
  void document.body.offsetWidth;
  document.body.classList.add("shake");
};
export function tickSound() {
  if (!E.sala || E.view !== "room") return;
  const t = hostNow();
  let en = 0;
  if (E.sala.ph === "q" && t >= E.sala.q.st) en = E.sala.q.en;
  else if (E.sala.ph === "cr" && t >= E.sala.cr.st) en = E.sala.cr.en;
  else if (E.sala.ph === "pt" && !E.sala.pt.sur && t >= E.sala.pt.st) en = E.sala.pt.en;
  else if (E.sala.ph === "jm") en = E.sala.jg.en;
  if (!en) {
    lastSec = -1;
    return;
  }
  const sec = Math.ceil((en - t) / 1000);
  if (sec !== lastSec && sec > 0 && sec <= 3) sfx.tick();
  lastSec = sec;
}
