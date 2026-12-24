import type { Chiringuito, PrivadoChiringuito } from "../../tipos";
import PALABRAS from "../../datos/palabras.json";
import { E, pname } from "../../estado";
import { deTurno } from "../../juegos/chiringuito";
import { norm, esc } from "../../util";
import { sfx } from "../../sonido/audio";
import { COMANDA } from "../../dibujos/juegos";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, espera, gente, juego, lista, marcador, quien, tiempo } from "../mesa";

const J = () => E.sala.jg as Chiringuito;
const P = () => E.privJ as PrivadoChiringuito | null;

function carta(grande: boolean) {
  const p = P();
  if (!p) return "";
  const dice = p.imp
    ? `<p>No sabes qué se ha pedido. <b>Disimula</b> y saca la palabra por las pistas de los demás.</p>${p.cat ? `<p class="sabe">Una ayuda: va de <b>${esc(p.cat)}</b>.</p>` : ""}${p.comp.length ? `<p class="sabe">También es impostor: <b>${lista(p.comp)}</b>.</p>` : ""}`
    : `<p>Da pistas que demuestren que la sabes, pero <b>sin ponérselo fácil al impostor</b>.</p><p class="sabe">Va de <b>${esc(p.cat)}</b>.</p>`;
  return `<div class="carta ${grande ? "grande" : ""}"><button type="button" class="cara" data-carta aria-label="Mantén pulsado para ver tu comanda"><span class="dorso">${COMANDA}<em>Mantén pulsado</em></span><span class="frente ${p.imp ? "malo" : ""}"><span class="pal">${p.imp ? "?" : esc(p.pal)}</span><span class="tx"><small>${p.imp ? "Eres el" : "La palabra"}</small><b>${p.imp ? "Impostor" : esc(p.pal)}</b></span></span></button><div class="dice">${dice}</div><p class="tapado">${grande ? "Mantén pulsada la comanda para leerla. Que no la vea nadie." : "Mantén pulsada para volver a leerla."}</p></div>`;
}
const pistas = () => {
  const j = J();
  return `<p class="lbl">Pistas</p><div class="ristra">${j.orden
    .map((id, i) => {
      const L = j.pistas.filter((x) => x[0] === id).map((x) => x[1]),
        toca = j.f === "pistas" && deTurno(j) === id;
      return `<div class="${toca ? "toca" : ""}"><b>${i + 1}. ${quien(id)}</b><span>${L.map((x) => (x ? `<i>${esc(x)}</i>` : "<i class='voz'>dicha en voz alta</i>")).join("") || (toca ? "pensando…" : "")}</span></div>`;
    })
    .join("")}</div>`;
};
function vista(): Marco {
  const j = J(),
    yo = E.myPeer,
    p = P(),
    meta = `Ronda ${j.ron}${j.nimp > 1 ? ", hay dos impostores" : ""}`,
    hecho = j.listos.includes(yo);
  switch (j.f) {
    case "carta":
      return {
        meta,
        titulo: "Lee tu comanda",
        cuerpo: juego()
          ? `${carta(true)}${hecho ? espera("Hecho.") : `<button class="pri big" data-ja="visto">Ya la he leído</button>`}`
          : espera("Cada uno está leyendo su comanda en su móvil."),
        panel: gente((id) => ({ nota: j.listos.includes(id) ? "Listo" : "Leyendo" })),
      };
    case "pistas": {
      const t = deTurno(j),
        mio = t === yo,
        v = Math.floor(j.turno / j.orden.length) + 1;
      return {
        meta: `${meta}. Vuelta ${v} de ${j.vueltas}`,
        titulo: mio ? "Te toca dar una pista" : `Le toca a ${pname(t)}`,
        cuerpo: `${
          mio
            ? `<p>Di <b>una palabra</b> que tenga que ver, sin decir cuál es. Si estáis juntos, dila en voz alta.</p><form class="ansrow" data-jf="pista"><input data-keep="pista${j.ron}-${j.turno}" maxlength="30" autocomplete="off" aria-label="Tu pista" placeholder="Escribe tu pista"><button class="pri">Dar pista</button></form><p class="avisoc" id="avp" role="status"></p><button class="seg2" data-ja="pista" data-v="">Ya la he dicho en voz alta</button>`
            : `<p>Escucha bien: quien dude o se vaya por las ramas puede ser el impostor.</p>`
        }${carta(false)}`,
        panel: pistas(),
        sigue: mio ? "" : "Votar ya",
      };
    }
    case "voto":
      return {
        meta,
        titulo: "¿Quién es el impostor?",
        cuerpo: `${tiempo()}${!juego() ? espera("Votando.") : hecho ? espera(p?.voto ? `Has votado a ${lista([p.voto])}.` : "Hecho.") : "<p>Habladlo y toca a quien creas que disimula. Los votos se ven cuando estén todos.</p>"}${carta(false)}`,
        panel: `${gente((id) => ({
          nota: j.listos.includes(id) ? "Ha votado" : "Pensando…",
          cls: p?.voto === id ? "va" : "",
          toca: juego() && !hecho && id !== yo ? "voto" : "",
        }))}${pistas()}`,
      };
    case "adivina":
      return {
        meta,
        titulo: j.caz === yo ? "¡Te han pillado!" : `¡Era ${pname(j.caz)}!`,
        cuerpo: `${tiempo()}${
          j.caz === yo
            ? `<p>Aún puedes salvarte: <b>¿qué palabra era?</b></p><form class="ansrow" data-jf="adivina"><input data-keep="ad${j.ron}" maxlength="40" autocomplete="off" aria-label="La palabra" placeholder="La palabra era…"><button class="pri">Decirla</button></form>`
            : `<p>Le queda una bala: si adivina la palabra, se salva. No digáis nada.</p>`
        }`,
        panel: votos(),
      };
    default: {
      const gana = j.gana === "mesa";
      return {
        meta,
        titulo: gana ? "¡Cazado!" : j.intento ? "¡La ha adivinado!" : "El impostor se escapa",
        cuerpo: `<p class="solucion"><small>${esc(j.cat)}</small>${esc(j.pal)}</p><p>${j.imp.length > 1 ? "Los impostores eran" : j.imp[0] === yo ? "El impostor eras" : "El impostor era"} <b>${lista(j.imp)}</b>. ${
          gana
            ? j.intento
              ? `Dijo «${esc(j.intento)}», y no era.`
              : "No supo decir la palabra."
            : j.intento
              ? "Lo pillasteis, pero ha sacado la palabra."
              : j.caz
                ? `Habéis acusado a ${lista([j.caz])}, que no tenía nada que ver.`
                : "Ha habido empate y no se acusa a nadie."
        }</p>`,
        panel: `${votos()}${marcador()}`,
        sigue: "Otra ronda",
      };
    }
  }
}
const votos = () => {
  const j = J();
  return `${gente((id) => {
    const n = Object.values(j.votos || {}).filter((v) => v === id).length;
    return {
      nota: n ? `${n} ${n === 1 ? "voto" : "votos"}` : "",
      cls: `${j.caz === id ? "dedo" : ""} ${j.imp?.includes(id) ? "malo" : ""}`,
    };
  })}<p class="note votaron">${E.sala.ord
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
    if (f === "carta") sfx.go();
    if (f === "pistas") sfx.pass();
    if (f === "voto" || f === "adivina") sfx.evt();
    if (f === "res") {
      const p = P(),
        bien = !p || p.imp === (J().gana === "impostor");
      if (bien) {
        sfx.win();
        confetti();
      } else sfx.out();
    }
  },
  pasos: `<p>Se ha pedido algo en el chiringuito y <b>todos sabéis qué es menos uno</b>: el impostor.</p><ol class="pasos"><li><b>Cada uno lee su comanda.</b> Sale la palabra o que eres el impostor.</li><li><b>Por turnos, una pista de una palabra.</b> Que se note que lo sabes, pero sin regalarlo.</li><li><b>Votáis.</b> Si pilláis al impostor, aún puede salvarse adivinando la palabra.</li></ol><p><b>Puntos:</b> 2 para el impostor si se escapa y 1 si adivina la palabra. Para los demás, 1 si cae y 1 a quien lo haya votado.</p>`,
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
    )}<p class="lbl">El impostor sabe de qué va <span class="cnt">animales, comida…</span></p>${segL(
      "ipista",
      [
        ["si", "Sí"],
        ["no", "No"],
      ],
      "El impostor sabe la categoría",
    )}<p class="note">Hay ${Object.values(PALABRAS).flat().length} palabras de ${Object.keys(PALABRAS).length} temas.</p>`;
  },
};
