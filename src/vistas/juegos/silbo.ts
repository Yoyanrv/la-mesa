import type { Id, PrivadoSilbo, Silbo } from "../../tipos";
import { E, personaDe, pname } from "../../estado";
import { act } from "../../red/conexion";
import { limpio } from "../../juegos/base";
import { BARRANCO, NEUTRA, delBando, listos, pegaPista } from "../../juegos/silbo";
import { esc } from "../../util";
import { pluck, sfx } from "../../sonido/audio";
import { burn } from "../efectos";
import { confetti } from "../reacciones";
import { REVERSO_SILBO, SENAL } from "../../dibujos/escenarios";
import { avisa } from "../aviso";
import { carton, escena, fila, nota } from "../escena";
import { PANTALLAS, type Marco, juego, lista } from "../mesa";

const J = () => E.sala.jg as Silbo;
export const BANDOS = ["Cumbre", "Costa"];
const NOM = ["cu", "co", "ne", "ba"];

const DICE = ["¡Es de la Cumbre!", "¡Es de la Costa!", "No es de nadie", "¡Al barranco!"];
const cara = (p: string, v: number) => `<span class="boca v-${NOM[v]}">${SENAL[v]}<b>${esc(p)}</b></span>`;

function tablero() {
  const j = J(),
    yo = E.myPeer,
    clave = j.clave || (E.privJ as PrivadoSilbo | null)?.clave,
    toco = j.f === "toca" && j.tm[yo] === j.turno && !j.sil.includes(yo) && juego();
  return `<div class="tablero ${clave && j.f !== "fin" ? "secreto" : ""}">${j.pal
    .map((p, i) => {
      const v = j.ver[i],
        sen = (Object.keys(j.sel) as Id[]).filter((id) => j.sel[id] === i),
        cls = [
          v != null ? "v-" + NOM[v] : clave ? "k-" + NOM[clave[i]] : "",
          v != null ? "abierta" : "",
          j.ult === i && j.f !== "fin" ? "ult" : "",
          sen.length ? "apunta" : "",
          p.length > 8 ? (p.length > 10 ? "muylarga" : "larga") : "",
        ].join(" "),
        dentro = `${v != null ? SENAL[v] : ""}<span lang="es">${esc(p)}</span>${sen.length ? `<small>${sen.includes(yo) ? "Toca otra vez" : lista(sen)}</small>` : ""}`;
      return toco && v == null
        ? `<button type="button" class="${cls}" data-ja="toca" data-v="${i}">${dentro}</button>`
        : `<div class="${cls}">${dentro}</div>`;
    })
    .join("")}</div>`;
}
/* cada bando en su lado del barranco, con quien silba delante */
const pena = (t: number) => {
  const j = J(),
    empieza = j.f === "equipos",
    ids = delBando(t).sort((a, b) => Number(b === j.sil[t]) - Number(a === j.sil[t]));
  return `<div class="pena b${t} ${j.turno === t && j.f !== "fin" && !empieza ? "va" : ""} ${j.f === "fin" && j.gana === t ? "gana" : ""}"><p><b>${BANDOS[t]}</b>${empieza ? "" : `<em>${j.quedan[t]}</em><span>${j.quedan[t] === 1 ? "le queda" : "le quedan"}</span>`}</p>${fila(
    (id) => ({
      extra: j.sil[t] === id ? `<i class="ondas">${ONDAS}</i>` : "",
      cls: j.sil[t] === id ? "silbador" : "",
      nota: j.sil[t] === id && empieza ? "Silba" : "",
    }),
    ids,
  )}${
    j.hist.some((h) => h.t === t)
      ? `<ul class="silbidos">${j.hist
          .filter((h) => h.t === t)
          .slice(-4)
          .reverse()
          .map((h) => `<li><b>${esc(h.p)}</b> ${h.n}<small>${h.ok} de ${h.n}</small></li>`)
          .join("")}</ul>`
      : ""
  }</div>`;
};
const historial = () =>
  J().hist.length
    ? `<p class="lbl">Silbidos</p><ul class="silbidos">${J()
        .hist.slice()
        .reverse()
        .map((h) => `<li class="b${h.t}"><b>${esc(h.p)}</b> ${h.n}<small>${h.ok} de ${h.n}</small></li>`)
        .join("")}</ul>`
    : "";
const ONDAS =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#17253f" stroke-width="3" stroke-linecap="round"><path d="M6 9q3 3 0 6M11 6q6 6 0 12M16 3q9 9 0 18"/></g></svg>';

function vista(): Marco {
  const j = J(),
    yo = E.myPeer,
    t = j.tm[yo],
    mio = t === j.turno && juego(),
    pinta = (x: Parameters<typeof escena>[0], sigue?: string): Marco => ({
      meta: "",
      titulo: "",
      entera: true,
      sigue,
      cuerpo: escena({ ...x, centro: `<div class="orillas">${pena(0)}${pena(1)}${x.centro}</div>` }),
      panel: historial(),
    });
  if (j.f === "equipos")
    return pinta(
      {
        titulo: "Dos lados del barranco",
        cls: "equipos",
        centro: "",
        pie: `${nota(
          listos()
            ? "<b>Quien silba</b> ve de quién es cada palabra y da las pistas."
            : `Hacen falta dos personas en cada bando. Falta gente en ${delBando(0).length < 2 ? "la Cumbre" : "la Costa"}.`,
        )}${juego() ? `<button data-ja="bando">Pasarme a la ${BANDOS[1 - t]}</button><button data-ja="silbo" ${j.sil[t] === yo ? "disabled" : ""}>${j.sil[t] === yo ? "Silbas tú" : "Quiero silbar yo"}</button>` : ""}`,
      },
      listos() ? "Empezar" : "",
    );
  const silba = j.sil[j.turno];
  if (j.f === "pista")
    return pinta({
      sub: `Turno de la ${BANDOS[j.turno]}`,
      titulo: silba === yo ? "Silba una pista" : `Silba ${esc(pname(silba))}`,
      cls: "t" + j.turno,
      centro: tablero(),
      pie:
        silba === yo
          ? `<form class="silba" data-silba><input data-keep="s${j.hist.length}" maxlength="22" autocomplete="off" aria-label="Tu palabra" placeholder="Una palabra"><div class="cuantas" role="radiogroup" aria-label="Cuántas palabras">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="cuantas" value="${n}" ${n === cuantas ? "checked" : ""}><span>${n}</span></label>`).join("")}</div><button class="pri">Silbar</button><p class="avisoc" id="avs" role="status"></p></form>`
          : nota(mio ? "Atentos: en cuanto silbe, os toca." : `Le toca a la ${BANDOS[j.turno]}.`),
    });
  if (j.f === "toca")
    return pinta({
      sub: `La ${BANDOS[j.turno]} busca`,
      titulo: `<span class="silbido">${ONDAS}${esc(j.pista.p)} <em>${j.pista.n}</em></span>`,
      cls: "t" + j.turno,
      centro: tablero(),
      pie: `${nota(
        yo === silba
          ? "Ahora callas tú: que lo saquen ellos."
          : mio
            ? `Toca para señalar y <b>otra vez para destapar</b>. ${j.tiros === 1 ? "Queda 1 intento" : `Quedan ${j.tiros} intentos`}.`
            : `Le ${j.tiros === 1 ? "queda 1 intento" : `quedan ${j.tiros} intentos`}.`,
      )}${mio && yo !== silba ? `<button class="seg2" data-ja="paso">Nos plantamos</button>` : ""}`,
    });
  return pinta({
    sub:
      j.motivo === "barranco"
        ? `La ${BANDOS[1 - j.gana]} se ha caído por el barranco`
        : "Han salido todas sus palabras",
    titulo: `¡Gana la ${BANDOS[j.gana]}!`,
    cls: "t" + j.gana,
    centro: tablero(),
  });
}
let cuantas = 2;
/* cuántas palabras destapadas ha enseñado ya este móvil */
let vistas = -1;

PANTALLAS.silbo = {
  charla: true,
  vista,
  enlaza() {
    if (vistas < 0) vistas = J().ver.filter((v) => v != null).length;
    const f = document.querySelector<HTMLFormElement>("form[data-silba]");
    if (!f) return;
    f.querySelectorAll<HTMLInputElement>('[name="cuantas"]').forEach(
      (r) => (r.onchange = () => (cuantas = +r.value)),
    );
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = limpio(f.querySelector<HTMLInputElement>("[data-keep]").value, 22),
        mal = pegaPista(J(), v);
      document.querySelector("#avs").textContent = mal;
      if (!mal) act({ t: "jg", a: "pista", v, n: cuantas });
    };
  },
  suena(f) {
    const j = J(),
      yo = E.myPeer,
      abiertas = j.ver.filter((v) => v != null).length,
      nueva = j.ult != null && abiertas > vistas;
    vistas = abiertas;
    // la palabra destapada se da la vuelta en grande
    if (nueva) {
      const v = j.ver[j.ult];
      carton(REVERSO_SILBO, cara(j.pal[j.ult], v), DICE[v], "s-" + NOM[v]);
      setTimeout(() => {
        if (v === BARRANCO) burn();
        else if (v === NEUTRA || (juego() && v !== j.tm[yo])) sfx.no();
        else sfx.reveal();
      }, 700);
    }
    if (f === "fin")
      setTimeout(
        () => {
          if (!juego() || j.tm[yo] === j.gana) {
            sfx.win();
            confetti();
          } else sfx.out();
        },
        nueva ? 1500 : 0,
      );
    else if (f === "toca" && !nueva && j.hist.at(-1)?.ok === 0 && j.tiros === j.pista.n + 1) {
      [988, 1319, 1175].forEach((x, i) => pluck(x, i * 0.14, 0.1));
      if (juego() && j.tm[yo] === j.turno && j.sil[j.turno] !== yo)
        avisa(`${j.pista.p}, ${j.pista.n}`, "Buscad las palabras");
    } else if (f === "pista" && j.sil[j.turno] === yo)
      setTimeout(() => avisa("¡Te toca silbar!", "Una palabra y un número", personaDe(yo)), nueva ? 2300 : 0);
    else if (!nueva) sfx.pass();
  },
  pasos: `<p>Dos bandos, la <b>Cumbre</b> y la <b>Costa</b>, a cada lado del barranco. En el tablero hay 25 palabras y <b>solo quien silba sabe de quién es cada una</b>.</p><ol class="pasos"><li><b>Quien silba da una palabra y un número.</b> «Mar, 3» quiere decir que tres de las vuestras tienen que ver con el mar.</li><li><b>Su bando las busca.</b> Puede destapar una más de las que dice el número.</li><li><b>Si sale una que no es vuestra,</b> pasa el turno. Si es del otro bando, se la regaláis.</li></ol><p><b>Gana</b> el primero que encuentra todas las suyas. Pero una de las palabras es <b>el barranco</b>: quien la destapa pierde en el acto.</p>`,
  ajustes: () =>
    `<p class="note">Los bandos y quién silba se eligen al empezar. El que sale primero tiene 9 palabras y el otro 8.</p>`,
};
