import type { Borondon, CartaIsla, Id, PrivadoBorondon } from "../../tipos";
import { E, colorOf, personaDe, pname } from "../../estado";
import { act } from "../../red/conexion";
import { puntos, turnoDe } from "../../juegos/borondon";
import {
  CAMINOS,
  COSTE,
  CRUCES,
  HEX,
  TOPE,
  cambios,
  caminos,
  cruces,
  cuantas,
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
  if (mano.modo === "casa") return cruces((v) => valeCasa(j, yo, v, f));
  if (mano.modo === "pista") return caminos((e) => valePista(j, yo, e, f ? j.ultima : undefined));
  if (mano.modo === "pueblo") return cruces((v) => valePueblo(j, yo, v));
  if (mano.modo === "calima") return HEX.map((_, h) => h).filter((h) => h !== j.calima);
  return [];
}

/* ---- el tablero ---- */
const f2 = (n: number) => n.toFixed(2);
const en = (x: number, y: number) => `translate(${f2(x)} ${f2(y)})`;
const medio = (e: number) => {
  const { a, b } = CAMINOS[e];
  return [(CRUCES[a].x + CRUCES[b].x) / 2, (CRUCES[a].y + CRUCES[b].y) / 2];
};
const tramo = (e: number, dy = 0, corta = 0.17) => {
  const { a, b } = CAMINOS[e],
    A = CRUCES[a],
    B = CRUCES[b],
    m = (p: number, q: number, t: number) => p + (q - p) * t;
  return `M${f2(m(A.x, B.x, corta))} ${f2(m(A.y, B.y, corta) + dy)}L${f2(m(A.x, B.x, 1 - corta))} ${f2(m(A.y, B.y, 1 - corta) + dy)}`;
};
const pista = (e: number, c: string, cls = "") =>
  `<g class="${cls}" stroke-linecap="round" fill="none"><path d="${tramo(e, 0.05)}" stroke="#000" stroke-opacity=".3" stroke-width=".24"/><path d="${tramo(e)}" stroke="#17253f" stroke-width=".23"/><path d="${tramo(e)}" stroke="${c}" stroke-width=".155"/><path d="${tramo(e, -0.035, 0.22)}" stroke="#fff" stroke-opacity=".45" stroke-width=".04"/></g>`;
const casa = (v: number, n: number, c: string, cls = "") =>
  `<g transform="${en(CRUCES[v].x, CRUCES[v].y - 0.04)}"><g class="${cls}">${n === 2 ? ciudad(c) : poblado(c)}</g></g>`;
const vert = (r: number) =>
  [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const t = ((60 * i + 30) * Math.PI) / 180;
      return `${f2(Math.cos(t) * r)},${f2(Math.sin(t) * r)}`;
    })
    .join(" ");
const HEXA = vert(0.965),
  HEXA1 = vert(1);
const enCada = (f: (h: number) => string) => HEX.map((_, h) => f(h)).join("");
/* lo que no cambia en toda la partida se dibuja una vez */
let fijo = { k: "", html: "" };
function suelo() {
  const j = J(),
    k = j.hex.map((h) => `${h.t}.${h.n}`).join() + j.puertos.map((p) => `${p.e}.${p.t}`).join();
  if (fijo.k === k) return fijo.html;
  const puerto = ({ e, t }: { e: number; t: number }) => {
    const [x, y] = medio(e),
      r = Math.hypot(x, y),
      px = x + (x / r) * 0.52,
      py = y + (y / r) * 0.52,
      { a, b } = CAMINOS[e];
    return `<path d="M${f2(CRUCES[a].x)} ${f2(CRUCES[a].y)}L${f2(px)} ${f2(py)}L${f2(CRUCES[b].x)} ${f2(CRUCES[b].y)}" stroke="#7b4a20" stroke-width=".1" fill="none"/><path d="M${f2(CRUCES[a].x)} ${f2(CRUCES[a].y)}L${f2(px)} ${f2(py)}L${f2(CRUCES[b].x)} ${f2(CRUCES[b].y)}" stroke="#e4bd84" stroke-width=".06" stroke-dasharray=".07 .035" fill="none"/><g transform="${en(px, py)}">${barco(t)}</g>`;
  };
  const costa = enCada((h) => `<polygon transform="${en(HEX[h].x, HEX[h].y)}" points="${HEXA1}"/>`);
  fijo = {
    k,
    html: `${DEFS}<g fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".14" stroke-width=".95" stroke-linejoin="round">${costa}</g><g transform="translate(0 .17)" fill="#a9854a" stroke="#a9854a" stroke-width=".42" stroke-linejoin="round">${costa}</g><g fill="#f3dfaa" stroke="#f3dfaa" stroke-width=".42" stroke-linejoin="round">${costa}</g>${j.puertos.map(puerto).join("")}${enCada((h) => `<polygon transform="${en(HEX[h].x, HEX[h].y + 0.09)}" points="${HEXA}" fill="${CANTO[j.hex[h].t]}"/>`)}${enCada((h) => `<g transform="${en(HEX[h].x, HEX[h].y)}"><polygon points="${HEXA}" fill="url(#suelo${j.hex[h].t})" stroke="#fff" stroke-opacity=".22" stroke-width=".03"/>${TERRENO[j.hex[h].t]}</g>`)}`,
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
  return `<g transform="${en(HEX[h].x, HEX[h].y + 0.08)}" class="ficha ${sale ? "sale" : ""}"><circle cy=".05" r=".31" fill="#5a4320" fill-opacity=".55"/><circle r=".31" fill="${sale ? "#ffe27a" : "#fff6df"}" stroke="#b79a62" stroke-width=".03"/><text y=".08" text-anchor="middle" font-size=".34" font-weight="800" fill="${c}">${n}</text>${Array.from({ length: pt }, (_, i) => `<circle cx="${f2((i - (pt - 1) / 2) * 0.08)}" cy=".185" r=".028" fill="${c}"/>`).join("")}</g>`;
}
function tablero() {
  const j = J(),
    L = sitios(),
    c = colorOf(E.myPeer),
    m = mano.modo,
    s = L.includes(mano.sitio) ? mano.sitio : -1;
  const donde = (i: number) =>
      m === "pista" ? medio(i) : m === "calima" ? [HEX[i].x, HEX[i].y] : [CRUCES[i].x, CRUCES[i].y],
    R = m === "calima" ? 0.82 : 0.42;
  const toque = L.map((i) => {
    const [x, y] = donde(i);
    return `<g class="sitio ${i === s ? "sel" : ""} s-${m}" data-sitio="${i}" role="button" tabindex="0" aria-label="Sitio ${i + 1}" transform="${en(x, y)}"><circle r="${R}" fill="transparent"/><circle class="pt" r="${m === "calima" ? 0.74 : m === "pueblo" ? 0.42 : 0.17}"/></g>`;
  }).join("");
  const fantasma =
    s < 0 || m === "calima"
      ? ""
      : m === "pista"
        ? pista(s, c, "fant")
        : casa(s, m === "casa" ? 1 : 2, c, "fant");
  const robar = j.f === "robo" && mio() ? j.robar : [],
    sitioLadron = m === "calima" && s >= 0 ? s : j.calima;
  // las piezas de más abajo tapan a las de más arriba
  const casas = Object.entries(j.casas)
    .map(([v, x]) => ({ v: +v, id: x[0], n: x[1] }))
    .sort((a, b) => CRUCES[a.v].y - CRUCES[b.v].y);
  return `<svg class="isla" viewBox="-5.2 -4.75 10.4 9.65" role="group" aria-label="El tablero">${suelo()}${enCada(ficha)}${Object.entries(
    j.pistas,
  )
    .map(([e, id]) => pista(+e, colorOf(id)))
    .join("")}${casas
    .map(({ v, id, n }) => {
      const roba = robar.includes(id) && CRUCES[v].hex.includes(j.calima);
      return `${roba ? `<g class="victima" data-ja="roba" data-to="${esc(id)}" role="button" tabindex="0" aria-label="Robar a ${esc(pname(id))}" transform="${en(CRUCES[v].x, CRUCES[v].y)}"><circle r=".5"/></g>` : ""}${casa(v, n, colorOf(id), `${v === j.ultima ? "nuevaC" : ""} pasa`)}`;
    })
    .join(
      "",
    )}<g transform="${en(HEX[sitioLadron].x + 0.02, HEX[sitioLadron].y - 0.02)}">${LADRON}</g>${fantasma}${toque}</svg>`;
}

/* ---- quién va cómo: solo cuántas cartas tiene cada uno, nunca cuáles ---- */
function rivales() {
  const j = J(),
    fin = j.f === "fin",
    ts = P()?.cartas.filter((c) => c.t === "tesoro").length || 0;
  return `<ol class="rivales n${j.orden.length}">${j.orden
    .map((id) => {
      const yo = id === E.myPeer,
        n = puntos(j, id) + (fin ? j.tesoros[id] : yo ? ts : 0);
      return `<li class="${turnoDe(j) === id && !fin ? "toca" : ""} ${yo ? "yo" : ""} ${E.sala.pl[id].off ? "ido" : ""}" data-quien="${esc(id)}" style="--c:${colorOf(id)}">${personaDe(id)}<b class="nom">${quien(id)}</b><span class="pts" title="Puntos">${n}</span><span class="dat"><i class="man" title="Cartas en la mano">${linea("mano")}${j.nman[id]}</i>${j.ncar[id] ? `<i title="Cartas de desarrollo">${linea("compra")}${j.ncar[id]}</i>` : ""}<i class="${j.larga === id ? "oro" : ""}" title="Carretera más larga">${linea("pista")}${j.largo[id]}</i><i class="${j.vientos === id ? "oro" : ""}" title="Caballeros">${linea("alisio")}${j.nali[id]}</i></span></li>`;
    })
    .join("")}</ol>`;
}

/* ---- la mano y lo que se puede hacer ---- */
function miMano() {
  const m = P()?.mano || cero(),
    d = P()?.cartas.length || 0;
  return `<div class="mimano">${m.map((n, i) => `<div class="casilla ${n ? "" : "cero"}" data-mano="${i}">${naipe(i, `<b>${n}</b>`)}<small>${COSAS[i]}</small></div>`).join("")}<button type="button" class="casilla ${d ? "" : "cero"} ${mano.modo === "cartas" ? "sel" : ""}" data-modo="cartas" ${d ? "" : "disabled"}><span class="naipe sorpresa">${linea("compra")}<b>${d}</b></span><small>cartas</small></button></div>`;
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
  return `<div class="obras">${fila("pista", caminos((e) => valePista(j, yo, e)).length > 0)}${fila("casa", cruces((v) => valeCasa(j, yo, v, false)).length > 0)}${fila("pueblo", c.casa > 0)}<button type="button" class="obra ${carta ? "lista" : ""}" data-ja="compra" ${carta ? "" : "disabled"}>${linea("compra")}<b>Desarrollo</b>${cuesta(COSTE.carta)}<em>${j.quedan}</em></button><button type="button" class="obra trueque ${mano.modo === "trato" ? "sel" : ""} ${puede && total(m) ? "lista" : ""}" data-modo="trato" ${puede && total(m) && !j.oferta ? "" : "disabled"}>${linea("trato")}<b>Comerciar</b></button></div>`;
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
  )}${pasos("pide", "Pides", (i) => (da[i] ? 0 : 19))}<div class="par"><button type="button" class="${banco ? "" : "pri"}" data-envia="ofrece" ${vale ? "" : "disabled"}>A los jugadores</button><button type="button" class="${banco ? "pri" : ""}" data-envia="banca" ${banco ? "" : "disabled"}>Al banco</button></div>`;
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
    trueque = `<div class="cambio"><div><small>${de === yo || juega() ? "Das" : "Pide"}</small>${monton(doy)}</div>${linea("trato")}<div><small>${de === yo || juega() ? "Recibes" : "Da"}</small>${monton(saco)}</div></div>`;
  if (de === yo)
    return `<p class="lbl">Tu oferta</p>${trueque}<div class="responden">${j.orden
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
  if (j.oferta && !(mano.visto && !mio())) return hojaOferta();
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
    cuerpo: `<div class="mesaB ${miro ? "mira" : ""}">${rivales()}${letrero()}<div class="mapa">${tablero()}${
      tira
        ? `<button type="button" class="tirada" ${mio() ? 'data-ja="tira"' : "disabled"} aria-label="Tirar los dados"><span class="cubos">${cubo((j.dados || [5, 6])[0])}${cubo((j.dados || [5, 6])[1])}</span>${mio() ? "<b>¡Tira!</b>" : ""}</button>`
        : j.dados && j.f !== "fin"
          ? `<div class="salio" title="Última tirada">${j.dados.map(dado).join("")}</div>`
          : ""
    }${h ? `<div class="hoja ${j.f === "fin" ? "deFin" : ""}">${h}</div>` : ""}</div>${miro ? "" : `${miMano()}${obras()}<div class="accion">${accion()}</div>`}${botonMenu()}<!--falta--></div>`,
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
const antes = { k: "", tiradas: -1, nd: 0, turno: "", mano: null as number[] | null, dejaVer: 0 };
const enMapa = (x: number, y: number) => {
  const s = document.querySelector<SVGSVGElement>("svg.isla"),
    m = s?.getScreenCTM();
  if (!m) return null;
  return { x: m.a * x + m.e, y: m.d * y + m.f };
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
  setTimeout(() => e.classList.add("va"), 1900);
  setTimeout(() => e.remove(), 2300);
}
/* las cartas salen de cada terreno: las tuyas se ven; las de los demás van boca abajo */
function reparte() {
  const j = J(),
    n = j.dados[0] + j.dados[1],
    mias: { r: number; h: number }[] = [];
  let k = 0;
  j.hex.forEach((hx, h) => {
    if (hx.n !== n || h === j.calima) return;
    HEX[h].v.forEach((v) => {
      const c = j.casas[v];
      if (!c || !j.cobra[c[0]]?.[hx.t]) return;
      for (let i = 0; i < c[1]; i++)
        if (c[0] === E.myPeer) mias.push({ r: hx.t, h });
        else vuela(DORSO, enMapa(HEX[h].x, HEX[h].y), chip(c[0]), { espera: 1250 + k++ * 90 });
    });
  });
  llegan(
    mias.map((x) => ({ r: x.r, de: enMapa(HEX[x.h].x, HEX[x.h].y) })),
    1250,
  );
}
/* tus cartas se paran en medio de la pantalla antes de ir a la mano */
function llegan(L: { r: number; de: { x: number; y: number } | null }[], espera: number) {
  if (!L.length) return;
  const c = enMapa(0, 0),
    paso = Math.min(84, (innerWidth - 60) / L.length);
  L.forEach(({ r, de }, i) =>
    vuela(naipe(r), de || c, centro(document.querySelector(`[data-mano="${r}"]`)), {
      espera: espera + i * 70,
      por: c && { x: c.x + (i - (L.length - 1) / 2) * paso, y: c.y },
    }),
  );
  setTimeout(
    () => L.forEach((_, i) => pluck([523, 587, 659, 784, 880][i % 5], i * 0.08, 0.09)),
    espera + 200,
  );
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
  const roba = L.find((x) => x.que === "roba");
  if (!tirada && m && antes.mano) {
    const mas = m.flatMap((x, r) => Array(Math.max(0, x - antes.mano[r])).fill(r) as number[]),
      menos = m.flatMap((x, r) => Array(Math.max(0, antes.mano[r] - x)).fill(r) as number[]);
    // quien roba y a quien le roban saben qué carta era; los demás solo ven pasar una carta
    if (roba?.id === yo && mas.length) {
      cuenta(`Le has robado a <b>${quien(roba.a)}</b> 1 de ${COSAS[mas[0]]}`);
      llegan([{ r: mas[0], de: chip(roba.a) }], 0);
    } else if (roba?.a === yo && menos.length) {
      cuenta(`<b>${quien(roba.id)}</b> te ha robado 1 de ${COSAS[menos[0]]}`);
      vuela(naipe(menos[0]), centro(document.querySelector(`[data-mano="${menos[0]}"]`)), chip(roba.id));
      sfx.no();
    } else if (mas.length) {
      const trato = L.find((x) => x.que === "trato"),
        socio = trato && (trato.id === yo ? trato.a : trato.id);
      llegan(
        mas.slice(0, 8).map((r) => ({ r, de: socio ? chip(socio) : null })),
        0,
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
  Object.assign(antes, { k, tiradas: j.tiradas, nd: j.nd, turno: toca, mano: m && m.slice() });
}

PANTALLAS.borondon = {
  charla: true,
  vista,
  enlaza() {
    if (J().f !== "recu") novedades();
    const q = <T extends Element = HTMLElement>(s: string, f: (b: T) => void) =>
      document.querySelectorAll<T>(".j-borondon " + s).forEach(f);
    const manda = (a: string, x: object) => act({ t: "jg", a, ...x });
    const pon = () => {
      const { modo, sitio } = mano;
      limpiaMano();
      manda(modo, { v: String(sitio) });
      tone(220, 0.12, { to: 110, type: "triangle", g: 0.2 });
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
  pasos: `<p>San Borondón es la octava isla, la que aparece y desaparece. Hoy ha salido, y <b>la vais a poblar entre 2 y 4</b>. Si sois más, juegan los cuatro primeros y los demás miran.</p><ol class="pasos"><li><b>Tiras los dados.</b> Cada terreno con ese número da un material a quien tenga un poblado en sus esquinas, y dos si es una ciudad.</li><li><b>Comercias</b> con los demás o con el banco: cuatro iguales por uno, y menos si tienes puerto.</li><li><b>Construyes</b> carreteras, poblados y ciudades. Entre dos poblados tiene que haber al menos dos tramos.</li></ol><p><b>Puntos:</b> un poblado vale 1 y una ciudad 2. La carretera más larga, desde 5 tramos, da 2. Quien más Caballeros haya jugado, desde 3, otros 2.</p><p><b>Si sale un 7,</b> quien tenga más de 7 cartas suelta la mitad. Quien ha tirado mueve al ladrón, elige a quién robar, y ese terreno deja de dar.</p>`,
  ajustes: (segL) =>
    `<p class="lbl">Puntos para ganar <span class="cnt">con 8 es más corta</span></p>${segL(
      "smeta",
      [
        ["7", "7"],
        ["8", "8"],
        ["10", "10"],
      ],
      "Puntos para ganar",
    )}`,
};
