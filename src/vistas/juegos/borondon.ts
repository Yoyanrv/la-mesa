import type { Borondon, CartaIsla, Id, PrivadoBorondon } from "../../tipos";
import { E, colorOf, personaDe, pname } from "../../estado";
import { act } from "../../red/conexion";
import { puntos, turnoDe } from "../../juegos/borondon";
import {
  COSTE,
  TAMANOS,
  TOPE,
  cambios,
  caminos,
  cruces,
  cuantas,
  isla,
  llega,
  valeCasa,
  valePista,
  valePueblo,
} from "../../juegos/isla";
import { esc } from "../../util";
import {
  CANTO,
  COSAS,
  DEFS,
  DORSO,
  GIRO,
  LADRON,
  TERRENO,
  barco,
  ciudad,
  cosa,
  cubo,
  dado,
  icarta,
  linea,
  naipe,
  poblado,
} from "../../dibujos/isla";
import { noise, pluck, sfx, tone } from "../../sonido/audio";
import { avisa, capa, centro, cuenta, dejaDeAvisar, vuela } from "../aviso";
import { confetti } from "../reacciones";
import { calm } from "../efectos";
import { render } from "../dibujar";
import { PANTALLAS, type Marco, botonMenu, juego, plural, quien } from "../mesa";

const J = () => E.sala.jg as Borondon;
const P = () => E.privJ as PrivadoBorondon | null;
const juega = () => J().orden.includes(E.myPeer);
const mio = () => turnoDe(J()) === E.myPeer;
const G = () => isla(J());
const cero = () => [0, 0, 0, 0, 0];
const total = (m: number[]) => m.reduce((a, b) => a + b, 0);

/* lo que se está eligiendo en este móvil y aún no se ha enviado */
type Modo = "" | "pista" | "casa" | "pueblo" | "calima" | "trato" | "cosecha" | "acaparar" | "cartas";
const mano = { modo: "" as Modo, sitio: -1, da: cero(), pide: cero(), clave: "", visto: false };
function limpiaMano() {
  Object.assign(mano, { modo: "", sitio: -1, da: cero(), pide: cero() });
}
function repasaMano() {
  const j = J(),
    k = [j.f, j.turno, j.fund, j.ultima, j.tiradas].join();
  if (k !== mano.clave) {
    limpiaMano();
    mano.clave = k;
    mano.visto = false;
  }
  if (!mio()) return;
  if (j.f === "fundar") mano.modo = j.ultima == null ? "casa" : "pista";
  else if (j.f === "calima") mano.modo = "calima";
  else if (j.f === "juega" && j.gratis) mano.modo = "pista";
}
function sitios(): number[] {
  const j = J(),
    yo = E.myPeer,
    f = j.f === "fundar";
  if (!mio()) return [];
  if (mano.modo === "casa") return cruces(j, (v) => valeCasa(j, yo, v, f));
  if (mano.modo === "pista") return caminos(j, (e) => valePista(j, yo, e, f ? j.ultima : undefined));
  if (mano.modo === "pueblo") return cruces(j, (v) => valePueblo(j, yo, v));
  if (mano.modo === "calima")
    return G()
      .HEX.map((_, h) => h)
      .filter((h) => h !== j.calima);
  return [];
}

/* la lupa del móvil: el mapa se acerca y se arrastra con el dedo */
const lupa = { si: false, x: 0, y: 0 };

/* ---- el tablero, visto desde la silla ----
   La isla es plana, pero se mira inclinada: lo de atrás sale más pequeño y las piezas quedan de pie.
   Todo pasa por «mira», que lleva un punto de la isla a la pantalla */
const f2 = (n: number) => n.toFixed(2);
/* de pie, el móvil es estrecho: ahí se inclina menos para no perder sitio */
const aplasta = () => (innerHeight > innerWidth ? 0.93 : 0.78);
const mira = (x: number, y: number) => {
  const s = 1 + (y / G().HEX.at(-1).y) * 0.085;
  return { x: x * s, y: y * (1 + (s - 1) / 2) * aplasta(), s };
};
const en = (x: number, y: number, dy = 0) => {
  const p = mira(x, y);
  return `translate(${f2(p.x)} ${f2(p.y + dy)}) scale(${p.s.toFixed(3)})`;
};
const medio = (e: number) => {
  const { a, b } = G().CAMINOS[e];
  return [(G().CRUCES[a].x + G().CRUCES[b].x) / 2, (G().CRUCES[a].y + G().CRUCES[b].y) / 2];
};
const tramo = (e: number, dy = 0, corta = 0.17) => {
  const { a, b } = G().CAMINOS[e],
    A = mira(G().CRUCES[a].x, G().CRUCES[a].y),
    B = mira(G().CRUCES[b].x, G().CRUCES[b].y),
    m = (p: number, q: number, t: number) => p + (q - p) * t;
  return `M${f2(m(A.x, B.x, corta))} ${f2(m(A.y, B.y, corta) + dy)}L${f2(m(A.x, B.x, 1 - corta))} ${f2(m(A.y, B.y, 1 - corta) + dy)}`;
};
/* un listón de madera pintado: el canto por debajo y la luz por arriba */
const pista = (e: number, c: string, cls = "") =>
  `<g class="${cls}" data-pieza="p${e}" stroke-linecap="round" fill="none"><path d="${tramo(e, 0.09)}" stroke="#000" stroke-opacity=".28" stroke-width=".27"/><path d="${tramo(e, 0.03)}" stroke="#17253f" stroke-width=".25"/><path d="${tramo(e, 0.03)}" stroke="${c}" stroke-width=".18"/><path d="${tramo(e, 0.03)}" stroke="#000" stroke-opacity=".32" stroke-width=".18"/><path d="${tramo(e, -0.045)}" stroke="${c}" stroke-width=".15"/><path d="${tramo(e, -0.075, 0.21)}" stroke="#fff" stroke-opacity=".5" stroke-width=".035"/></g>`;
const casa = (v: number, n: number, c: string, cls = "") =>
  `<g transform="${en(G().CRUCES[v].x, G().CRUCES[v].y, -0.07)}"><g class="${cls}" data-pieza="c${v}"><g transform="scale(1.12)">${n === 2 ? ciudad(c) : poblado(c)}</g></g></g>`;
/* un hexágono puesto en la isla, con su perspectiva */
const losa = (cx: number, cy: number, r: number, dy: number, resto: string) =>
  `<polygon points="${[0, 1, 2, 3, 4, 5]
    .map((i) => {
      const t = ((60 * i + 30) * Math.PI) / 180,
        p = mira(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
      return `${f2(p.x)},${f2(p.y + dy)}`;
    })
    .join(" ")}" ${resto}/>`;
const enCada = (f: (h: number) => string) =>
  G()
    .HEX.map((_, h) => f(h))
    .join("");
/* las losetas de mar que rodean la isla */
function mar() {
  const { HEX } = G(),
    clave = (x: number, y: number) => Math.round(x * 10) + "," + Math.round(y * 10),
    tierra = new Set(HEX.map((h) => clave(h.x, h.y))),
    agua = new Map<string, [number, number]>();
  HEX.forEach((h) => {
    for (let i = 0; i < 6; i++) {
      const x = h.x + Math.sqrt(3) * Math.cos((i * Math.PI) / 3),
        y = h.y + Math.sqrt(3) * Math.sin((i * Math.PI) / 3);
      if (!tierra.has(clave(x, y))) agua.set(clave(x, y), [x, y]);
    }
  });
  return [...agua.values()];
}
/* lo que no cambia en toda la partida se dibuja una vez */
let fijo = { k: "", html: "" };
function suelo() {
  const j = J(),
    { HEX, CRUCES, CAMINOS } = G(),
    k = aplasta() + j.hex.map((h) => `${h.t}.${h.n}`).join() + j.puertos.map((p) => `${p.e}.${p.t}`).join();
  if (fijo.k === k) return fijo.html;
  const agua = mar(),
    todo = [...HEX.map((h): [number, number] => [h.x, h.y]), ...agua];
  const puerto = ({ e, t }: { e: number; t: number }) => {
    const [x, y] = medio(e),
      r = Math.hypot(x, y),
      px = x + (x / r) * 0.56,
      py = y + (y / r) * 0.56,
      A = mira(CRUCES[CAMINOS[e].a].x, CRUCES[CAMINOS[e].a].y),
      B = mira(CRUCES[CAMINOS[e].b].x, CRUCES[CAMINOS[e].b].y),
      M = mira(px, py),
      d = `M${f2(A.x)} ${f2(A.y)}L${f2(M.x)} ${f2(M.y)}L${f2(B.x)} ${f2(B.y)}`;
    return `<path d="${d}" stroke="#6b3f1c" stroke-width=".12" fill="none"/><path d="${d}" stroke="#e4bd84" stroke-width=".075" stroke-dasharray=".07 .035" fill="none"/><g transform="${en(px, py)}">${barco(t)}</g>`;
  };
  const olas = agua
    .map(
      ([x, y]) =>
        `<path transform="${en(x, y)}" d="M-.5-.25q.12-.12.25 0t.25 0M.05.3q.12-.12.25 0t.25 0" stroke="#fff" stroke-opacity=".4" stroke-width=".045" fill="none" stroke-linecap="round"/>`,
    )
    .join("");
  // de atrás hacia delante, para que lo de cerca tape a lo de lejos
  const sueltos = HEX.flatMap((h, i) =>
    TERRENO[j.hex[i].t].map(([id, x, y, s]) => ({ id, x: h.x + x, y: h.y + y, s: s * 1.08 })),
  ).sort((a, b) => a.y - b.y);
  fijo = {
    k,
    html: `${DEFS}<g fill="#000" fill-opacity=".3" stroke="#000" stroke-opacity=".3" stroke-width=".5" stroke-linejoin="round">${todo.map(([x, y]) => losa(x, y, 1, 0.42, "")).join("")}</g><g fill="#5a3218" stroke="#5a3218" stroke-width=".42" stroke-linejoin="round">${todo.map(([x, y]) => losa(x, y, 1, 0.2, "")).join("")}</g><g fill="#a8693a" stroke="#a8693a" stroke-width=".42" stroke-linejoin="round">${todo.map(([x, y]) => losa(x, y, 1, 0, "")).join("")}</g>${agua.map(([x, y]) => losa(x, y, 0.985, 0, 'fill="url(#mar)" stroke="#a9dcef" stroke-width=".04"')).join("")}${olas}<g fill="#a9803f" stroke="#a9803f" stroke-width=".2" stroke-linejoin="round">${enCada((h) => losa(HEX[h].x, HEX[h].y, 1, 0.15, ""))}</g><g fill="#f1dca4" stroke="#f1dca4" stroke-width=".2" stroke-linejoin="round">${enCada((h) => losa(HEX[h].x, HEX[h].y, 1, 0, ""))}</g>${enCada((h) => losa(HEX[h].x, HEX[h].y, 0.9, 0.05, `fill="${CANTO[j.hex[h].t]}"`))}${enCada((h) => losa(HEX[h].x, HEX[h].y, 0.9, 0, `fill="url(#suelo${j.hex[h].t})" stroke="#fff" stroke-opacity=".25" stroke-width=".025"`))}${sueltos.map((q) => `<use href="#i-${q.id}" transform="${en(q.x, q.y)} scale(${q.s.toFixed(2)})"/>`).join("")}${j.puertos.map(puerto).join("")}`,
  };
  return fijo.html;
}
function ficha(h: number) {
  const j = J(),
    { n } = j.hex[h];
  if (!n) return "";
  const sale = j.dados && j.f !== "tirar" && n === j.dados[0] + j.dados[1] && h !== j.calima,
    c = n === 6 || n === 8 ? "#c3281b" : "#17253f",
    pt = 6 - Math.abs(7 - n);
  return `<g transform="${en(G().HEX[h].x, G().HEX[h].y + 0.08)} scale(1.06 ${((1 + aplasta()) / 2).toFixed(2)})" class="ficha ${sale ? "sale" : ""}"><circle cy=".07" r=".32" fill="#5a4320"/><circle r=".32" fill="${sale ? "#ffe27a" : "#fff3d6"}" stroke="#b79a62" stroke-width=".03"/><text y=".09" text-anchor="middle" font-size=".37" font-weight="800" fill="${c}">${n}</text>${Array.from({ length: pt }, (_, i) => `<circle cx="${f2((i - (pt - 1) / 2) * 0.08)}" cy=".195" r=".029" fill="${c}"/>`).join("")}</g>`;
}
function tablero() {
  const j = J(),
    L = sitios(),
    c = colorOf(E.myPeer),
    m = mano.modo,
    s = L.includes(mano.sitio) ? mano.sitio : -1,
    { HEX, CRUCES } = G(),
    chafa = `scale(1 ${aplasta()})`;
  const donde = (i: number) =>
      m === "pista" ? medio(i) : m === "calima" ? [HEX[i].x, HEX[i].y] : [CRUCES[i].x, CRUCES[i].y],
    R = m === "calima" ? 0.82 : 0.42;
  const toque = L.map((i) => {
    const [x, y] = donde(i);
    return `<g class="sitio ${i === s ? "sel" : ""} s-${m}" data-sitio="${i}" role="button" tabindex="0" aria-label="Sitio ${i + 1}" transform="${en(x, y)}"><circle r="${R}" fill="transparent"/><g transform="${chafa}"><circle class="pt" r="${m === "calima" ? 0.74 : m === "pueblo" ? 0.42 : 0.18}"/></g></g>`;
  }).join("");
  const fantasma =
    s < 0 || m === "calima"
      ? ""
      : m === "pista"
        ? pista(s, c, "fant")
        : casa(s, m === "casa" ? 1 : 2, c, "fant");
  const robar = j.f === "robo" && mio() ? j.robar : [],
    sitioLadron = m === "calima" && s >= 0 ? s : j.calima;
  // lo que está de pie se dibuja de atrás hacia delante
  const depie = [
    ...Object.entries(j.casas).map(([v, [id, n]]) => ({
      y: CRUCES[+v].y,
      html: `${
        robar.includes(id) && CRUCES[+v].hex.includes(j.calima)
          ? `<g class="victima" data-ja="roba" data-to="${esc(id)}" role="button" tabindex="0" aria-label="Robar a ${esc(pname(id))}" transform="${en(CRUCES[+v].x, CRUCES[+v].y)}"><circle r=".5"/></g>`
          : ""
      }${casa(+v, n, colorOf(id), "pasa")}`,
    })),
    {
      y: HEX[sitioLadron].y,
      html: `<g transform="${en(HEX[sitioLadron].x + 0.04, HEX[sitioLadron].y, -0.06)} scale(1.25)" data-pieza="l">${LADRON}</g>`,
    },
  ].sort((a, b) => a.y - b.y);
  const grande = G() === TAMANOS.grande,
    ancho = grande ? 12.2 : 10.5,
    arriba = mira(0, grande ? -6.2 : -4.7).y - 0.3,
    abajo = mira(0, grande ? 6.3 : 4.8).y + 0.1;
  return `<svg class="isla" viewBox="${-ancho / 2} ${f2(arriba)} ${ancho} ${f2(abajo - arriba)}" role="group" aria-label="El tablero">${suelo()}${enCada(ficha)}${Object.entries(
    j.pistas,
  )
    .map(([e, id]) => pista(+e, colorOf(id)))
    .join("")}${depie.map((x) => x.html).join("")}${fantasma}${toque}</svg>`;
}
/* al girar el móvil o cambiar la ventana, la inclinación es otra */
let vertical = innerHeight > innerWidth;
addEventListener("resize", () => {
  const v = innerHeight > innerWidth;
  if (v === vertical) return;
  vertical = v;
  if (E.sala?.juego === "borondon" && E.sala.ph === "jm") render();
});

/* ---- quién va cómo: solo cuántas cartas tiene cada uno, nunca cuáles ---- */
function rivales() {
  const j = J(),
    fin = j.f === "fin",
    ts = P()?.cartas.filter((c) => c.t === "tesoro").length || 0;
  // letra oscura sobre los colores claros
  const tinta = (c: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    return r * 0.3 + g * 0.59 + b * 0.11 > 150 ? "#17253f" : "#fff";
  };
  return `<ol class="rivales n${j.orden.length}">${j.orden
    .map((id) => {
      const yo = id === E.myPeer,
        n = puntos(j, id) + (fin ? j.tesoros[id] : yo ? ts : 0);
      return `<li class="${turnoDe(j) === id && !fin ? "toca" : ""} ${yo ? "yo" : ""} ${E.sala.pl[id].off ? "ido" : ""}" data-quien="${esc(id)}" style="--c:${colorOf(id)};--t:${tinta(colorOf(id))}">${personaDe(id)}<b class="nom">${quien(id)}</b><span class="pts" title="Puntos">${n}</span><span class="dat"><i class="man" title="Cartas en la mano">${linea("mano")}${j.nman[id]}</i>${j.ncar[id] ? `<i title="Cartas de desarrollo">${linea("compra")}${j.ncar[id]}</i>` : ""}<i class="${j.larga === id ? "oro" : ""}" title="Carretera más larga">${linea("pista")}${j.largo[id]}</i><i class="${j.vientos === id ? "oro" : ""}" title="Caballeros">${linea("alisio")}${j.nali[id]}</i></span></li>`;
    })
    .join("")}</ol>`;
}

/* ---- la mano y lo que se puede hacer ---- */
function miMano() {
  const m = P()?.mano || cero(),
    d = P()?.cartas.length || 0;
  // con la hoja de comerciar abierta, tocar tus cartas las pone en «Das»
  const cambia = mano.modo === "trato";
  const ve = m.map((_, r) => (r < 5 ? enMano(r) : m[r]));
  return `<div class="mimano" style="--c:${colorOf(E.myPeer)}">${m.map((n, i) => (cambia ? `<button type="button" class="casilla ${n ? "" : "cero"}" data-mano="${i}" data-mas="da" data-i="${i}" ${mano.da[i] >= n || mano.pide[i] ? "disabled" : ""}>${naipe(i, `<b>${ve[i]}</b>`)}<small>${COSAS[i]}</small></button>` : `<div class="casilla ${ve[i] ? "" : "cero"} ${ve[i] > 1 ? "varias" : ""}" data-mano="${i}">${naipe(i, `<b>${ve[i]}</b>`)}<small>${COSAS[i]}</small></div>`)).join("")}<button type="button" class="casilla ${d ? "" : "cero"} ${mano.modo === "cartas" ? "sel" : ""}" data-modo="cartas" ${d ? "" : "disabled"}><span class="naipe sorpresa">${linea("compra")}<b>${d}</b></span><small>cartas</small></button></div>`;
}
const CARTAS: Record<CartaIsla, [string, string]> = {
  alisio: ["Caballero", "Mueves al ladrón y robas una carta"],
  tesoro: ["Punto de victoria", "Vale 1 punto. No se enseña hasta el final"],
  caminos: ["Construcción de carreteras", "Pones dos carreteras gratis"],
  cosecha: ["Descubrimiento", "Coges dos materiales del banco"],
  acaparar: ["Monopolio", "Dices un material y te dan todo el que tengan"],
};
const NOMBRE = { pista: "Carretera", casa: "Poblado", pueblo: "Ciudad", compra: "Desarrollo" };
const cuesta = (c: number[]) => `<span class="precio">${c.map((n, i) => cosa(i).repeat(n)).join("")}</span>`;
function obras() {
  const j = J(),
    yo = E.myPeer,
    m = P()?.mano || cero(),
    c = cuantas(j, yo),
    puede = mio() && j.f === "juega" && !j.gratis,
    fila = (k: "pista" | "casa" | "pueblo", hay: boolean) => {
      const ok = puede && llega(m, COSTE[k]) && hay && c[k] < TOPE[k];
      return `<button type="button" class="obra ${mano.modo === k ? "sel" : ""} ${ok ? "lista" : ""}" data-modo="${k}" ${ok ? "" : "disabled"}>${linea(k)}<b>${NOMBRE[k]}</b>${cuesta(COSTE[k])}<em>${TOPE[k] - c[k]}</em></button>`;
    },
    carta = puede && j.quedan > 0 && llega(m, COSTE.carta);
  return `<div class="obras">${fila("pista", caminos(j, (e) => valePista(j, yo, e)).length > 0)}${fila("casa", cruces(j, (v) => valeCasa(j, yo, v, false)).length > 0)}${fila("pueblo", c.casa > 0)}<button type="button" class="obra ${carta ? "lista" : ""}" data-ja="compra" ${carta ? "" : "disabled"}>${linea("compra")}<b>Desarrollo</b>${cuesta(COSTE.carta)}<em>${j.quedan}</em></button><button type="button" class="obra trueque ${mano.modo === "trato" ? "sel" : ""} ${puede && total(m) ? "lista" : ""}" data-modo="trato" ${puede && total(m) && !j.oferta ? "" : "disabled"}>${linea("trato")}<b>Comerciar</b></button></div>`;
}

/* ---- las hojas que salen sobre el mapa ---- */
/* se toca un material para sumar y el menos para quitar */
function pasos(
  que: "da" | "pide",
  titulo: string,
  max: (i: number) => number,
  pie: (i: number) => string = () => "",
) {
  return `<p class="lbl">${titulo}</p><div class="pasitos">${mano[que]
    .map(
      (n, i) =>
        `<div class="${n ? "hay" : ""}"><button type="button" data-mas="${que}" data-i="${i}" ${n >= max(i) ? "disabled" : ""} aria-label="Una más de ${COSAS[i]}">${naipe(i, `<b>${n}</b>`)}</button>${n ? `<button type="button" class="menos" data-menos="${que}" data-i="${i}" aria-label="Una menos de ${COSAS[i]}">−</button>` : ""}${pie(i) ? `<small>${pie(i)}</small>` : ""}</div>`,
    )
    .join("")}</div>`;
}
const cerrar = '<button type="button" class="cierra" data-modo="" aria-label="Cerrar">×</button>';
function hojaTrato() {
  const j = J(),
    m = P()?.mano || cero(),
    r = cambios(j, E.myPeer),
    { da, pide } = mano,
    vale = total(da) > 0 && total(pide) > 0,
    // el banco solo acepta montones enteros
    banco =
      vale &&
      da.every((n, i) => n % r[i] === 0) &&
      da.reduce((s, n, i) => s + n / r[i], 0) === total(pide) &&
      llega(j.banco, pide);
  return `${cerrar}${pasos(
    "da",
    "Das <span>y debajo, a cuánto te lo cambia el banco</span>",
    (i) => (pide[i] ? 0 : m[i]),
    (i) => `${r[i]}:1`,
  )}${pasos("pide", "Pides", (i) => (da[i] ? 0 : G().hay))}<div class="par"><button type="button" class="${banco ? "" : "pri"}" data-envia="ofrece" ${vale ? "" : "disabled"}>A los jugadores</button><button type="button" class="${banco ? "pri" : ""}" data-envia="banca" ${banco ? "" : "disabled"}>Al banco</button></div>`;
}
const monton = (c: number[]) =>
  `<span class="monton">${c.map((n, i) => (n ? naipe(i, `<b>${n}</b>`) : "")).join("")}</span>`;
function hojaOferta() {
  const j = J(),
    o = j.oferta,
    yo = E.myPeer,
    de = turnoDe(j),
    puedo = llega(P()?.mano || cero(), o.pide),
    // siempre desde el punto de vista de quien mira
    [doy, saco] = de === yo ? [o.da, o.pide] : [o.pide, o.da],
    trueque = `<div class="cambio trueq"><div><small>${de === yo || juega() ? "Das" : "Pide"}</small>${monton(doy)}</div>${linea("trato")}<div><small>${de === yo || juega() ? "Recibes" : "Da"}</small>${monton(saco)}</div></div>`;
  if (de === yo)
    return `<p class="lbl">Tu oferta <span>puedes seguir jugando mientras contestan</span></p>${trueque}<div class="responden">${j.orden
      .filter((id) => id !== yo)
      .map((id) => {
        const si = o.si.includes(id),
          no = o.no.includes(id);
        return `<button type="button" class="${si ? "si" : no ? "no" : ""}" data-ja="cierra" data-to="${esc(id)}" ${si ? "" : "disabled"}>${personaDe(id)}<b>${esc(pname(id))}</b><small>${si ? "Acepta. ¡Cambiar!" : no ? "No quiere" : "Pensando…"}</small></button>`;
      })
      .join("")}</div><button type="button" class="link" data-ja="retira">Retirar la oferta</button>`;
  const dicho = o.si.includes(yo) ? "si" : o.no.includes(yo) ? "no" : "";
  return `<p class="lbl quienes">${personaDe(de)} ${esc(pname(de))} propone un cambio</p>${trueque}${
    !juega()
      ? ""
      : dicho
        ? `<p class="note">${dicho === "si" ? `Has aceptado. Ahora decide ${esc(pname(de))}.` : "Has dicho que no."}</p>`
        : `<div class="par"><button type="button" class="pri" data-ja="acepta" ${puedo ? "" : "disabled"}>${puedo ? "Acepto" : "No te llega"}</button><button type="button" data-ja="no">No, gracias</button></div>`
  }`;
}
function hojaCartas() {
  const j = J(),
    L = P()?.cartas || [];
  return `${cerrar}<p class="lbl">Tus cartas de desarrollo <span>una por turno, y no la recién comprada</span></p><ul class="cartas">${[
    ...new Set(L.map((c) => c.t)),
  ]
    .map((t) => {
      const de = L.filter((c) => c.t === t),
        vale =
          t !== "tesoro" &&
          mio() &&
          !j.jugada &&
          de.some((c) => !c.nueva) &&
          (j.f === "juega" || (j.f === "tirar" && t === "alisio"));
      return `<li>${icarta(t)}<span><b>${CARTAS[t][0]}${de.length > 1 ? ` ×${de.length}` : ""}</b><small>${CARTAS[t][1]}</small></span>${t === "tesoro" ? "" : `<button type="button" class="${vale ? "pri" : ""}" data-usa="${t}" ${vale ? "" : "disabled"}>Jugar</button>`}</li>`;
    })
    .join("")}</ul>`;
}
function hojaElige(n: number, t: "cosecha" | "acaparar") {
  return `${cerrar}${pasos("pide", n === 2 ? "Coge dos materiales del banco" : "¿Qué material quieres que te den todos?", (i) => (total(mano.pide) >= n ? 0 : t === "cosecha" ? J().banco[i] : 1))}<button type="button" class="pri big" data-envia="${t}" ${total(mano.pide) === n ? "" : "disabled"}>${n === 2 ? "Cogerlos" : "¡Monopolio!"}</button>`;
}
function hojaFin() {
  const j = J(),
    g = j.gana,
    n = (id: Id) => puntos(j, id) + j.tesoros[id],
    L = j.orden.slice().sort((a, b) => +(b === g) - +(a === g) || n(b) - n(a));
  return `<p class="final">${g === E.myPeer ? "¡Has ganado!" : `Gana ${esc(pname(g))}`}</p><ol class="podio">${L.map(
    (id) =>
      `<li class="${id === g ? "gana" : ""}">${personaDe(id)}<b>${quien(id)}</b>${j.tesoros[id] ? `<small>${plural(j.tesoros[id], "punto escondido", "puntos escondidos")}</small>` : ""}<em>${n(id)}</em></li>`,
  ).join("")}</ol><!--mandos-->`;
}
function hoja(): string {
  const j = J(),
    yo = E.myPeer;
  if (j.f === "fin") return hojaFin();
  if (j.f === "descarte" && j.tira[yo] && !j.listos.includes(yo)) {
    const n = j.tira[yo];
    return `${pasos("da", `Tienes más de 7 cartas. Suelta ${n} <span>llevas ${total(mano.da)}</span>`, (i) => (total(mano.da) >= n ? 0 : P()?.mano[i] || 0))}<button type="button" class="pri big" data-envia="descarta" ${total(mano.da) === n ? "" : "disabled"}>Soltarlas</button>`;
  }
  if (j.f === "robo" && mio())
    return `<p class="lbl">¿A quién le robas?</p><div class="responden">${j.robar
      .map(
        (id) =>
          `<button type="button" class="si" data-ja="roba" data-to="${esc(id)}">${personaDe(id)}<b>${esc(pname(id))}</b><small>${plural(j.nman[id], "carta", "cartas")}</small></button>`,
      )
      .join("")}</div>`;
  if (mano.modo === "cartas" && P()?.cartas.length) return hojaCartas();
  // mientras coloca una pieza o elige material, su propia oferta se aparta y luego vuelve
  if (j.oferta && !(mio() && ["cosecha", "acaparar", "pista", "casa", "pueblo"].includes(mano.modo)))
    return hojaOferta();
  if (j.f === "juega" && mio()) {
    if (mano.modo === "trato") return hojaTrato();
    if (mano.modo === "cosecha") return hojaElige(2, "cosecha");
    if (mano.modo === "acaparar") return hojaElige(1, "acaparar");
  }
  return "";
}

/* ---- qué pasa y cuál es el siguiente paso ---- */
const PONER: Partial<Record<Modo, [string, string]>> = {
  casa: ["Poner aquí", "Toca un cruce del mapa"],
  pista: ["Poner aquí", "Toca un camino del mapa"],
  pueblo: ["Levantar aquí", "Toca uno de tus poblados"],
  calima: ["Mandarlo aquí", "Toca un terreno"],
};
function accion() {
  const j = J(),
    m = mano.modo;
  if (!juega() || j.f === "fin") return "";
  if (!mio())
    return `<button type="button" class="big" disabled>${j.f === "descarte" ? "Hay un 7 en la mesa" : `Turno de ${esc(pname(turnoDe(j)))}`}</button>`;
  if (PONER[m]) {
    const ok = sitios().includes(mano.sitio);
    return `<button type="button" class="pri big" data-pon ${ok ? "" : "disabled"}>${PONER[m][ok ? 0 : 1]}</button>${j.f === "juega" && !j.gratis ? '<button type="button" class="deja" data-modo="">Cancelar</button>' : ""}`;
  }
  if (j.f === "tirar") return '<button type="button" class="pri big" data-ja="tira">Tirar los dados</button>';
  if (j.f === "juega") return '<button type="button" class="pri big" data-ja="pasa">Terminar turno</button>';
  return '<button type="button" class="big" disabled>Espera un momento</button>';
}
function letrero() {
  const j = J(),
    nom = esc(pname(turnoDe(j))),
    mi = mio();
  const t: Record<string, [string, string]> = {
    fundar: [
      j.ultima == null ? "Coloca un poblado" : "Coloca su carretera",
      `${nom} coloca ${j.ultima == null ? "un poblado" : "una carretera"}`,
    ],
    tirar: ["Te toca tirar", `Le toca a ${nom}`],
    descarte: ["¡Un 7! A soltar cartas", "¡Un 7! A soltar cartas"],
    calima: ["Mueve al ladrón", `${nom} mueve al ladrón`],
    robo: ["Elige a quién robar", `${nom} elige a quién robar`],
    juega: [
      j.gratis ? `Te ${j.gratis > 1 ? "quedan 2 carreteras" : "queda 1 carretera"} gratis` : "Te toca",
      `Le toca a ${nom}`,
    ],
    fin: ["Fin de la partida", "Fin de la partida"],
  };
  return `<div class="letrero ${mi ? "mi" : ""}"><b>${t[j.f][mi ? 0 : 1]}</b>${j.en ? `<div class="bar" data-st="${j.st}" data-en="${j.en}"><b></b></div>` : ""}</div>`;
}
const DIARIO: Record<string, (x: { a?: Id; n?: number[] }) => string> = {
  casa: () => "ha construido un poblado",
  pista: () => "ha construido una carretera",
  pueblo: () => "ha levantado una ciudad",
  compra: () => "ha comprado una carta de desarrollo",
  siete: () => "ha sacado un 7",
  calima: () => "ha movido al ladrón",
  roba: (x) => `ha robado una carta ${x.a === E.myPeer ? "tuya" : `a ${quien(x.a)}`}`,
  trato: (x) => `ha comerciado ${x.a === E.myPeer ? "contigo" : `con ${quien(x.a)}`}`,
  banco: () => "ha comerciado con el banco",
  alisio: () => "ha jugado un Caballero",
  caminos: () => "ha jugado Construcción de carreteras",
  cosecha: () => "ha jugado Descubrimiento",
  acaparar: () => "ha jugado Monopolio",
};
const frase = (x: { id: Id | null; que: string; a?: Id; n?: number[] }) =>
  `<b>${quien(x.id)}</b> ${(DIARIO[x.que]?.(x) || "").replace(/^ha /, x.id === E.myPeer ? "has " : "ha ")}`;

function vista(): Marco {
  repasaMano();
  const j = J(),
    h = hoja(),
    tira = j.f === "tirar",
    miro = !juega();
  return {
    meta: "",
    titulo: "",
    entera: true,
    cuerpo: `<div class="mesaB ${miro ? "mira" : ""} ${j.f === "fundar" ? "fundando" : ""}">${rivales()}${letrero()}<div class="mapa"><div class="visor ${lupa.si ? "cerca" : ""}">${tablero()}</div><button type="button" class="lupa" data-lupa aria-pressed="${lupa.si}" aria-label="${lupa.si ? "Ver el mapa entero" : "Acercar el mapa"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15 15l6 6M7.500 10h5${lupa.si ? "" : "M10 7.500v5"}" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round"/></svg></button>${
      tira
        ? `<button type="button" class="tirada" ${mio() ? 'data-ja="tira"' : "disabled"} aria-label="Tirar los dados"><span class="cubos">${cubo((j.dados || [5, 6])[0])}${cubo((j.dados || [5, 6])[1])}</span>${mio() ? "<b>¡Tira!</b>" : ""}</button>`
        : j.dados && j.f !== "fin"
          ? `<div class="salio" title="Última tirada">${j.dados.map(dado).join("")}</div>`
          : ""
    }${h ? `<div class="hoja ${j.f === "fin" ? "deFin" : ""} ${h.includes("trueq") ? "aviso" : ""}">${h}</div>` : ""}</div>${miro ? "" : `${miMano()}${obras()}<div class="accion">${accion()}</div>`}${botonMenu()}<!--falta--></div>`,
    panel: `${miro && juego() === false ? '<p class="note">Estás mirando la partida.</p>' : ""}<p class="lbl">Se juega a ${j.meta} puntos</p>${
      j.diario.length
        ? `<ul class="diario">${j.diario
            .slice(-6)
            .reverse()
            .map((x) => `<li>${frase(x)}</li>`)
            .join("")}</ul>`
        : ""
    }`,
  };
}

/* ---- lo que se mueve: se compara con lo que se veía antes ---- */
const antes = {
  k: "",
  tiradas: -1,
  nd: 0,
  turno: "",
  mano: null as number[] | null,
  mesa: new Set<string>(),
};
const enMapa = (x: number, y: number) => {
  const s = document.querySelector<SVGSVGElement>("svg.isla"),
    m = s?.getScreenCTM();
  if (!m) return null;
  const p = mira(x, y);
  return { x: m.a * p.x + m.e, y: m.d * p.y + m.f };
};
const chip = (id: Id) => centro(document.querySelector(`.rivales [data-quien="${CSS.escape(id)}"]`));
function ruedan(d: [number, number]) {
  const c = enMapa(0, 0);
  if (!c || calm()) return;
  capa().querySelector(".teToca")?.remove();
  const e = document.createElement("div");
  e.className = "rodada";
  e.style.left = c.x + "px";
  e.style.top = c.y + "px";
  e.innerHTML = d.map((n) => `<span class="salto">${cubo(n)}</span>`).join("") + `<b>${d[0] + d[1]}</b>`;
  capa().append(e);
  e.querySelectorAll<HTMLElement>(".salto").forEach((s, i) => {
    const lado = i ? 1 : -1;
    s.animate(
      [
        { transform: `translate(${lado * 160}px,-190px) scale(1.7)`, opacity: 0 },
        { transform: `translate(${lado * 60}px,10px) scale(1.15)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${lado * 26}px,-46px) scale(1.25)`, offset: 0.6 },
        { transform: `translate(${lado * 6}px,0) scale(1)`, offset: 0.82 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1050, easing: "ease-out", fill: "backwards" },
    );
    const [x, y] = GIRO[d[i]];
    s.querySelector(".cubo").animate(
      [
        { transform: `rotateX(${x + 720 * lado}deg) rotateY(${y + 900}deg)` },
        { transform: `rotateX(${x}deg) rotateY(${y}deg)` },
      ],
      { duration: 1050, easing: "cubic-bezier(.15,.6,.3,1)" },
    );
  });
  // se quitan antes de que salgan las cartas, para que no se tapen
  setTimeout(() => e.classList.add("va"), 1500);
  setTimeout(() => e.remove(), 1850);
}
/* las cartas salen de cada terreno: las tuyas se ven; las de los demás van boca abajo */
const TRAS_DADOS = 1750;
type Llega = { r: number; de: { x: number; y: number } | null };
/* un cartelito que sube y se va: «+1» */
function sube(texto: string, p: { x: number; y: number } | null) {
  if (!p) return;
  const e = document.createElement("b");
  e.className = "masUno";
  e.textContent = texto;
  e.style.left = p.x + "px";
  e.style.top = p.y + "px";
  capa().append(e);
  setTimeout(() => e.remove(), 1200);
}
// los jugadores van arriba del todo: el cartelito sale por debajo para que no se corte
const bajo = (p: { x: number; y: number } | null) => p && { x: p.x, y: p.y + 46 };
function reparte() {
  const j = J(),
    n = j.dados[0] + j.dados[1],
    espera = calm() ? 100 : TRAS_DADOS,
    quedan = Object.fromEntries(Object.entries(j.cobra).map(([id, c]) => [id, c.slice()])),
    mias: Llega[] = [],
    otros: Record<Id, number> = {};
  let k = 0;
  j.hex.forEach((hx, h) => {
    if (hx.n !== n || h === j.calima) return;
    const de = enMapa(G().HEX[h].x, G().HEX[h].y);
    let da = false;
    G().HEX[h].v.forEach((v) => {
      const c = j.casas[v];
      // si el banco no llega para todo, solo salen las que se cobran
      for (let i = 0; c && i < c[1] && quedan[c[0]]?.[hx.t] > 0; i++) {
        quedan[c[0]][hx.t]--;
        da = true;
        if (c[0] === E.myPeer) mias.push({ r: hx.t, de });
        else {
          otros[c[0]] = (otros[c[0]] || 0) + 1;
          vuela(DORSO, de, chip(c[0]), { espera: espera + k++ * 90, dura: 1100 });
        }
      }
    });
    if (!da || !de || calm()) return;
    const luz = document.createElement("i");
    luz.className = "brota";
    luz.style.left = de.x + "px";
    luz.style.top = de.y + "px";
    luz.style.animationDelay = espera - 350 + "ms";
    capa().append(luz);
    setTimeout(() => luz.remove(), espera + 900);
  });
  setTimeout(
    () => Object.entries(otros).forEach(([id, c]) => sube("+" + c, bajo(chip(id)))),
    calm() ? 100 : espera + 1000,
  );
  llegan(mias, espera);
}
/* cartas que aún van por el aire: no se cuentan en la mano hasta que llegan */
let camino = [0, 0, 0, 0, 0],
  avisos: ReturnType<typeof setTimeout>[] = [];
const enMano = (r: number) =>
  Math.max(0, (P()?.mano?.[r] || 0) - camino[r] - (mano.modo === "trato" ? mano.da[r] : 0));
function ajustaMano() {
  camino.forEach((_, r) => {
    const e = document.querySelector(`.mimano [data-mano="${r}"]`),
      n = enMano(r);
    if (!e) return;
    e.querySelector(".naipe > b").textContent = String(n);
    e.classList.toggle("cero", !n);
    e.classList.toggle("varias", n > 1);
  });
}
const lista = (L: string[]) => (L.length > 1 ? `${L.slice(0, -1).join(", ")} y ${L.at(-1)}` : L[0]);
/* tus cartas: se levantan del terreno, se dan la vuelta en grande y se van a la mano */
function llegan(L: Llega[], espera: number, titulo = "Recibes") {
  avisos.forEach(clearTimeout);
  avisos = [];
  camino = [0, 0, 0, 0, 0];
  capa().querySelector(".regalo")?.remove();
  if (!L.length) return ajustaMano();
  const c = enMapa(0, 0) || { x: innerWidth / 2, y: innerHeight / 2 },
    N = L.length,
    w = Math.min(128, innerWidth * 0.26, innerHeight * 0.24),
    paso = N > 1 ? Math.min(w + 14, (innerWidth - 40 - w) / (N - 1)) : 0,
    quieto = calm(),
    luego = (f: () => void, t: number) => avisos.push(setTimeout(f, t));
  L.forEach(({ r }) => camino[r]++);
  ajustaMano();
  const cuantas = COSAS.map((x, r) => [camino[r], x] as const).filter(([n]) => n);
  const caja = document.createElement("div");
  caja.className = "regalo";
  caja.style.setProperty("--w", w + "px");
  caja.style.setProperty("--x", c.x + "px");
  caja.style.setProperty("--y", c.y + "px");
  caja.innerHTML = `<i class="velo"></i>${L.map(({ r }) => `<div class="dada"><div class="vuelta"><div>${naipe(r)}</div><div>${DORSO}</div></div></div>`).join("")}<p>${esc(titulo)} ${lista(cuantas.map(([n, x]) => `<b>${n} de ${x}</b>`))}</p>`;
  capa().append(caja);
  const VER = 1500 + Math.min(N - 1, 4) * 150,
    SALE = 650,
    fin = espera + SALE + VER;
  const T = (p: { x: number; y: number }, s: number) =>
    `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${s})`;
  [caja.querySelector(".velo"), caja.querySelector("p")].forEach((e, i) =>
    e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], {
      duration: SALE + VER - i * 350,
      delay: espera + i * 350,
      fill: "both",
    }),
  );
  caja.querySelectorAll<HTMLElement>(".dada").forEach((e, i) => {
    const { r, de } = L[i],
      sitio = { x: c.x + (i - (N - 1) / 2) * paso, y: c.y },
      hueco = () => document.querySelector(`.mimano [data-mano="${r}"]`),
      t = i * 110,
      sale = espera + t,
      parte = fin + t;
    if (quieto)
      e.animate(
        [
          { transform: T(sitio, 1), opacity: 0 },
          { transform: T(sitio, 1), opacity: 1 },
        ],
        { duration: 200, delay: espera, fill: "both" },
      );
    else {
      e.animate(
        [
          { transform: T(de || c, 0.25), opacity: 0 },
          { transform: T(de || c, 0.5), opacity: 1, offset: 0.25 },
          { transform: T({ x: sitio.x, y: sitio.y - 14 }, 1.12), opacity: 1, offset: 0.8 },
          { transform: T(sitio, 1), opacity: 1 },
        ],
        { duration: SALE, delay: sale, easing: "ease-out", fill: "both" },
      );
      e.firstElementChild.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(0)" }], {
        duration: 420,
        delay: sale + SALE - 220,
        easing: "ease-in-out",
        fill: "both",
      });
    }
    luego(() => pluck([523, 587, 659, 784, 880][i % 5], 0, 0.12), quieto ? espera : sale + SALE - 60);
    luego(() => {
      // el sitio de la mano se mira ahora, por si la pantalla se ha repintado o girado
      const a = centro(hueco()?.querySelector(".naipe"));
      if (a && !quieto)
        e.animate([{ transform: T(sitio, 1) }, { transform: T(a, 0.4) }], {
          duration: 480,
          easing: "cubic-bezier(.5,0,.8,.6)",
          fill: "forwards",
        });
      else e.style.visibility = "hidden";
    }, parte);
    luego(
      () => {
        e.remove();
        camino[r] = Math.max(0, camino[r] - 1);
        ajustaMano();
        const q = hueco()?.querySelector(".naipe");
        sube("+1", centro(q));
        if (!quieto)
          q?.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(1.35)", offset: 0.35 },
              { transform: "scale(1)" },
            ],
            {
              duration: 380,
            },
          );
        tone(720, 0.07, { type: "triangle", g: 0.18 });
      },
      parte + (quieto ? 0 : 480),
    );
  });
  luego(() => caja.remove(), fin + N * 110 + 700);
}
/* las piezas nuevas caen sobre la mesa y levantan polvo */
const enMesa = () => {
  const j = J();
  return new Set([
    ...Object.keys(j.pistas).map((e) => "p" + e),
    ...Object.entries(j.casas).map(([v, x]) => `c${v}:${x[1]}`),
    "l:" + j.calima,
  ]);
};
function caen(antes: Set<string>) {
  if (calm()) return;
  for (const k of enMesa()) {
    if (antes.has(k)) continue;
    const g = document.querySelector<SVGGElement>(`[data-pieza="${k.split(":")[0]}"]`);
    if (!g) continue;
    // el ladrón ya lleva su sitio en transform: se mueve lo de dentro
    const q = k[0] === "l" ? g.firstElementChild : g;
    q.animate(
      [
        { transform: "translateY(-1.6px)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1, offset: 0.6, easing: "ease-out" },
        { transform: "translateY(-.14px)", offset: 0.78, easing: "ease-in" },
        { transform: "translateY(0)" },
      ],
      { duration: 520, easing: "ease-in" },
    );
    const c = centro(g);
    if (!c) continue;
    const polvo = document.createElement("div");
    polvo.className = "polvo";
    polvo.style.left = c.x + "px";
    polvo.style.top = c.y + "px";
    polvo.innerHTML = "<i></i>".repeat(6);
    capa().append(polvo);
    setTimeout(() => polvo.remove(), 1000);
    tone(180, 0.09, { to: 90, type: "triangle", g: 0.22, at: 0.3 });
  }
}
function novedades() {
  const j = J(),
    yo = E.myPeer,
    k = E.codigo + j.hex.map((h) => h.n).join(),
    m = P()?.mano || null,
    nuevo = antes.k !== k;
  const tirada = !nuevo && j.tiradas > antes.tiradas,
    n = nuevo ? 0 : Math.min(j.diario.length, j.nd - antes.nd),
    L = n > 0 ? j.diario.slice(-n) : [];
  if (tirada && j.dados) {
    ruedan(j.dados);
    for (let i = 0; i < 6; i++)
      noise(0.05, { type: "bandpass", f: 1500 + i * 180, g: 0.3, at: 0.12 + i * 0.13 });
    reparte();
  }
  if (nuevo) llegan([], 0);
  if (!nuevo) caen(antes.mesa);
  const roba = L.find((x) => x.que === "roba");
  if (!tirada && m && antes.mano) {
    const mas = m.flatMap((x, r) => Array(Math.max(0, x - antes.mano[r])).fill(r) as number[]),
      menos = m.flatMap((x, r) => Array(Math.max(0, antes.mano[r] - x)).fill(r) as number[]);
    // quien roba y a quien le roban saben qué carta era; los demás solo ven pasar una carta
    if (roba?.id === yo && mas.length) {
      llegan([{ r: mas[0], de: chip(roba.a) }], 0, `Le robas a ${pname(roba.a)}`);
    } else if (roba?.a === yo && menos.length) {
      cuenta(`<b>${quien(roba.id)}</b> te ha robado 1 de ${COSAS[menos[0]]}`);
      vuela(naipe(menos[0]), centro(document.querySelector(`[data-mano="${menos[0]}"]`)), chip(roba.id));
      sfx.no();
    } else if (mas.length) {
      const trato = L.find((x) => x.que === "trato"),
        socio = trato && (trato.id === yo ? trato.a : trato.id);
      llegan(
        mas.map((r) => {
          // al fundar, cada carta sale del terreno que la da
          const h =
            j.f === "fundar" && j.ultima != null
              ? G().CRUCES[j.ultima].hex.find((x) => j.hex[x].t === r)
              : undefined;
          return { r, de: socio ? chip(socio) : h != null ? enMapa(G().HEX[h].x, G().HEX[h].y) : null };
        }),
        0,
        socio ? `${pname(socio)} te da` : "Recibes",
      );
    }
  }
  if (roba && roba.id !== yo && roba.a !== yo) vuela(DORSO, chip(roba.a), chip(roba.id));
  for (const x of L) {
    if (x.que === "roba" && (x.id === yo || x.a === yo)) continue;
    if (x.id !== yo && x.que !== "calima") cuenta(frase(x));
  }
  // solo se avisa cuando empieza lo tuyo, no a cada paso
  const toca =
    j.f === "descarte"
      ? j.tira[yo] && !j.listos.includes(yo)
        ? "suelta" + j.tiradas
        : ""
      : j.oferta && !mio() && juega() && !j.oferta.si.includes(yo) && !j.oferta.no.includes(yo)
        ? "oferta" + j.nd + j.oferta.da + j.oferta.pide
        : mio() && j.f !== "fin"
          ? "turno" + (j.f === "fundar" ? "f" + j.fund : j.tiradas + (j.f === "tirar" ? 1 : 0))
          : "";
  if (toca && toca !== antes.turno) {
    if (toca.startsWith("suelta")) avisa("¡Un 7!", "Tienes que soltar la mitad de tus cartas");
    else if (toca.startsWith("oferta"))
      avisa(`${pname(turnoDe(j))} quiere comerciar`, "Mira lo que te propone");
    else avisa("¡Te toca!", j.f === "fundar" ? "Coloca tu poblado" : "Tira los dados", personaDe(yo));
  }
  if (!toca) dejaDeAvisar();
  Object.assign(antes, {
    k,
    tiradas: j.tiradas,
    nd: j.nd,
    turno: toca,
    mano: m && m.slice(),
    mesa: enMesa(),
  });
}

PANTALLAS.borondon = {
  charla: true,
  vista,
  enlaza() {
    // al repintar, el mapa se queda donde estaba
    const visor = document.querySelector<HTMLElement>(".visor");
    if (visor && lupa.si) {
      visor.scrollTo(lupa.x, lupa.y);
      visor.onscroll = () => Object.assign(lupa, { x: visor.scrollLeft, y: visor.scrollTop });
    }
    if (J().f !== "recu") novedades();
    const q = <T extends Element = HTMLElement>(s: string, f: (b: T) => void) =>
      document.querySelectorAll<T>(".j-borondon " + s).forEach(f);
    const manda = (a: string, x: object) => act({ t: "jg", a, ...x });
    const pon = () => {
      const { modo, sitio } = mano;
      limpiaMano();
      manda(modo, { v: String(sitio) });
      render();
    };
    const tecla = (g: SVGGElement, f: () => void) => {
      g.onkeydown = (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        f();
      };
    };
    q<SVGGElement>("[data-sitio]", (g) => {
      const toca = () => {
        // tocar otra vez el mismo sitio lo confirma
        if (mano.sitio === +g.dataset.sitio) return pon();
        mano.sitio = +g.dataset.sitio;
        render();
      };
      g.onclick = toca;
      tecla(g, () => {
        toca();
        document.querySelector<HTMLElement>("[data-pon]")?.focus();
      });
    });
    q<SVGGElement>(".victima", (g) => tecla(g, () => manda("roba", { to: g.dataset.to })));
    q("[data-lupa]", (b) => {
      b.onclick = () => {
        lupa.si = !lupa.si;
        // se empieza por el centro
        lupa.x = visor.clientWidth * 0.45;
        lupa.y = visor.clientHeight * 0.45;
        render();
      };
    });
    q("[data-pon]", (b) => {
      b.onclick = pon;
    });
    q("[data-modo]", (b) => {
      b.onclick = () => {
        const m = b.dataset.modo as Modo,
          igual = mano.modo === m;
        limpiaMano();
        mano.modo = igual ? "" : m;
        render();
      };
    });
    q("[data-usa]", (b) => {
      b.onclick = () => {
        const t = b.dataset.usa as CartaIsla;
        limpiaMano();
        if (t === "cosecha" || t === "acaparar") mano.modo = t;
        else manda("usa", { v: t });
        render();
      };
    });
    const cambia = (b: HTMLElement, que: string, n: number) => {
      b.onclick = () => {
        mano[que as "da" | "pide"][+b.dataset.i] += n;
        render();
      };
    };
    q("[data-mas]", (b) => cambia(b, b.dataset.mas, 1));
    q("[data-menos]", (b) => cambia(b, b.dataset.menos, -1));
    q("[data-envia]", (b) => {
      b.onclick = () => {
        const a = b.dataset.envia,
          { da, pide } = mano;
        limpiaMano();
        if (a === "descarta") manda(a, { d: da });
        else if (a === "cosecha" || a === "acaparar") manda("usa", { v: a, d: pide });
        else manda(a, { d: { da, pide } });
        render();
      };
    });
  },
  suena(f) {
    const j = J();
    if (f === "fin") {
      dejaDeAvisar();
      if (!juega() || j.gana === E.myPeer) {
        sfx.win();
        confetti();
      } else sfx.out();
    } else if (f === "descarte" || f === "calima") sfx.evt();
    else if (["casa", "pista", "pueblo"].includes(j.diario.at(-1)?.que) && f === "juega") sfx.ok();
  },
  pasos: `<p>San Borondón es la octava isla, la que aparece y desaparece. Hoy ha salido, y <b>la vais a poblar entre 2 y 6</b>. Con 5 o 6, la isla es más grande. Si sois más, juegan los seis primeros y los demás miran.</p><ol class="pasos"><li><b>Tiras los dados.</b> Cada terreno con ese número da un material a quien tenga un poblado en sus esquinas, y dos si es una ciudad.</li><li><b>Comercias</b> con los demás o con el banco: cuatro iguales por uno, y menos si tienes puerto.</li><li><b>Construyes</b> carreteras, poblados y ciudades. Entre dos poblados tiene que haber al menos dos tramos.</li></ol><p><b>Puntos:</b> un poblado vale 1 y una ciudad 2. La carretera más larga, desde 5 tramos, da 2. Quien más Caballeros haya jugado, desde 3, otros 2.</p><p><b>Si sale un 7,</b> quien tenga más de 7 cartas suelta la mitad. Quien ha tirado mueve al ladrón, elige a quién robar, y ese terreno deja de dar.</p>`,
  ajustes: (segL) =>
    `<p class="lbl">Puntos para ganar <span class="cnt">con 8 es más corta</span></p>${segL(
      "smeta",
      [
        ["7", "7"],
        ["8", "8"],
        ["10", "10"],
      ],
      "Puntos para ganar",
    )}<p class="lbl">Mapa <span class="cnt">con 5 o 6 siempre es el grande</span></p>${segL(
      "smapa",
      [
        ["auto", "Según seáis"],
        ["grande", "Grande"],
      ],
      "Tamaño del mapa",
    )}`,
};
