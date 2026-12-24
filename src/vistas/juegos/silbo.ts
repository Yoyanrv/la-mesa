import type { Id, PrivadoSilbo, Silbo } from "../../tipos";
import { E, pname } from "../../estado";
import { act } from "../../red/conexion";
import { limpio } from "../../juegos/base";
import { BARRANCO, NEUTRA, delBando, listos, pegaPista } from "../../juegos/silbo";
import { esc } from "../../util";
import { pluck, sfx } from "../../sonido/audio";
import { burn } from "../efectos";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, gente, juego, lista, tiempo } from "../mesa";

const J = () => E.sala.jg as Silbo;
export const BANDOS = ["Cumbre", "Costa"];
const NOM = ["cu", "co", "ne", "ba"];
const nombre = (t: number) => `<b class="b-${NOM[t]}">la ${BANDOS[t]}</b>`;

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
          p.length > 10 ? "larga" : "",
        ].join(" "),
        dentro = `<span>${esc(p)}</span>${sen.length ? `<small>${sen.includes(yo) ? "Toca otra vez" : lista(sen)}</small>` : ""}`;
      return toco && v == null
        ? `<button type="button" class="${cls}" data-ja="toca" data-v="${i}">${dentro}</button>`
        : `<div class="${cls}">${dentro}</div>`;
    })
    .join("")}</div>`;
}
const cuentas = () => {
  const j = J();
  return `<div class="bandos">${[0, 1]
    .map(
      (t) =>
        `<div class="ban b${t} ${j.turno === t && j.f !== "fin" ? "va" : ""}"><b>${BANDOS[t]}</b><em>${j.quedan[t]}</em><small>${lista(delBando(t).filter((id) => id !== j.sil[t]))}</small><small class="sb">${j.sil[t] === E.myPeer ? "silbas" : "silba"} ${lista([j.sil[t]])}</small></div>`,
    )
    .join("")}</div>`;
};
const historial = () =>
  J().hist.length
    ? `<p class="lbl">Silbidos</p><ul class="silbidos">${J()
        .hist.slice()
        .reverse()
        .map((h) => `<li class="b${h.t}"><b>${esc(h.p)}</b> ${h.n}<small>${h.ok} de ${h.n}</small></li>`)
        .join("")}</ul>`
    : "";

function vista(): Marco {
  const j = J(),
    yo = E.myPeer,
    t = j.tm[yo],
    mio = t === j.turno && juego();
  if (j.f === "equipos") {
    const caja = (b: number) =>
      `<div class="bando b${b}"><p class="lbl">${BANDOS[b]} <span class="cnt">${delBando(b).length}</span></p>${gente((id) => ({ nota: j.sil[b] === id ? "Silba" : "", cls: j.sil[b] === id ? "va" : "" }), delBando(b))}</div>`;
    return {
      meta: "Antes de empezar",
      titulo: "Dos lados del barranco",
      cuerpo: `<p>Hacen falta al menos dos personas en cada bando. <b>Quien silba</b> ve qué palabras son de los suyos y da las pistas.</p>${juego() ? `<div class="dos claro"><button data-ja="bando">Pasarme a la ${BANDOS[1 - t]}</button><button data-ja="silbo" ${j.sil[t] === yo ? "disabled" : ""}>${j.sil[t] === yo ? "Silbas tú" : "Quiero silbar yo"}</button></div>` : ""}${listos() ? "" : `<p class="note">Falta gente en ${delBando(0).length < 2 ? "la Cumbre" : "la Costa"}.</p>`}`,
      panel: caja(0) + caja(1),
      sigue: listos() ? "Empezar" : "",
    };
  }
  const silba = j.sil[j.turno],
    panel = cuentas() + historial();
  if (j.f === "pista")
    return {
      meta: `Turno de la ${BANDOS[j.turno]}`,
      titulo: silba === yo ? "Silba una pista" : `Silba ${pname(silba)}`,
      cuerpo: `${tiempo()}${
        silba === yo
          ? `<p>Una palabra que una varias de ${nombre(j.turno)} y cuántas son. Cuidado con el barranco.</p><form class="silba" data-silba><input data-keep="s${j.hist.length}" maxlength="22" autocomplete="off" aria-label="Tu palabra" placeholder="Una palabra"><div class="cuantas" role="radiogroup" aria-label="Cuántas palabras">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="cuantas" value="${n}" ${n === cuantas ? "checked" : ""}><span>${n}</span></label>`).join("")}</div><button class="pri">Silbar</button></form><p class="avisoc" id="avs" role="status"></p>`
          : `<p>${mio ? "Atentos: en cuanto silbe, os toca." : `Le toca a ${nombre(j.turno)}.`}</p>`
      }${tablero()}`,
      panel,
    };
  if (j.f === "toca")
    return {
      meta: `Turno de la ${BANDOS[j.turno]}`,
      titulo: `${j.pista.p}: ${j.pista.n}`,
      cuerpo: `${tiempo()}<p>${
        yo === silba
          ? "Ahora callas tú: que lo saquen ellos."
          : mio
            ? `Buscad las palabras. Toca una para señalarla y <b>otra vez para destaparla</b>. Os quedan <b>${j.tiros}</b> ${j.tiros === 1 ? "intento" : "intentos"}.`
            : `Busca ${nombre(j.turno)}. Le ${j.tiros === 1 ? "queda 1 intento" : `quedan ${j.tiros} intentos`}.`
      }</p>${tablero()}${mio && yo !== silba ? `<button class="seg2" data-ja="paso">Nos plantamos</button>` : ""}`,
      panel,
    };
  return {
    meta: "Fin de la partida",
    titulo: `Gana la ${BANDOS[j.gana]}`,
    cuerpo: `<p>${j.motivo === "barranco" ? `La ${BANDOS[1 - j.gana]} se ha caído por el barranco.` : "Han salido todas sus palabras."}</p>${tablero()}`,
    panel,
  };
}
let cuantas = 2;

PANTALLAS.silbo = {
  charla: true,
  vista,
  enlaza() {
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
    const j = J();
    if (f === "toca" && j.hist.at(-1)?.ok === 0 && j.tiros === j.pista.n + 1)
      [988, 1319, 1175].forEach((x, i) => pluck(x, i * 0.14, 0.1));
    else if (f === "fin") {
      if (j.motivo === "barranco") burn();
      if (!juego() || j.tm[E.myPeer] === j.gana) {
        sfx.win();
        confetti();
      } else sfx.out();
    } else if (j.ult != null && (j.ver[j.ult] === NEUTRA || j.ver[j.ult] === BARRANCO)) sfx.no();
    else sfx.pass();
  },
  pasos: `<p>Dos bandos, la <b>Cumbre</b> y la <b>Costa</b>, a cada lado del barranco. En el tablero hay 25 palabras y <b>solo quien silba sabe de quién es cada una</b>.</p><ol class="pasos"><li><b>Quien silba da una palabra y un número.</b> «Mar, 3» quiere decir que tres de las vuestras tienen que ver con el mar.</li><li><b>Su bando las busca.</b> Puede destapar una más de las que dice el número.</li><li><b>Si sale una que no es vuestra,</b> pasa el turno. Si es del otro bando, se la regaláis.</li></ol><p><b>Gana</b> el primero que encuentra todas las suyas. Pero una de las palabras es <b>el barranco</b>: quien la destapa pierde en el acto.</p>`,
  ajustes: () =>
    `<p class="note">Los bandos y quién silba se eligen al empezar. El que sale primero tiene 9 palabras y el otro 8.</p>`,
};
