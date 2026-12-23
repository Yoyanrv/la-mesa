import type { OpcionesGuagua } from "../tipos";
import { ACC, COLORES, DESIGN, MODEL, dibujaGuagua } from "../dibujos/guaguas";
import { E, cleanSk, jugador } from "../estado";

export const curSk = () => cleanSk((E.R && E.sala && jugador(E.myPeer)?.sk) || E.mySkin);
export function vistaVestidor() {
  const sk = curSk(),
    tk = new Set(
      E.R && E.sala ? E.sala.ord.filter((o) => o !== E.myPeer).map((o) => E.sala.pl[o]?.sk?.c) : [],
    ),
    bus = (o: OpcionesGuagua) => dibujaGuagua(COLORES[sk.c], { acc: sk.a, m: sk.m, d: sk.d, ...o });
  return `<div class="panel dress"><p class="lbl">Vestidor <span class="cnt">así te verán los demás</span></p><div class="drow"><div class="dprev">${bus({ fly: true })}</div><div>
   <p class="lbl">Color ${tk.size ? `<span class="cnt">los tachados ya están cogidos</span>` : ""}</p><div class="sw">${COLORES.map((c, i) => `<button type="button" data-col="${i}" class="${sk.c === i ? "sel" : ""} ${tk.has(i) ? "tk" : ""}" ${tk.has(i) ? "disabled" : ""} style="--c:${c}" aria-label="Color ${i + 1}${tk.has(i) ? ", cogido" : ""}"></button>`).join("")}</div>
   <p class="lbl">Modelo</p><div class="accs mods">${MODEL.map((n, i) => `<button type="button" data-mdl="${i}" class="${sk.m === i ? "sel" : ""}">${bus({ m: i, acc: sk.a })}<span>${n}</span></button>`).join("")}</div>
   <p class="lbl">Dibujo</p><div class="accs">${DESIGN.map((n, i) => `<button type="button" data-des="${i}" class="${sk.d === i ? "sel" : ""}">${bus({ d: i })}<span>${n}</span></button>`).join("")}</div>
   <p class="lbl">Complemento</p><div class="accs">${ACC.map(([k, n]) => `<button type="button" data-acc="${k}" class="${sk.a === k ? "sel" : ""}" title="${n}">${bus({ acc: k })}<span>${n}</span></button>`).join("")}</div></div></div></div>`;
}
