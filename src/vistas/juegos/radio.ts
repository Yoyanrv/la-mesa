import type { Id, PrivadoRadio, Radio } from "../../tipos";
import BULOS from "../../datos/bulos.json";
import { E, colorOf, personaDe } from "../../estado";
import { ordenPuntos } from "../../juegos/base";
import { cartel } from "../../juegos/radio";
import { esc } from "../../util";
import { pluck, sfx } from "../../sonido/audio";
import { confetti } from "../reacciones";
import { avisa } from "../aviso";
import { type Ficha, escena, fila, hasta, luego, podio, tarda } from "../escena";
import { PANTALLAS, type Marco, ganadores, juego, lista, marcador, plural, quien, textoGana } from "../mesa";

const J = () => E.sala.jg as Radio;
const P = () => E.privJ as PrivadoRadio | null;
/* el dato sale en el dial de la radio; el hueco se rellena al descubrirse */
const dial = (q: string, r = "") => {
  const [a, b = ""] = esc(q).split("____");
  return `<div class="aparato"><i class="altavoz"></i><p class="dato ${q.length > 110 ? "largo" : ""}">${a}${r || '<span class="hueco">¿…?</span>'}${b}</p><i class="altavoz"></i></div>`;
};
const puntos = (f: (id: Id) => Ficha = () => ({})) =>
  fila((id) => ({ num: J().pts[id] || 0, ...f(id) }), ordenPuntos(J().pts));
/* al destapar: primero los bulos, uno a uno, y al final la verdad */
const EMPIEZA = 0.9,
  PASO = 0.75;
const mentiras = () =>
  J()
    .res.map((o, i) => ({ ...o, i }))
    .filter((o) => !o.v)
    // los que más han colado, para el final
    .sort((a, b) => a.caen.length - b.caen.length || a.de.length - b.de.length);
const caritas = (ids: Id[]) =>
  `<span class="caritas">${ids.map((id) => `<span style="--c:${colorOf(id)}" title="${quien(id)}">${personaDe(id)}</span>`).join("")}</span>`;

function vista(): Marco {
  const j = J(),
    p = P(),
    cifras = j.pide === "un año" || j.pide === "un número",
    hecho = j.listos.includes(E.myPeer),
    pinta = (x: Parameters<typeof escena>[0], sigue?: string): Marco => ({
      meta: "",
      titulo: "",
      entera: true,
      sigue,
      cuerpo: escena({ sub: `Noticia ${j.qn} de ${j.N}`, ...x }),
      panel: marcador(),
    });
  if (j.f === "escribe")
    return pinta({
      titulo: "Suelta un bulo",
      centro: `<div class="emision">${dial(j.q)}${
        !juego()
          ? '<p class="cinta">Cada uno está inventando su bulo.</p>'
          : hecho
            ? `<div class="casete mia"><b>${esc(p?.mia)}</b><small>Tu bulo, listo para salir en antena</small></div>`
            : `<div class="nota-papel"><p>Escribe <b>${esc(j.pide)}</b>${cifras ? ", con cifras" : ""}. Que sea mentira, pero que cuele.</p><form class="ansrow" data-jf="bulo"><input data-keep="b${j.qn}" maxlength="50" autocomplete="off" aria-label="Tu bulo: ${esc(j.pide)}" ${j.pide === "un año" ? 'inputmode="numeric" pattern="[12][0-9]{3}" title="Un año de cuatro cifras" placeholder="Por ejemplo, 1950"' : cifras ? 'inputmode="numeric" pattern="[0-9.]{1,6}" title="Un número, con cifras" placeholder="Solo cifras"' : `placeholder="${esc(j.pide.replace(/^./, (c) => c.toUpperCase()))}"`}><button class="pri">Emitir</button></form><p class="avisoc" role="status">${p?.aviso ? "¡Esa es la verdad! No se lo digas a nadie e invéntate otra cosa." : ""}</p></div>`
      }</div>`,
      pie: puntos((id) => ({ lista: j.listos.includes(id) })),
    });
  if (j.f === "vota")
    return pinta({
      titulo: "¿Cuál es la verdad?",
      centro: `<div class="emision">${dial(j.q)}<div class="casetes ${j.ops.length > 8 ? "muchas" : ""}">${j.ops
        .map((o, i) => {
          const mia = p?.no === i,
            mi = p?.voto === i,
            st = `style="--t:${(0.15 + i * 0.09).toFixed(2)}s"`;
          return juego() && !hecho && !mia
            ? `<button type="button" class="casete" ${st} data-ja="voto" data-v="${i}"><b>${esc(o)}</b></button>`
            : `<div class="casete ${mi ? "mi" : ""} ${mia ? "mia" : ""}" ${st}><b>${esc(o)}</b>${mia ? "<small>Tu bulo</small>" : mi ? "<small>Tu voto</small>" : ""}</div>`;
        })
        .join("")}</div></div>`,
      pie: puntos((id) => ({ lista: j.listos.includes(id) })),
    });
  if (j.f === "res") {
    const M = mentiras(),
      fin = EMPIEZA + M.length * PASO + 0.5,
      v = j.res.find((o) => o.v),
      cuando = (i: number) => EMPIEZA + M.findIndex((o) => o.i === i) * PASO;
    return pinta(
      {
        titulo: `${hasta("La verdad era…", fin)}${tarda(v.caen.includes(E.myPeer) ? "¡La has pillado!" : v.caen.length ? "Esa era la verdad" : "No ha acertado nadie", fin)}`,
        centro: `<div class="emision">${dial(j.q, `<span class="cambia">${hasta('<span class="hueco">¿…?</span>', fin)}${tarda(`<mark>${esc(v.t)}</mark>`, fin)}</span>`)}<div class="casetes ya ${j.res.length > 8 ? "muchas" : ""}">${j.res
          .map((o, i) =>
            o.v
              ? `<div class="casete cierta" style="--t:${fin}s"><b>${esc(cartel(o.t))}</b><small>${tarda("¡Verdad!" + (o.caen.length ? " +2" : ""), fin)}</small>${tarda(caritas(o.caen), fin, "esquina")}</div>`
              : `<div class="casete falsa ${o.caen.length ? "cuela" : ""}" style="--t:${cuando(i)}s"><b>${esc(cartel(o.t))}</b><small>${tarda(!o.de.length ? "Bulo de la casa" : o.de.length === 1 && o.de[0] === E.myPeer ? "Tu bulo" : `Bulo de ${lista(o.de)}`, cuando(i))}</small>${tarda(caritas(o.caen), cuando(i) + 0.2, "esquina")}</div>`,
          )
          .join("")}</div></div>`,
        pie: tarda(
          puntos((id) => ({ mas: j.delta[id] ? "+" + j.delta[id] : "" })),
          fin + 0.5,
          "ancho",
        ),
      },
      j.qn >= j.N ? "Ver el final" : "Siguiente noticia",
    );
  }
  return pinta({
    sub: "Fin de la emisión",
    titulo: esc(textoGana(ganadores())),
    centro: podio(ordenPuntos(j.pts), j.pts),
  });
}

PANTALLAS.radio = {
  charla: false,
  vista,
  suena(f) {
    if (f === "escribe") [523, 659, 784].forEach((x, i) => pluck(x, i * 0.13, 0.12));
    if (f === "vota") avisa("¡A votar!", juego() ? "¿Cuál es la verdad?" : "");
    if (f === "res") {
      const M = mentiras(),
        yo = E.myPeer,
        acierta = J().res.some((o) => o.v && o.caen.includes(yo));
      M.forEach((o, i) =>
        luego(EMPIEZA + i * PASO, () => {
          if (o.caen.includes(yo)) sfx.no();
          else pluck([392, 440, 494, 523, 587, 659, 698, 784][Math.min(7, i)], 0, 0.13);
        }),
      );
      luego(EMPIEZA + M.length * PASO + 0.5, () => {
        if (acierta) {
          sfx.win();
          confetti();
        } else sfx.reveal();
      });
    }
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
