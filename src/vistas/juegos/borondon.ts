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
import { CALIMA, CASA, COSAS, PUEBLO, TERRENO, cosa, dado, icarta } from "../../dibujos/isla";
import { sfx, pluck } from "../../sonido/audio";
import { confetti } from "../reacciones";
import { render } from "../dibujar";
import { PANTALLAS, type Marco, espera, lista, plural, quien, tiempo } from "../mesa";

const J = () => E.sala.jg as Borondon;
const P = () => E.privJ as PrivadoBorondon | null;
const juega = () => J().orden.includes(E.myPeer);
const mio = () => turnoDe(J()) === E.myPeer;
const cero = () => [0, 0, 0, 0, 0];
const total = (m: number[]) => m.reduce((a, b) => a + b, 0);

/* lo que se está eligiendo en este móvil y aún no se ha enviado */
type Modo = "" | "pista" | "casa" | "pueblo" | "calima" | "trato" | "cosecha" | "acaparar";
const mano = { modo: "" as Modo, sitio: -1, da: cero(), pide: cero(), clave: "" };
function limpiaMano() {
  Object.assign(mano, { modo: "", sitio: -1, da: cero(), pide: cero() });
}
function repasaMano() {
  const j = J(),
    k = [j.f, j.turno, j.fund, j.ultima, j.tiradas].join();
  if (k !== mano.clave) {
    limpiaMano();
    mano.clave = k;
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
const medio = (e: number) => {
  const { a, b } = CAMINOS[e];
  return [(CRUCES[a].x + CRUCES[b].x) / 2, (CRUCES[a].y + CRUCES[b].y) / 2];
};
const linea = (e: number, corta = 0.16) => {
  const { a, b } = CAMINOS[e],
    A = CRUCES[a],
    B = CRUCES[b],
    m = (p: number, q: number, t: number) => f2(p + (q - p) * t);
  return `M${m(A.x, B.x, corta)} ${m(A.y, B.y, corta)}L${m(A.x, B.x, 1 - corta)} ${m(A.y, B.y, 1 - corta)}`;
};
const pista = (e: number, c: string, cls = "") =>
  `<g class="${cls}"><path d="${linea(e)}" stroke="#17253f" stroke-width=".27" stroke-linecap="round"/><path d="${linea(e)}" stroke="${c}" stroke-width=".17" stroke-linecap="round"/></g>`;
const pieza = (v: number, d: string, c: string, cls = "") =>
  `<g transform="translate(${f2(CRUCES[v].x)} ${f2(CRUCES[v].y)})"><path class="${cls}" d="${d}" fill="${c}" stroke="#17253f" stroke-width=".07" stroke-linejoin="round"/></g>`;
const HEXA = [0, 1, 2, 3, 4, 5]
  .map((i) => {
    const t = ((60 * i + 30) * Math.PI) / 180;
    return `${f2(Math.cos(t) * 0.97)},${f2(Math.sin(t) * 0.97)}`;
  })
  .join(" ");
function terreno(h: number) {
  const j = J(),
    { t, n } = j.hex[h],
    sale = j.dados && j.f !== "tirar" && n === j.dados[0] + j.dados[1] && h !== j.calima,
    fuerte = n === 6 || n === 8,
    pt = n ? 6 - Math.abs(7 - n) : 0;
  return `<g transform="translate(${f2(HEX[h].x)} ${f2(HEX[h].y)})"><polygon points="${HEXA}" fill="${TERRENO[t][0]}"/>${TERRENO[t][1]}${
    n
      ? `<g class="${sale ? "sale" : ""}"><circle cy=".28" r=".37" fill="${sale ? "#ffe08a" : "#fff8e6"}" stroke="#17253f" stroke-opacity=".35" stroke-width=".04"/><text y=".37" text-anchor="middle" font-size=".4" font-weight="800" fill="${fuerte ? "#c3281b" : "#17253f"}">${n}</text>${Array.from({ length: pt }, (_, i) => `<circle cx="${f2((i - (pt - 1) / 2) * 0.095)}" cy=".5" r=".033" fill="${fuerte ? "#c3281b" : "#17253f"}"/>`).join("")}</g>`
      : ""
  }${h === j.calima ? CALIMA : ""}</g>`;
}
function puerto({ e, t }: { e: number; t: number }) {
  const [x, y] = medio(e),
    r = Math.hypot(x, y),
    px = x + (x / r) * 0.62,
    py = y + (y / r) * 0.62,
    { a, b } = CAMINOS[e];
  return `<g><path d="M${f2(CRUCES[a].x)} ${f2(CRUCES[a].y)}L${f2(px)} ${f2(py)}L${f2(CRUCES[b].x)} ${f2(CRUCES[b].y)}" stroke="#f7e3bd" stroke-width=".09" stroke-dasharray=".12 .08" fill="none"/><g transform="translate(${f2(px)} ${f2(py)})"><circle r=".4" fill="#fff" stroke="#0f5c8c" stroke-width=".05"/>${
    t < 0
      ? '<text y=".12" text-anchor="middle" font-size=".34" font-weight="800" fill="#17253f">3:1</text>'
      : `<svg x="-.25" y="-.36" width=".5" height=".5" viewBox="0 0 24 24">${cosa(t).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg><text y=".33" text-anchor="middle" font-size=".24" font-weight="800" fill="#17253f">2:1</text>`
  }</g></g>`;
}
/* la costa: la isla un poco más grande, redondeada por el trazo */
const COSTA = HEX.map((h) => `<polygon transform="translate(${f2(h.x)} ${f2(h.y)})" points="${HEXA}"/>`).join(
  "",
);
function tablero() {
  const j = J(),
    L = sitios(),
    c = colorOf(E.myPeer),
    m = mano.modo,
    s = L.includes(mano.sitio) ? mano.sitio : -1;
  const donde = (i: number) =>
      m === "pista" ? medio(i) : m === "calima" ? [HEX[i].x, HEX[i].y] : [CRUCES[i].x, CRUCES[i].y],
    R = m === "calima" ? 0.8 : 0.4;
  const toque = L.map((i) => {
    const [x, y] = donde(i);
    return `<g class="sitio ${i === s ? "sel" : ""} s-${m}" data-sitio="${i}" role="button" tabindex="0" aria-label="Sitio ${i + 1}" transform="translate(${f2(x)} ${f2(y)})"><circle r="${R}" fill="transparent"/><circle class="pt" r="${m === "calima" ? 0.72 : m === "pueblo" ? 0.4 : 0.15}"/></g>`;
  }).join("");
  const fantasma =
    s < 0
      ? ""
      : m === "pista"
        ? pista(s, c, "fant")
        : m === "calima"
          ? ""
          : pieza(s, m === "casa" ? CASA : PUEBLO, c, "fant");
  return `<div class="isla"><svg viewBox="-5.45 -4.95 10.9 9.9" role="group" aria-label="La isla"><g fill="#f0dca6" stroke="#f0dca6" stroke-width=".46" stroke-linejoin="round">${COSTA}</g>${j.puertos.map(puerto).join("")}${HEX.map((_, h) => terreno(h)).join("")}${Object.entries(
    j.pistas,
  )
    .map(([e, id]) => pista(+e, colorOf(id)))
    .join("")}${Object.entries(j.casas)
    .map(([v, [id, n]]) => pieza(+v, n === 2 ? PUEBLO : CASA, colorOf(id), +v === j.ultima ? "ulti" : ""))
    .join("")}${fantasma}${toque}</svg></div>`;
}

/* ---- la mano y lo que se puede hacer ---- */
const cuesta = (c: number[]) => c.map((n, i) => cosa(i).repeat(n)).join("");
const cosas = (c: number[]) =>
  c
    .map((n, i) => (n ? `<span class="ncosa">${n} ${cosa(i)}<span class="vh">${COSAS[i]}</span></span>` : ""))
    .join("");
const enTexto = (c: number[]) =>
  c
    .map((n, i) => (n ? `${n} de ${COSAS[i]}` : ""))
    .filter(Boolean)
    .join(" y ");
const miMano = () => {
  const m = P()?.mano || cero();
  return `<p class="lbl">Lo que tienes <span class="cnt">${plural(total(m), "carta", "cartas")}</span></p><div class="mano">${m.map((n, i) => `<div class="${n ? "" : "cero"}">${cosa(i)}<b>${n}</b><small>${COSAS[i]}</small></div>`).join("")}</div>`;
};
/* fila de más y menos sobre una de las dos listas */
function pasos(que: "da" | "pide", titulo: string, max: (i: number) => number) {
  const L = mano[que];
  return `<p class="lbl">${titulo}</p><div class="pasitos">${L.map((n, i) => `<div class="${n ? "hay" : ""}"><button type="button" data-mas="${que}" data-i="${i}" ${n >= max(i) ? "disabled" : ""} aria-label="Una más de ${COSAS[i]}">${cosa(i)}<b>${n}</b></button><button type="button" data-menos="${que}" data-i="${i}" ${n ? "" : "disabled"} aria-label="Una menos de ${COSAS[i]}">−</button></div>`).join("")}</div>`;
}
const CARTAS: Record<CartaIsla, [string, string]> = {
  alisio: ["Alisios", "Mueves la calima y robas una carta"],
  tesoro: ["Tesoro", "Vale 1 punto. No se enseña hasta el final"],
  caminos: ["Caminos reales", "Pones dos pistas gratis"],
  cosecha: ["Buena cosecha", "Coges dos cosas del banco"],
  acaparar: ["Acaparador", "Dices una cosa y te dan todas las que haya"],
};
function misCartas() {
  const j = J(),
    L = P()?.cartas || [];
  if (!L.length) return "";
  const tipos = [...new Set(L.map((c) => c.t))];
  return `<p class="lbl">Tus cartas <span class="cnt">una por turno</span></p><ul class="cartas">${tipos
    .map((t) => {
      const de = L.filter((c) => c.t === t),
        lista =
          t !== "tesoro" &&
          mio() &&
          !j.jugada &&
          de.some((c) => !c.nueva) &&
          (j.f === "juega" || (j.f === "tirar" && t === "alisio"));
      return `<li>${icarta(t)}<span><b>${CARTAS[t][0]}${de.length > 1 ? ` ×${de.length}` : ""}</b><small>${CARTAS[t][1]}</small></span>${t === "tesoro" ? "" : `<button type="button" data-usa="${t}" ${lista ? "" : "disabled"}>Jugar</button>`}</li>`;
    })
    .join("")}</ul>`;
}
function acciones() {
  const j = J(),
    yo = E.myPeer,
    m = P()?.mano || cero(),
    c = cuantas(j, yo),
    fila = (k: "pista" | "casa" | "pueblo", n: string, da: string, hay: boolean) => {
      const caro = !llega(m, COSTE[k]),
        nota =
          c[k] >= TOPE[k]
            ? "No te quedan"
            : !hay
              ? k === "pueblo"
                ? "Necesitas una casa"
                : k === "casa"
                  ? "Alarga tus pistas"
                  : "No hay sitio"
              : da;
      return `<button type="button" class="obra ${mano.modo === k ? "sel" : ""}" data-modo="${k}" ${caro || !hay || c[k] >= TOPE[k] ? "disabled" : ""}><b>${n}</b><span class="precio">${cuesta(COSTE[k])}</span><small>${nota}</small></button>`;
    };
  return `<p class="lbl">Construir</p><div class="obras">${fila("pista", "Pista", "Para llegar más lejos", caminos((e) => valePista(j, yo, e)).length > 0)}${fila("casa", "Casa", "1 punto", cruces((v) => valeCasa(j, yo, v, false)).length > 0)}${fila("pueblo", "Pueblo", "2 puntos, cobra doble", c.casa > 0)}<button type="button" class="obra" data-ja="compra" ${j.quedan && llega(m, COSTE.carta) ? "" : "disabled"}><b>Carta</b><span class="precio">${cuesta(COSTE.carta)}</span><small>${j.quedan ? `Sorpresa, quedan ${j.quedan}` : "No quedan"}</small></button></div>`;
}
function trato() {
  const j = J(),
    yo = E.myPeer,
    m = P()?.mano || cero(),
    r = cambios(j, yo),
    { da, pide } = mano,
    vale = total(da) > 0 && total(pide) > 0,
    // el banco solo acepta montones enteros
    banco =
      vale &&
      da.every((n, i) => n % r[i] === 0) &&
      da.reduce((s, n, i) => s + n / r[i], 0) === total(pide) &&
      llega(j.banco, pide);
  return `<div class="trato">${pasos("da", "Das", (i) => (pide[i] ? 0 : m[i]))}${pasos("pide", "Pides", (i) => (da[i] ? 0 : 19))}<p class="note">El banco te cambia ${r
    .map((n, i) => `${n} de ${COSAS[i]}`)
    .join(
      ", ",
    )} por 1 de lo que quieras.</p><div class="par"><button type="button" data-envia="ofrece" ${vale ? "" : "disabled"}>Proponer a los demás</button><button type="button" data-envia="banca" ${banco ? "" : "disabled"}>Con el banco</button></div><button type="button" class="link" data-modo="">Cerrar</button></div>`;
}
function oferta() {
  const j = J(),
    o = j.oferta,
    yo = E.myPeer;
  if (!o) return "";
  const de = turnoDe(j);
  if (de === yo)
    return `<div class="oferta"><p>Ofreces ${cosas(o.da)} por ${cosas(o.pide)}</p>${o.si.map((id) => `<button type="button" class="pri" data-ja="cierra" data-to="${esc(id)}">Cambiar con ${esc(pname(id))}</button>`).join("")}${o.no.length ? `<p class="note">${lista(o.no)} no ${o.no.length > 1 ? "quieren" : "quiere"}.</p>` : ""}${o.si.length ? "" : `<p class="note">Esperando respuesta…</p>`}<button type="button" class="link" data-ja="retira">Retirar la oferta</button></div>`;
  const puedo = llega(P()?.mano || cero(), o.pide);
  return `<div class="oferta"><p><b>${esc(pname(de))}</b> te da ${cosas(o.da)} por ${cosas(o.pide)}</p>${
    !juega()
      ? ""
      : o.si.includes(yo)
        ? `<p class="note">Has aceptado. Ahora decide ${esc(pname(de))}.</p><button type="button" class="link" data-ja="no">Me lo he pensado mejor</button>`
        : o.no.includes(yo)
          ? `<p class="note">Has dicho que no.${puedo ? "" : " No tienes lo que pide."}</p>${puedo ? `<button type="button" class="link" data-ja="acepta">Acepto</button>` : ""}`
          : `<div class="par"><button type="button" class="pri" data-ja="acepta" ${puedo ? "" : "disabled"}>Acepto</button><button type="button" data-ja="no">No</button></div>${puedo ? "" : `<p class="note">No tienes lo que pide.</p>`}`
  }</div>`;
}
function eligeCosas(n: number, t: "cosecha" | "acaparar") {
  const j = J();
  return `<div class="trato">${pasos("pide", n === 2 ? "Coge dos cosas" : "¿Qué quieres acaparar?", (i) => (total(mano.pide) >= n ? 0 : t === "cosecha" ? j.banco[i] : 1))}<button type="button" class="pri big" data-envia="${t}" ${total(mano.pide) === n ? "" : "disabled"}>${n === 2 ? "Cogerlas" : "Pedírselas a todos"}</button><button type="button" class="link" data-modo="">Cancelar</button></div>`;
}
/* ---- quién va cómo ---- */
function gentes() {
  const j = J(),
    fin = j.f === "fin",
    ts = P()?.cartas.filter((c) => c.t === "tesoro").length || 0;
  return `<p class="lbl">Hasta ${j.meta} puntos</p><ol class="colonos">${j.orden
    .map((id) => {
      const yo = id === E.myPeer,
        extra = fin ? j.tesoros[id] : yo ? ts : 0,
        robar = j.f === "robo" && mio() && j.robar.includes(id),
        cobra = j.f === "juega" && j.cobra[id];
      return `<li class="${turnoDe(j) === id && !fin ? "toca" : ""} ${yo ? "yo" : ""} ${E.sala.pl[id].off ? "ido" : ""}" style="--c:${colorOf(id)}">${personaDe(id)}<div><b>${quien(id)}</b><span>${plural(j.nman[id], "carta", "cartas")}${j.ncar[id] ? `, ${plural(j.ncar[id], "sorpresa", "sorpresas")}` : ""}${j.largo[id] ? `, pista de ${j.largo[id]}` : ""}${j.nali[id] ? `, ${j.nali[id]} alisios` : ""}</span>${j.larga === id ? "<i>Pista más larga, +2</i>" : ""}${j.vientos === id ? "<i>Más alisios, +2</i>" : ""}${cobra ? `<span class="cobra">+ ${cosas(cobra)}</span>` : ""}</div>${robar ? `<button type="button" class="pri" data-ja="roba" data-to="${esc(id)}">Robarle</button>` : `<em>${puntos(j, id) + (fin || yo ? extra : 0)}</em>`}</li>`;
    })
    .join("")}</ol>`;
}
const DIARIO: Record<string, (n: { a?: Id; n?: number[] }) => string> = {
  casa: () => "ha hecho una casa",
  pista: () => "ha hecho una pista",
  pueblo: () => "ha levantado un pueblo",
  compra: () => "ha comprado una carta sorpresa",
  siete: () => "ha sacado un 7: llega la calima",
  calima: () => "ha movido la calima",
  roba: (x) => `ha robado una carta a ${quien(x.a)}`,
  trato: (x) => `ha hecho un cambio con ${quien(x.a)}`,
  banco: (x) => `ha sacado del banco ${enTexto(x.n)}`,
  alisio: () => "ha jugado Alisios",
  caminos: () => "ha jugado Caminos reales",
  cosecha: () => "ha jugado Buena cosecha",
  acaparar: () => "ha jugado Acaparador",
};
const diario = () => {
  const L = J().diario.slice(-5).reverse();
  return L.length
    ? `<p class="lbl">Lo último</p><ul class="diario">${L.map((x) => `<li><b>${quien(x.id)}</b> ${(DIARIO[x.que]?.(x) || "").replace("ha ", x.id === E.myPeer ? "has " : "ha ")}</li>`).join("")}</ul>`
    : "";
};

const PONER: Partial<Record<Modo, string>> = {
  casa: "Poner la casa aquí",
  pista: "Poner la pista aquí",
  pueblo: "Levantar el pueblo aquí",
  calima: "Llevar la calima aquí",
};
/* lo que va debajo del tablero: siempre el siguiente paso, y solo ese */
function mando() {
  const j = J(),
    m = mano.modo;
  if (!mio() || j.f === "fin") return "";
  if (PONER[m]) {
    const ok = sitios().includes(mano.sitio);
    return `<button type="button" class="pri big" data-pon ${ok ? "" : "disabled"}>${ok ? PONER[m] : m === "calima" ? "Toca un terreno" : "Toca un sitio de la isla"}</button>${j.f === "juega" && !j.gratis ? `<button type="button" class="link" data-modo="">Cancelar</button>` : ""}`;
  }
  if (j.f === "tirar") return `<button type="button" class="pri big" data-ja="tira">Tirar los dados</button>`;
  if (j.f === "juega" && !m)
    return `<div class="par turno"><button type="button" data-modo="trato" ${total(P()?.mano || []) && !j.oferta ? "" : "disabled"}>Cambiar cosas</button><button type="button" class="pri" data-ja="pasa">Terminar turno</button></div>`;
  return "";
}
function vista(): Marco {
  repasaMano();
  const j = J(),
    yo = E.myPeer,
    t = turnoDe(j),
    mi = mio(),
    nom = pname(t),
    dados = j.dados ? `<span class="dados">${j.dados.map(dado).join("")}</span>` : "",
    miro = juega() ? "" : `<p class="note">Estás mirando la partida.</p>`;
  let titulo = mi ? "Te toca" : `Le toca a ${nom}`,
    texto = "",
    extra = "";
  switch (j.f) {
    case "fundar":
      titulo = mi ? (j.ultima == null ? "Pon una casa" : "Y su primera pista") : `${nom} está desembarcando`;
      texto = mi
        ? j.ultima == null
          ? `Mejor donde se junten números que salen mucho, como el 6 o el 8.${j.fund >= j.orden.length ? " Con esta segunda casa ya cobras lo que tenga alrededor." : ""}`
          : "Tiene que salir de la casa que acabas de poner."
        : "Cada uno pone dos casas con su pista, por turnos.";
      break;
    case "tirar":
      texto = mi
        ? "Tira los dados: cobra quien tenga casa junto al número que salga."
        : `${nom} va a tirar los dados.`;
      break;
    case "descarte": {
      const n = j.tira[yo],
        hecho = j.listos.includes(yo);
      titulo = "¡Un 7! Hay que soltar la mitad";
      texto = n && !hecho ? `Tienes más de 7 cartas. Elige ${n} para devolver al banco.` : "";
      if (n && !hecho)
        extra = `<div class="trato">${pasos("da", `Sueltas ${total(mano.da)} de ${n}`, (i) => (total(mano.da) >= n ? 0 : P()?.mano[i] || 0))}<button type="button" class="pri big" data-envia="descarta" ${total(mano.da) === n ? "" : "disabled"}>Soltarlas</button></div>`;
      else extra = espera(n ? "Hecho." : "Quien tiene más de 7 cartas suelta la mitad.");
      break;
    }
    case "calima":
      titulo = mi ? "Mueve la calima" : `${nom} mueve la calima`;
      texto = mi
        ? "El terreno donde la pongas deja de producir, y le robas una carta a quien tenga casa allí."
        : "Donde caiga, no se cobra.";
      break;
    case "robo":
      titulo = mi ? "¿A quién le robas?" : `${nom} va a robar una carta`;
      break;
    case "juega":
      texto = j.gratis
        ? mi
          ? `Te ${j.gratis > 1 ? "quedan dos pistas" : "queda una pista"} gratis.`
          : ""
        : mi && !j.oferta
          ? "Construye, cambia cosas o termina tu turno."
          : "";
      break;
    default: {
      const g = j.gana;
      titulo = g === yo ? "¡La isla es tuya!" : `La isla es de ${pname(g)}`;
      const n = j.tesoros[g];
      texto = `${g === yo ? "Has llegado" : "Ha llegado"} a ${puntos(j, g) + n} puntos${n ? `, ${n === 1 ? "uno de ellos con un tesoro escondido" : `${n} de ellos con tesoros escondidos`}` : ""}. Y ahora San Borondón vuelve a desaparecer.`;
    }
  }
  const mia = !juega() || j.f === "fin" ? miro : miMano() + misCartas(),
    medioTurno =
      j.f === "juega" && mi
        ? mano.modo === "trato"
          ? trato()
          : mano.modo === "cosecha"
            ? eligeCosas(2, "cosecha")
            : mano.modo === "acaparar"
              ? eligeCosas(1, "acaparar")
              : ""
        : "",
    // con los dados sin tirar o eligiendo sitio, construir no viene a cuento
    obras = j.f === "juega" && mi && !medioTurno && !j.gratis ? acciones() : "";
  return {
    meta:
      j.f === "fin"
        ? "Fin de la partida"
        : j.f === "fundar"
          ? "El desembarco"
          : `Turno ${j.tiradas + (j.f === "tirar" ? 1 : 0)}`,
    titulo,
    cuerpo: `${tiempo()}${dados || texto ? `<div class="dicho">${j.f === "fundar" || j.f === "tirar" ? "" : dados}${texto ? `<p>${texto}</p>` : ""}</div>` : ""}${oferta()}${extra}${tablero()}${mando()}${medioTurno}`,
    panel: `${j.f === "robo" && mi ? "" : mia}${obras}${gentes()}${diario()}`,
  };
}

PANTALLAS.borondon = {
  charla: true,
  vista,
  enlaza() {
    const q = <T extends Element = HTMLElement>(s: string, f: (b: T) => void) =>
      document.querySelectorAll<T>(".j-borondon " + s).forEach(f);
    const manda = (a: string, x: object) => act({ t: "jg", a, ...x });
    q<SVGGElement>("[data-sitio]", (g) => {
      const toca = () => {
        mano.sitio = +g.dataset.sitio;
        render();
      };
      g.onclick = toca;
      g.onkeydown = (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toca();
        document.querySelector<HTMLElement>("[data-pon]")?.focus();
      };
    });
    q("[data-pon]", (b) => {
      b.onclick = () => {
        const { modo, sitio } = mano;
        limpiaMano();
        manda(modo, { v: String(sitio) });
        render();
      };
    });
    q("[data-modo]", (b) => {
      b.onclick = () => {
        const m = b.dataset.modo as Modo,
          igual = mano.modo === m;
        limpiaMano();
        mano.modo = igual ? "" : m;
        render();
        if (mano.modo && mano.modo !== "trato")
          document.querySelector(".isla").scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
    });
    q("[data-usa]", (b) => {
      b.onclick = () => {
        const t = b.dataset.usa as CartaIsla;
        limpiaMano();
        if (t === "cosecha" || t === "acaparar") mano.modo = t;
        else manda("usa", { v: t });
        render();
        if (mano.modo)
          document.querySelector(".trato")?.scrollIntoView({ block: "center", behavior: "smooth" });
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
      if (!juega() || j.gana === E.myPeer) {
        sfx.win();
        confetti();
      } else sfx.out();
    } else if (f === "descarte" || f === "calima") sfx.evt();
    else if (f === "tirar" && mio()) sfx.go();
    else if (j.oferta) sfx.join();
    else if (f === "juega" && j.cobra[E.myPeer]) [523, 659, 784].forEach((x, i) => pluck(x, i * 0.09, 0.09));
    else sfx.pass();
  },
  pasos: `<p>San Borondón es la octava isla, la que aparece y desaparece. Hoy ha salido, y <b>la vais a poblar entre 2 y 4</b>. Si sois más, juegan los cuatro primeros y los demás miran.</p><ol class="pasos"><li><b>Tiras los dados.</b> Cada terreno con ese número da una carta a quien tenga una casa en sus esquinas, y dos si es un pueblo.</li><li><b>Cambias</b> lo que te sobre con los demás, o con el banco: cuatro iguales por una, y menos si tienes puerto.</li><li><b>Construyes</b> pistas, casas y pueblos. Entre casa y casa tiene que haber al menos dos tramos.</li></ol><p><b>Puntos:</b> una casa vale 1 y un pueblo 2. La pista más larga, desde 5 tramos, da 2. Quien más Alisios haya jugado, desde 3, otros 2. Y cada tesoro escondido, 1.</p><p><b>Si sale un 7,</b> llega la calima: quien tenga más de 7 cartas suelta la mitad, y quien ha tirado la pone sobre un terreno, que deja de dar, y roba una carta.</p>`,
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
