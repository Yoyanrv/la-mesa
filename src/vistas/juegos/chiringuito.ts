import type { Chiringuito, Id, PrivadoChiringuito } from "../../tipos";
import PALABRAS from "../../datos/palabras.json";
import { E, colorOf, personaDe, pname } from "../../estado";
import { deTurno } from "../../juegos/chiringuito";
import { norm, esc } from "../../util";
import { sfx } from "../../sonido/audio";
import { COMANDA } from "../../dibujos/juegos";
import { IMPOSTOR, INOCENTE } from "../../dibujos/escenarios";
import { avisa } from "../aviso";
import {
  type Ficha,
  cartaTapada,
  escena,
  fila,
  hasta,
  ido,
  luego,
  nota,
  redoble,
  tarda,
  volteo,
} from "../escena";
import { canEdit } from "../portada";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, juego, lista, marcador, quien } from "../mesa";

const J = () => E.sala.jg as Chiringuito;
const P = () => E.privJ as PrivadoChiringuito | null;

const JARRA = `<svg class="jarra" viewBox="0 0 40 48" aria-hidden="true"><path d="M29 18h5q5 0 5 6v6q0 7-7 7h-3" fill="none" stroke="#d8c08a" stroke-width="4"/><path d="M5 12h25v29q0 5-5 5H10q-5 0-5-5Z" fill="#ffc629"/><path d="M11 18v22M17 18v22M23 18v22" stroke="#e39a1f" stroke-width="3"/><path d="M4 14q-3-8 5-8 3-7 10-4 9-3 9 5 5 2 2 8Z" fill="#fff" stroke="#d8c08a" stroke-width="1.500"/></svg>`;
function carta(grande: boolean) {
  const p = P();
  if (!p) return "";
  return cartaTapada({
    grande,
    dorso: COMANDA,
    dibujo: p.imp
      ? IMPOSTOR
      : `<div class="ticket ${p.pal.length > 8 ? "largo" : ""}">${JARRA}<strong>${esc(p.pal)}</strong></div>`,
    malo: p.imp,
    arriba: p.imp ? "No sabes la palabra" : `La palabra. Va de ${esc(p.cat)}`,
    nombre: p.imp ? "Eres el impostor" : esc(p.pal),
    texto: p.imp
      ? `<p><b>Disimula</b> y saca la palabra por las pistas de los demás.</p>${p.pista ? `<p class="sabe parecida"><small>Se parece a…</small><strong>${esc(p.pista)}</strong></p>` : ""}${p.cat ? `<p class="sabe">Una ayuda: va de <b>${esc(p.cat)}</b>.</p>` : ""}${p.comp.length ? `<p class="sabe">También es impostor: <b>${lista(p.comp)}</b>.</p>` : ""}`
      : "<p>Da pistas que demuestren que la sabes, pero <b>sin ponérselo fácil al impostor</b>.</p>",
  });
}
/* la clientela, cada uno con lo que ha dicho en un bocadillo */
function clientela(f: (id: Id) => Ficha = () => ({})) {
  const j = J(),
    turno = j.f === "pistas" ? deTurno(j) : "";
  return `<div class="clientes">${j.orden
    .map((id) => {
      const x = f(id),
        L = j.pistas.filter((q) => q[0] === id).map((q) => q[1]),
        habla = turno === id,
        ultima = j.pistas.at(-1)?.[0] === id;
      const dice = `${L.map((q, i) => `<i class="${ultima && i === L.length - 1 && j.f === "pistas" ? "nueva" : ""} ${q ? "" : "voz"}">${q ? esc(q) : "en voz alta"}</i>`).join("")}${habla ? '<i class="piensa"><u></u><u></u><u></u></i>' : ""}`;
      const dentro = `<span class="av">${personaDe(id)}${x.num != null ? `<i class="num">${x.num}</i>` : ""}${x.lista ? '<i class="ok">✓</i>' : ""}${x.extra || ""}</span><b>${quien(id)}</b>${x.nota || ido(id) ? `<small>${x.nota || "Se ha ido"}</small>` : ""}<span class="globos">${dice}</span>`,
        cls = `cliente ${x.cls || ""} ${habla ? "habla" : ""} ${id === E.myPeer ? "yo" : ""} ${ido(id) ? "ido" : ""}`,
        st = `style="--c:${colorOf(id)}"`;
      return x.toca
        ? `<button type="button" class="${cls} toca" ${st} ${x.toca}>${dentro}</button>`
        : `<div class="${cls}" ${st}>${dentro}</div>`;
    })
    .join("")}</div>`;
}
const cuantosVotos = (id: Id) => Object.values(J().votos || {}).filter((v) => v === id).length;
/* cuándo se destapa cada cosa al final */
const DESTAPA = 1.6;
function vista(): Marco {
  const j = J(),
    yo = E.myPeer,
    p = P(),
    hecho = j.listos.includes(yo),
    pinta = (x: Parameters<typeof escena>[0], sigue?: string): Marco => ({
      meta: "",
      titulo: "",
      entera: true,
      sigue,
      cuerpo: escena(x),
      panel: `${marcador()}${j.votos ? quienVota() : ""}`,
    });
  switch (j.f) {
    case "carta":
      return pinta({
        titulo: "Lee tu comanda",
        sub: `Ronda ${j.ron}${j.nimp > 1 ? ", hay dos impostores" : ""}`,
        centro: `<div class="centro alto">${juego() ? `${carta(true)}<p>Mantén pulsada la comanda para leerla. Que no la vea nadie.</p>` : "<p>Cada uno está leyendo su comanda en su móvil.</p>"}${fila((id) => ({ lista: j.listos.includes(id) }))}</div>`,
        pie: !juego()
          ? ""
          : hecho
            ? nota("Esperando a los demás…")
            : '<button class="pri big" data-ja="visto">Ya la he leído</button>',
      });
    case "pistas": {
      const t = deTurno(j),
        mio = t === yo,
        v = Math.floor(j.turno / j.orden.length) + 1;
      return pinta(
        {
          titulo: mio ? "Te toca dar una pista" : `Le toca a ${esc(pname(t))}`,
          sub: `Vuelta ${v} de ${j.vueltas}`,
          alto: mio
            ? `<div class="nota-papel"><p>Di <b>una palabra</b> que tenga que ver, sin decir cuál es.</p><form class="ansrow" data-jf="pista"><input data-keep="pista${j.ron}-${j.turno}" maxlength="30" autocomplete="off" aria-label="Tu pista" placeholder="Tu pista"><button class="pri">Decirla</button></form><p class="avisoc" id="avp" role="status"></p></div>`
            : "",
          centro: clientela(),
          carta: carta(false),
          pie: mio
            ? '<button class="seg2" data-ja="pista" data-v="">Ya la he dicho en voz alta</button>'
            : canEdit()
              ? ""
              : nota("Escucha bien: quien dude puede ser el impostor."),
        },
        mio ? "" : "Votar ya",
      );
    }
    case "voto":
      return pinta({
        titulo: "¿Quién es el impostor?",
        centro: clientela((id) => ({
          lista: j.listos.includes(id),
          cls: p?.voto === id ? "va" : "",
          toca: juego() && !hecho && id !== yo ? `data-ja="voto" data-to="${esc(id)}"` : "",
        })),
        carta: carta(false),
        pie: nota(
          !juego()
            ? "Están votando."
            : hecho
              ? p?.voto
                ? `Has votado a <b>${lista([p.voto])}</b>.`
                : "Hecho."
              : "Habladlo y toca a quien creas que disimula.",
        ),
      });
    case "adivina":
      return pinta({
        titulo: `${hasta("¿Era el impostor?", DESTAPA)}${tarda(j.caz === yo ? "¡Te han pillado!" : `¡Era ${esc(pname(j.caz))}!`, DESTAPA)}`,
        alto:
          j.caz === yo
            ? `<div class="nota-papel"><p>Aún puedes salvarte: <b>¿qué palabra era?</b></p><form class="ansrow" data-jf="adivina"><input data-keep="ad${j.ron}" maxlength="40" autocomplete="off" aria-label="La palabra" placeholder="La palabra era…"><button class="pri">Decirla</button></form></div>`
            : "",
        centro: `<div class="centro alto">${acusado(j.caz, true)}${j.caz === yo ? "" : tarda("<p>Si adivina la palabra, se salva. No digáis nada.</p>", DESTAPA + 0.6)}</div>`,
        pie: votos(),
      });
    default: {
      const gana = j.gana === "mesa",
        // si ya se destapó antes de adivinar, no se repite
        t = j.caz && !j.imp.includes(j.caz) ? DESTAPA : 0.2,
        texto = gana
          ? j.intento
            ? `Dijo «${esc(j.intento)}», y no era.`
            : "No supo decir la palabra."
          : j.intento
            ? "Lo pillasteis, pero ha sacado la palabra."
            : j.caz
              ? `Habéis acusado a ${lista([j.caz])}, que no tenía nada que ver.`
              : "Ha habido empate y no se acusa a nadie.";
      return pinta(
        {
          titulo: `${hasta(j.caz ? "¿Era el impostor?" : "Empate…", t)}${tarda(gana ? "¡Cazado!" : j.intento ? "¡La ha adivinado!" : "El impostor se escapa", t)}`,
          centro: `<div class="centro alto"><div class="destape">${j.caz && !j.imp.includes(j.caz) ? acusado(j.caz, false) : ""}${volteo(
            COMANDA,
            `<span class="ticket ${j.pal.length > 8 ? "largo" : ""}">${JARRA}<strong>${esc(j.pal)}</strong><small>${esc(j.cat)}</small></span>`,
            t + 0.9,
            "gorda",
          )}</div>${tarda(`<p>${j.imp.length > 1 ? "Los impostores eran" : j.imp[0] === yo ? "El impostor eras" : "El impostor era"} <b>${lista(j.imp)}</b>. ${texto}${j.pista ? ` Su pista era <b>${esc(j.pista)}</b>.` : ""}</p>`, t + 1.5)}${tarda(
            fila((id) => ({
              cls: j.imp.includes(id) ? "malo" : "",
              num: j.pts[id] || 0,
              mas: j.delta[id] ? "+" + j.delta[id] : "",
              nota: j.imp.includes(id) ? "Impostor" : "",
            })),
            t + 2,
            "ancho",
          )}</div>`,
        },
        "Otra ronda",
      );
    }
  }
}
/* la carta de quien ha salido votado se da la vuelta */
const acusado = (id: Id, malo: boolean) =>
  volteo(
    `<span class="quienes">${personaDe(id)}<b>${quien(id)}</b></span>`,
    `<span class="quienes ${malo ? "malo" : "bueno"}">${malo ? IMPOSTOR : INOCENTE}<b>${malo ? "¡Impostor!" : "Era de fiar"}</b></span>`,
    DESTAPA,
    "gorda",
  );
const votos = () => fila((id) => ({ num: cuantosVotos(id) || undefined, cls: J().caz === id ? "malo" : "" }));
const quienVota = () => {
  const j = J();
  return `<p class="lbl">Votos</p><p class="note">${E.sala.ord
    .filter((id) => j.votos?.[id])
    .map((id) => `${quien(id)} → ${quien(j.votos[id])}`)
    .join(", ")}</p>`;
};

PANTALLAS.chiringuito = {
  charla: true,
  vista,
  enlaza() {
    const f = document.querySelector<HTMLFormElement>('form[data-jf="pista"]'),
      envia = f?.onsubmit;
    if (!f) return;
    f.onsubmit = (e) => {
      const v = norm(f.querySelector("input").value),
        pal = P()?.pal;
      if (pal && v && (v.includes(norm(pal)) || (v.length > 3 && norm(pal).split(" ").includes(v)))) {
        e.preventDefault();
        document.querySelector("#avp").textContent = "Esa es la palabra: no la puedes decir.";
        return;
      }
      envia.call(f, e);
    };
  },
  suena(f) {
    const j = J();
    if (f === "carta") sfx.go();
    if (f === "pistas") {
      if (deTurno(j) === E.myPeer) avisa("¡Te toca!", "Di una pista", personaDe(E.myPeer));
      else sfx.pass();
    }
    if (f === "voto") avisa("¡A votar!", juego() ? "¿Quién disimula?" : "");
    if (f === "adivina") {
      redoble(4, 0.2, 0.32);
      luego(DESTAPA + 0.2, sfx.evt);
    }
    if (f === "res") {
      const p = P(),
        bien = !p || p.imp === (j.gana === "impostor"),
        t = j.caz && !j.imp.includes(j.caz) ? DESTAPA : 0.2;
      redoble(Math.round(t / 0.32), 0.2, 0.32);
      luego(t + 0.9, () => {
        if (bien) {
          sfx.win();
          confetti();
        } else sfx.out();
      });
    }
  },
  pasos: `<p>Se ha pedido algo en el chiringuito y <b>todos sabéis qué es menos uno</b>: el impostor.</p><ol class="pasos"><li><b>Cada uno lee su comanda.</b> Sale la palabra. Al impostor le sale <b>otra que se le parece</b>, para que pueda disimular.</li><li><b>Por turnos, una pista de una palabra.</b> Que se note que lo sabes, pero sin regalarlo.</li><li><b>Votáis.</b> Si pilláis al impostor, aún puede salvarse adivinando la palabra.</li></ol><p><b>Puntos:</b> 2 para el impostor si se escapa y 1 si adivina la palabra. Para los demás, 1 si cae y 1 a quien lo haya votado.</p>`,
  ajustes: (segL) => {
    return `<p class="lbl">Vueltas de pistas</p>${segL(
      "iv",
      [
        ["1", "1"],
        ["2", "2"],
        ["3", "3"],
      ],
      "Vueltas de pistas",
    )}<p class="lbl">Impostores <span class="cnt">dos, a partir de 6 personas</span></p>${segL(
      "imp",
      [
        ["1", "Uno"],
        ["2", "Dos"],
      ],
      "Impostores",
    )}<p class="lbl">Qué ve el impostor</p>${segL(
      "ipista",
      [
        ["parecida", "Una parecida"],
        ["si", "El tema"],
        ["no", "Nada"],
      ],
      "Qué ve el impostor",
    )}<p class="note">Hay ${Object.values(PALABRAS).flat().length} palabras de ${Object.keys(PALABRAS).length} temas.</p>`;
  },
};
