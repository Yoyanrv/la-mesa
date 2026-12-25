import type { PrivadoRadio, Radio } from "../../tipos";
import BULOS from "../../datos/bulos.json";
import { E } from "../../estado";
import { cartel } from "../../juegos/radio";
import { esc } from "../../util";
import { pluck, sfx } from "../../sonido/audio";
import { confetti } from "../reacciones";
import {
  PANTALLAS,
  type Marco,
  espera,
  ganadores,
  gente,
  juego,
  lista,
  marcador,
  plural,
  textoGana,
  tiempo,
} from "../mesa";

const J = () => E.sala.jg as Radio;
const P = () => E.privJ as PrivadoRadio | null;
const hueco = (q: string, r?: string) =>
  `<p class="dato">${esc(q).replace("____", r ? `<mark>${esc(r)}</mark>` : '<span class="hueco">¿…?</span>')}</p>`;

function vista(): Marco {
  const j = J(),
    p = P(),
    cifras = j.pide === "un año" || j.pide === "un número",
    hecho = j.listos.includes(E.myPeer),
    meta = j.f === "fin" ? "Fin de la emisión" : `Noticia ${j.qn} de ${j.N}`;
  if (j.f === "escribe")
    return {
      meta,
      titulo: "Suelta un bulo",
      cuerpo: `${hueco(j.q)}${tiempo()}${
        !juego()
          ? espera("Cada uno está inventando su bulo.")
          : hecho
            ? espera(`Tu bulo: «${esc(p?.mia)}».`)
            : `<p class="pide">Escribe <b>${esc(j.pide)}</b>${cifras ? ", con cifras" : ""}. Que sea mentira, pero que cuele.</p><form class="ansrow" data-jf="bulo"><input data-keep="b${j.qn}" maxlength="50" autocomplete="off" aria-label="Tu bulo: ${esc(j.pide)}" ${j.pide === "un año" ? 'inputmode="numeric" pattern="[12][0-9]{3}" title="Un año de cuatro cifras" placeholder="Por ejemplo, 1950"' : cifras ? 'inputmode="numeric" pattern="[0-9.]{1,6}" title="Un número, con cifras" placeholder="Solo cifras"' : `placeholder="${esc(j.pide.replace(/^./, (c) => c.toUpperCase()))}"`}><button class="pri">Emitir</button></form><p class="avisoc" role="status">${p?.aviso ? "¡Esa es la verdad! No se lo digas a nadie e invéntate otra cosa." : ""}</p>`
      }`,
      panel: gente((id) => ({ nota: j.listos.includes(id) ? "Listo" : "Inventando…" })),
    };
  if (j.f === "vota")
    return {
      meta,
      titulo: "¿Cuál es la verdad?",
      cuerpo: `${hueco(j.q)}${tiempo()}<div class="ops">${j.ops
        .map((o, i) => {
          const mia = p?.no === i,
            mi = p?.voto === i;
          return juego() && !hecho && !mia
            ? `<button data-ja="voto" data-v="${i}">${esc(o)}</button>`
            : `<div class="${mi ? "mi" : ""} ${mia ? "mia" : ""}">${esc(o)}${mia ? "<small>tu bulo</small>" : mi ? "<small>tu voto</small>" : ""}</div>`;
        })
        .join("")}</div>${hecho || !juego() ? espera(hecho ? "Has votado." : "Votando.") : ""}`,
      panel: marcador(),
    };
  if (j.f === "res") {
    const L = j.res
        .filter((o) => !o.v)
        .sort((a, b) => b.caen.length - a.caen.length || b.de.length - a.de.length),
      v = j.res.find((o) => o.v);
    return {
      meta,
      titulo: "La verdad era…",
      cuerpo: `${hueco(j.q, v.t)}<p class="verdad">${v.caen.length ? `Aciertan: <b>${lista(v.caen)}</b> (+2)` : "No ha acertado nadie."}</p><ul class="bulos">${L.map(
        (o) =>
          `<li class="${o.caen.length ? "cuela" : ""}"><b>${esc(cartel(o.t))}</b><small>${o.de.length ? "Autor: " + lista(o.de) : "Bulo de la casa"}. ${o.caen.length ? `Pican: ${lista(o.caen)}.` : "No ha picado nadie."}</small></li>`,
      ).join("")}</ul>`,
      panel: marcador(),
      sigue: j.qn >= j.N ? "Ver el final" : "Siguiente noticia",
    };
  }
  return {
    meta,
    titulo: textoGana(ganadores()),
    cuerpo: `<p>${ganadores().length > 1 ? "Quienes mejor mienten y mejor detectan bulos" : "Quien mejor miente y mejor detecta bulos"} de la noche.</p>`,
    panel: marcador("Clasificación"),
  };
}

PANTALLAS.radio = {
  charla: false,
  vista,
  suena(f) {
    if (f === "escribe") [523, 659, 784].forEach((x, i) => pluck(x, i * 0.13, 0.12));
    if (f === "vota") sfx.evt();
    if (f === "res") sfx.reveal();
    if (f === "fin") {
      sfx.win();
      confetti();
    }
  },
  pasos: `<p>En Radio Macuto sale <b>un dato raro pero cierto, con un hueco</b>.</p><ol class="pasos"><li><b>Cada uno se inventa un bulo</b> para rellenarlo. Te decimos qué toca: un animal, un año, un país…</li><li><b>Salen todos mezclados con la verdad</b>, escritos igual, y con alguno más de la casa. Votáis cuál es la buena.</li><li><b>Se descubre</b> quién ha escrito cada cosa y quién ha picado.</li></ol><p><b>Puntos:</b> 2 por acertar la verdad y 1 por cada persona que pique en tu bulo.</p>`,
  ajustes: (segL) =>
    `<p class="lbl">Noticias por partida</p>${segL(
      "rn",
      [
        ["5", "5"],
        ["7", "7"],
        ["10", "10"],
      ],
      "Noticias por partida",
    )}<p class="note">Hay ${plural(BULOS.length, "noticia", "noticias")}.</p>`,
};
