import type { Juego, OpcionesGuagua } from "../tipos";
import { ACC, COLORES, DESIGN, MODEL, dibujaGuagua } from "../dibujos/guaguas";
import { N_CARAS, persona } from "../dibujos/personajes";
import { fichaDe } from "../coleccion";
import { ls } from "../util";
import { pestanas } from "./movil";
import { E, cleanSk, jugador } from "../estado";

export const curSk = () => cleanSk((E.R && E.sala && jugador(E.myPeer)?.sk) || E.mySkin);
const juegoActual = () => (E.R && E.sala ? E.sala.juego : fichaDe(ls.get<Juego>("mesa.juego", "guaguas")).id);
export function vistaVestidor() {
  const sk = curSk(),
    tk = new Set(
      E.R && E.sala ? E.sala.ord.filter((o) => o !== E.myPeer).map((o) => E.sala.pl[o]?.sk?.c) : [],
    ),
    bus = (o: OpcionesGuagua) => dibujaGuagua(COLORES[sk.c], { acc: sk.a, m: sk.m, d: sk.d, ...o });
  const listo = `<button type="button" class="listo" data-listo>Listo</button>`;
  const colores = `<p class="lbl">Color ${tk.size ? `<span class="cnt">los tachados ya están cogidos</span>` : ""}</p><div class="sw">${COLORES.map((c, i) => `<button type="button" data-col="${i}" class="${sk.c === i ? "sel" : ""} ${tk.has(i) ? "tk" : ""}" ${tk.has(i) ? "disabled" : ""} style="--c:${c}" aria-label="Color ${i + 1}${tk.has(i) ? ", cogido" : ""}"></button>`).join("")}</div>`;
  if (juegoActual() !== "guaguas")
    return `<div class="panel dress">${listo}<p class="lbl">Tu cara <span class="cnt">así te verán los demás</span></p><div class="drow"><div class="dprev plano">${persona(COLORES[sk.c], sk.p)}</div><div>${colores}
   <p class="lbl">Cara</p><div class="accs caras">${Array.from({ length: N_CARAS }, (_, i) => `<button type="button" data-per="${i}" class="${sk.p === i ? "sel" : ""}" aria-label="Cara ${i + 1}">${persona(COLORES[sk.c], i)}</button>`).join("")}</div></div></div></div>`;
  return `<div class="panel dress">${listo}<p class="lbl">Vestidor <span class="cnt">así te verán los demás</span></p><div class="drow"><div class="dprev">${bus({ fly: true })}</div><div>
   ${colores}
   ${pestanas("vest", [
     [
       "Modelo",
       `<p class="lbl">Modelo</p><div class="accs mods">${MODEL.map((n, i) => `<button type="button" data-mdl="${i}" class="${sk.m === i ? "sel" : ""}">${bus({ m: i, acc: sk.a })}<span>${n}</span></button>`).join("")}</div>`,
     ],
     [
       "Dibujo",
       `<p class="lbl">Dibujo</p><div class="accs">${DESIGN.map((n, i) => `<button type="button" data-des="${i}" class="${sk.d === i ? "sel" : ""}">${bus({ d: i })}<span>${n}</span></button>`).join("")}</div>`,
     ],
     [
       "Complemento",
       `<p class="lbl">Complemento</p><div class="accs">${ACC.map(([k, n]) => `<button type="button" data-acc="${k}" class="${sk.a === k ? "sel" : ""}" title="${n}">${bus({ acc: k })}<span>${n}</span></button>`).join("")}</div>`,
     ],
   ])}</div></div></div>`;
}
