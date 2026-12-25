import type { Id } from "../tipos";
import { E, colorOf, personaDe } from "../estado";
import { ESCENARIOS } from "../dibujos/escenarios";
import { tone } from "../sonido/audio";
import { botonMenu, quien } from "./mesa";
import { calm } from "./efectos";

/* Lo común de los juegos a pantalla completa: el sitio de detrás, la gente y las cartas que se dan la vuelta */

/* ---- el escenario, detrás de todo: solo cambia si cambia el juego o la hora del día ---- */
function modoEscena() {
  const { sala } = E;
  if (sala.juego === "tibicenas" && sala.jg) {
    const { f, gana } = sala.jg as { f: string; gana?: string };
    return f === "noche" || f === "carta" || (f === "fin" && gana === "tibicenas") ? "noche" : "dia";
  }
  return sala.rm?.fin?.gana === "liantes" ? "gris" : "";
}
export function montaEscenario() {
  const j = E.view === "room" && E.sala && ESCENARIOS[E.sala.juego] ? E.sala.juego : "",
    modo = j ? modoEscena() : "";
  let e = document.querySelector<HTMLElement>("#escenario");
  if (!e) {
    e = document.createElement("div");
    e.id = "escenario";
    e.setAttribute("aria-hidden", "true");
    document.body.prepend(e);
  }
  document.body.classList.toggle("conEscena", !!j);
  e.className = modo;
  // el de la lluvia es el mismo dibujo con otra luz
  const k = j + (modo === "gris" ? "" : modo);
  if (e.dataset.k === k) return;
  e.dataset.k = k;
  e.innerHTML = j ? ESCENARIOS[j](modo) : "";
}

/* ---- el tiempo de los destapes ----
   Las animaciones de cada fase se cuentan desde que se vio por primera vez: si la pantalla
   se repinta a la mitad, siguen por donde iban en vez de empezar otra vez */
let visto = { k: "", t: 0 };
export function estrena(k: string) {
  const s = document.querySelector<HTMLElement>(".escena");
  if (!s) return;
  if (visto.k !== k) visto = { k, t: performance.now() };
  s.style.setProperty("--ya", `${-Math.round(performance.now() - visto.t)}ms`);
}
/* hace algo dentro de unos segundos, si para entonces no ha cambiado la fase */
export function luego(s: number, f: () => void) {
  const { k } = visto;
  setTimeout(() => visto.k === k && f(), calm() ? 0 : s * 1000);
}
/* redoble mientras se destapa: uno por carta */
export const redoble = (n: number, desde: number, cada: number) => {
  for (let i = 0; i < n; i++)
    luego(desde + i * cada, () => tone(150 + i * 25, 0.09, { type: "triangle", g: 0.2 }));
};

/* ---- piezas ---- */
/* una carta que se da la vuelta a los t segundos */
export const volteo = (dorso: string, cara: string, t: number, cls = "") =>
  `<span class="volteo ${cls}" style="--t:${t}s"><span class="vd">${dorso}</span><span class="vc">${cara}</span></span>`;
/* algo que aparece a los t segundos, y algo que se ve hasta entonces */
export const tarda = (html: string, t: number, cls = "") =>
  `<span class="tarda ${cls}" style="--t:${t}s">${html}</span>`;
export const hasta = (html: string, t: number) => `<span class="hasta" style="--t:${t}s">${html}</span>`;

export interface Ficha {
  nota?: string;
  cls?: string;
  /* atributos del botón, si se puede tocar */
  toca?: string;
  num?: number | string;
  mas?: string;
  lista?: boolean;
  /* lo que lleve pegado la cara */
  extra?: string;
  cara?: string;
}
const avatar = (id: Id, x: Ficha) =>
  `<span class="av">${x.cara || personaDe(id)}${x.num != null ? `<i class="num">${x.num}</i>` : ""}${x.mas ? `<i class="mas">${x.mas}</i>` : ""}${x.lista ? '<i class="ok">✓</i>' : ""}${x.extra || ""}</span>`;
export const ido = (id: Id) => !!E.sala.pl[id]?.off;
const clases = (id: Id, x: Ficha) =>
  `${x.cls || ""} ${id === E.myPeer ? "yo" : ""} ${ido(id) ? "ido" : ""} ${x.toca ? "toca" : ""}`;
const caja = (x: Ficha, cls: string, st: string, dentro: string) =>
  x.toca
    ? `<button type="button" class="${cls}" style="${st}" ${x.toca}>${dentro}</button>`
    : `<div class="${cls}" style="${st}">${dentro}</div>`;

/* la gente en corro; tú, abajo */
export const sitioDe = (id: Id) => {
  const L = E.sala.ord,
    yo = Math.max(0, L.indexOf(E.myPeer)),
    t = Math.PI / 2 + (2 * Math.PI * (L.indexOf(id) - yo)) / L.length;
  return { x: 50 + 41 * Math.cos(t), y: 48.5 + 40 * Math.sin(t) };
};
export const corro = (f: (id: Id) => Ficha = () => ({})) =>
  E.sala.ord
    .map((id) => {
      const x = f(id),
        p = sitioDe(id),
        n = ido(id) ? "Se ha ido" : x.nota;
      return caja(
        x,
        `gen ${clases(id, x)}`,
        `left:${p.x.toFixed(1)}%;top:${p.y.toFixed(1)}%;--c:${colorOf(id)}`,
        `${avatar(id, x)}<b>${quien(id)}</b>${n ? `<small>${n}</small>` : ""}`,
      );
    })
    .join("");
/* la gente en fila, en pequeño */
export const fila = (f: (id: Id) => Ficha = () => ({}), ids: Id[] = E.sala.ord) =>
  `<div class="fila">${ids
    .map((id) => {
      const x = f(id);
      return caja(
        x,
        `de ${clases(id, x)}`,
        `--c:${colorOf(id)}`,
        `${avatar(id, x)}<b>${quien(id)}</b>${x.nota ? `<small>${x.nota}</small>` : ""}`,
      );
    })
    .join("")}</div>`;
/* el podio, que sube al final */
export function podio(ids: Id[], pts: Record<Id, number>) {
  const puesto = (id: Id) => ids.findIndex((x) => (pts[x] || 0) === (pts[id] || 0)),
    alto = [ids[1], ids[0], ids[2]].filter(Boolean),
    resto = ids.slice(3);
  return `<div class="podios"><div class="cajones">${alto
    .map(
      (id) =>
        `<div class="caj p${puesto(id)}" style="--c:${colorOf(id)};--i:${2 - ids.indexOf(id)}">${avatar(id, {})}<b>${quien(id)}</b><span><em>${puesto(id) + 1}</em>${pts[id] || 0} ${pts[id] === 1 ? "punto" : "puntos"}</span></div>`,
    )
    .join("")}</div>${resto.length ? fila((id) => ({ num: pts[id] || 0 }), resto) : ""}</div>`;
}

/* la carta propia: solo se ve, y en grande, mientras se mantiene pulsada */
export const cartaTapada = (x: {
  dorso: string;
  dibujo: string;
  malo?: boolean;
  arriba: string;
  nombre: string;
  texto: string;
  grande: boolean;
}) =>
  `<div class="carta tib ${x.grande ? "grande" : ""}"><button type="button" class="cara" data-carta aria-label="Mantén pulsado para ver tu carta">${x.dorso}<em>${x.grande ? "Mantén pulsada" : "Mi carta"}</em></button><div class="revela ${x.malo ? "malo" : ""}">${x.dibujo}<small>${x.arriba}</small><b>${x.nombre}</b>${x.texto}</div></div>`;

export const nota = (t: string) => `<p class="pie">${t}</p>`;
interface Partes {
  /* se deja en HTML para poder destapar el título a su tiempo */
  titulo: string;
  sub?: string;
  /* entre el letrero y el centro */
  alto?: string;
  centro: string;
  carta?: string;
  pie?: string;
  cls?: string;
}
export function escena(x: Partes) {
  const t = E.sala.jg || { st: 0, en: 0 };
  return `<div class="pueblo escena ${x.cls || ""} n${E.sala.ord.length}"><div class="arriba"><div class="letrero">${x.sub ? `<small>${x.sub}</small>` : ""}<b>${x.titulo}</b>${t.en ? `<div class="bar" data-st="${t.st}" data-en="${t.en}"><b></b></div>` : ""}</div>${x.alto || ""}<!--falta--></div><div class="ruedo">${x.centro}</div><div class="abajoT">${x.carta || ""}<div class="hacer">${x.pie || ""}<!--mandos--></div></div>${botonMenu()}</div>`;
}
/* una carta que sale en medio de la pantalla, se da la vuelta y se va */
export function carton(dorso: string, cara: string, texto: string, cls = "") {
  document.querySelector(".carton")?.remove();
  const c = document.createElement("div");
  c.className = "carton " + cls;
  c.setAttribute("aria-hidden", "true");
  c.innerHTML = `${volteo(dorso, cara, 0.45)}<p>${texto}</p>`;
  document.body.append(c);
  setTimeout(() => c.remove(), 2500);
}
