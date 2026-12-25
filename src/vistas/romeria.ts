import type { Ajustes, Id, Mapa, Rol } from "../tipos";
import { E, jugador, personaDe, pname } from "../estado";
import { act } from "../red/conexion";
import {
  ENCARGOS,
  MINIMO,
  RECHAZOS,
  ausentes,
  esLiante,
  nombres,
  pendientes,
  reparto,
} from "../reglas/romeria";
import {
  NOMBRE_ROL,
  RESUMEN_ROL,
  REVERSO,
  TU_ROL,
  VARA,
  iconoEncargo,
  personaje,
} from "../dibujos/personajes";
import { esc } from "../util";
import { canEdit } from "./portada";
import { enlazaComunes } from "./comunes";
import { avisa } from "./aviso";
import { cartaTapada, corro, escena, hasta, luego, nota, redoble, tarda, volteo } from "./escena";
import { burn } from "./efectos";
import { render } from "./dibujar";
import { enlazaMenu } from "./mesa";
import { confetti, rxBar } from "./reacciones";
import { sfx } from "../sonido/audio";
import { abiertos } from "./eventos";
import { esMovil, hoja } from "./movil";

const CIFRA = ["", "una", "dos", "tres", "cuatro", "cinco"];
const personas = (n: number) => (n === 1 ? "una persona" : CIFRA[n] + " personas");
const quien = (id: Id) => (id === E.myPeer ? "Tú" : esc(pname(id)));
const lista = (ids: Id[]) => esc(nombres(ids));

/* cuándo se destapa cada cosa */
const PASO = 0.75,
  EMPIEZA = 0.9;
const veredicto = () => {
  const { hist } = E.sala.rm;
  return EMPIEZA + hist[hist.length - 1].eq.length * PASO + 0.3;
};
/* ---- el camino: cinco encargos hasta Tunte ---- */
function camino() {
  const m = E.sala.rm;
  return `<ol class="camino" aria-label="Encargos">${ENCARGOS.map((t, i) => {
    const r = m.res[i],
      nueva = m.f === "saca" && i === m.n,
      c = r ? (r.ok ? "bien" : "mal") : i === m.n && m.f !== "fin" && m.f !== "caza" ? "ahora" : "",
      abajo = r
        ? r.fallos
          ? r.fallos + (r.fallos === 1 ? " sabotaje" : " sabotajes")
          : "limpio"
        : `van ${m.gente[i]}${m.doble && i === 3 ? ", aguanta 1" : ""}`;
    return `<li class="${c} ${nueva ? "nueva" : ""}" ${nueva ? `style="--t:${veredicto()}s"` : ""}><span class="sen">${iconoEncargo(i)}${r ? `<i class="sello">${r.ok ? "✓" : "✗"}</i>` : ""}</span><b>${t}</b><small>${nueva ? tarda(abajo, veredicto()) : abajo}</small></li>`;
  }).join("")}</ol>`;
}

/* ---- la carta: solo se ve mientras se mantiene pulsada ---- */
function miCarta(grande: boolean) {
  const p = E.priv;
  if (!p) return "";
  const malo = esLiante(p.rol),
    v = p.ve.map((x) => x.id);
  const sabe = !v.length
    ? ""
    : p.rol === "nieto"
      ? `<p class="sabe">${v.length === 1 ? `La Abuela es <b>${lista(v)}</b>.` : `Una de estas es la Abuela y la otra la Suegra: <b>${lista(v)}</b>.`}</p>`
      : `<p class="sabe">${malo ? "Tus compinches: " : "Liantes: "}<b>${lista(v)}</b>.${p.rol === "abuela" && E.sala.rm.roles.includes("cunado") ? " Falta el Cuñado, que no sabes quién es." : malo && E.sala.rm.roles.includes("despistado") ? " Hay un Despistado que no sabes quién es." : ""}</p>`;
  return cartaTapada({
    grande,
    dorso: REVERSO,
    dibujo: personaje(p.rol),
    malo,
    arriba: malo ? "Liante" : "Del pueblo",
    nombre: NOMBRE_ROL[p.rol],
    texto: `<p>${TU_ROL[p.rol]}</p>${sabe}<p class="meta-r">${malo ? "Ganas si fallan tres encargos." : "Ganas si salen bien tres encargos."}</p>`,
  });
}

/* ---- la gente ---- */
function gente() {
  const m = E.sala.rm,
    elige = m.f === "prop" && m.lider === E.myPeer,
    caza = m.f === "caza" && m.cazador === E.myPeer,
    pend = pendientes(),
    ult = m.hist[m.hist.length - 1],
    lleno = m.eq.length >= m.gente[m.n],
    conVara = !["caza", "fin", "rol", "recu"].includes(m.f);
  return corro((id) => {
    const va = m.eq.includes(id) && !["caza", "fin", "rol"].includes(m.f),
      rol = m.f === "fin" ? m.fin.roles[id] : null,
      liante = m.f === "caza" ? m.liantes?.includes(id) : !!rol && esLiante(rol),
      i = E.sala.ord.indexOf(id),
      si = ult?.si.includes(id);
    const espera = m.f === "rol" || m.f === "voto" || (m.f === "encargo" && va);
    return {
      cls: `${va ? "va" : ""} ${liante ? "malo" : ""} ${m.fin?.dedo === id ? "dedo" : ""} ${fijo === id ? "sel" : ""}`,
      nota: rol
        ? NOMBRE_ROL[rol].replace(" del pueblo", "")
        : m.f === "caza" && liante
          ? "Liante"
          : fijo === id
            ? "Toca otra vez"
            : id === m.lider && conVara
              ? "Tiene la vara"
              : "",
      lista: espera && !pend.includes(id),
      cara: rol ? personaje(rol) : "",
      extra: `${id === m.lider && conVara ? `<span class="vm">${VARA}</span>` : ""}${m.f === "recuento" ? volteo(PAPELETA, `<i class="papeleta ${si ? "si" : "no"}">${si ? "Sí" : "No"}</i>`, 0.5 + i * 0.12, "chica") : ""}`,
      toca:
        elige && (va || !lleno)
          ? `data-req="${esc(id)}" aria-pressed="${va}"`
          : caza && !liante
            ? `data-rse="${esc(id)}"`
            : "",
    };
  });
}
const PAPELETA = '<i class="papeleta">?</i>';
/* a quién señala el Chivato, a falta de confirmarlo */
let fijo = "";

/* ---- qué toca hacer ---- */
interface Paso {
  titulo: string;
  centro: string;
  pie?: string;
}
function accion(): Paso {
  const m = E.sala.rm,
    yo = E.myPeer,
    juego = !!jugador(yo),
    hecho = m.listos.includes(yo),
    enc = ENCARGOS[m.n],
    n = m.gente[m.n],
    ult = m.hist[m.hist.length - 1],
    esperando = nota("Esperando a los demás…");
  const rech = m.rech ? `<span class="rech">Rechazos seguidos: <b>${m.rech} de ${RECHAZOS}</b></span>` : "";
  switch (m.f) {
    case "rol":
      return {
        titulo: "Mira tu papel",
        centro: juego ? miCarta(true) : "<p>Cada uno está mirando su papel en su móvil.</p>",
        pie: !juego ? "" : hecho ? esperando : '<button class="pri big" data-rm="rl">Ya lo he visto</button>',
      };
    case "prop": {
      const f = n - m.eq.length;
      if (m.lider !== yo)
        return {
          titulo: `Elige ${esc(pname(m.lider))}`,
          centro: `<div class="encargo-c">${iconoEncargo(m.n)}</div><p>Tiene que elegir a <b>${personas(n)}</b> para «${enc}». Convencedle.</p>${rech}`,
        };
      return {
        titulo: `Elige a ${personas(n)}`,
        centro: `<div class="encargo-c">${iconoEncargo(m.n)}</div><p>Tienes la vara: <b>toca a quien quieras mandar</b> a «${enc}». Puedes ir tú.</p>${rech}`,
        pie: `<button class="pri big" data-rm="rpr" ${f ? "disabled" : ""}>${f ? (f === 1 ? "Falta una persona" : "Faltan " + CIFRA[f] + " personas") : "Proponer este grupo"}</button>`,
      };
    }
    case "voto":
      return {
        titulo: "¿Que vayan?",
        centro: `<p>${m.lider === yo ? "Propones" : esc(pname(m.lider)) + " propone"} que a «${enc}» ${m.eq.length === 1 ? "vaya" : "vayan"} <b>${lista(m.eq)}</b>.</p>${m.rech === RECHAZOS - 1 ? '<p class="ojo">Si se rechaza este grupo, ganan los liantes.</p>' : rech}`,
        pie: !juego
          ? nota("Están votando.")
          : hecho
            ? nota(`Has votado que ${E.priv?.voto ? "<b>sí</b>" : "<b>no</b>"}. Esperando a los demás…`)
            : '<button class="vsi" data-rm="rvo" data-v="si">Que vayan</button><button class="vno" data-rm="rvo" data-v="no">Que no vayan</button>',
      };
    case "recuento": {
      const t = 0.9 + E.sala.ord.length * 0.12,
        no = E.sala.ord.length - ult.si.length;
      return {
        titulo: `${hasta("Se cuentan los votos", t)}${tarda(ult.ok ? "¡Allá van!" : "Se quedan", t)}`,
        centro: `${tarda(`<p class="cuenta"><b class="csi">${ult.si.length}</b> sí <b class="cno">${no}</b> no</p>`, t)}${tarda(
          `<p>${ult.ok ? `${lista(ult.eq)} ${ult.eq.length > 1 ? "van" : "va"} a «${enc}».` : m.rech >= RECHAZOS ? "Cinco grupos rechazados seguidos: aquí no hay quien organice una romería." : `La vara pasa a la siguiente persona. ${m.rech === 1 ? "Va 1 rechazo" : "Van " + m.rech + " rechazos"} de ${RECHAZOS}.`}</p>`,
          t + 0.4,
        )}`,
      };
    }
    case "encargo":
      if (!m.eq.includes(yo))
        return {
          titulo: "Están en ello",
          centro: `<div class="encargo-c anda">${iconoEncargo(m.n)}</div><p>${lista(m.eq)} ${m.eq.length > 1 ? "deciden" : "decide"} en secreto si ${m.eq.length > 1 ? "cumplen o sabotean" : "cumple o sabotea"}.</p>`,
        };
      return {
        titulo: "¿Qué haces?",
        centro: hecho
          ? `<div class="encargo-c anda">${iconoEncargo(m.n)}</div><p>Ya has decidido.</p>`
          : `<p>Nadie sabrá qué has elegido, solo cuántos sabotajes hay.</p><p class="avisoc" id="solo" role="status"></p>`,
        pie: hecho
          ? esperando
          : '<button class="vsi" data-rm="rca" data-v="ok">Cumplir</button><button class="vno" data-rm="rca" data-v="mal">Sabotear</button>',
      };
    case "saca": {
      const r = m.res[m.res.length - 1],
        t = veredicto(),
        // primero los cumplidos: la mala noticia, al final
        cartas = Array.from({ length: ult.eq.length }, (_, i) => i < ult.eq.length - r.fallos);
      return {
        titulo: `${hasta(`¿Cómo ha ido «${enc}»?`, t)}${tarda(r.ok ? "Encargo cumplido" : "¡Saboteado!", t)}`,
        centro: `<div class="cartas-r">${cartas.map((ok, i) => volteo(REVERSO, `<span class="obra-r ${ok ? "ok" : "mal"}">${ok ? "✓" : "✗"}<b>${ok ? "Cumplido" : "Sabotaje"}</b></span>`, EMPIEZA + i * PASO)).join("")}</div>${tarda(
          `<p>${r.ok ? (r.fallos ? "Ha habido un sabotaje, pero este encargo aguanta uno." : `«${enc}» ha salido redondo.`) : `Al menos ${r.fallos === 1 ? "uno" : CIFRA[r.fallos]} de este grupo ${r.fallos === 1 ? "es liante" : "son liantes"}: ${lista(ult.eq)}.`}</p>`,
          t + 0.3,
        )}`,
      };
    }
    case "caza":
      return {
        titulo: m.cazador === yo ? "Señala a la Abuela" : "La última jugada",
        centro:
          m.cazador === yo
            ? "<p>El pueblo ha cumplido tres encargos, pero aún podéis ganar. Hablad entre los liantes y <b>toca a quien creas que es la Abuela</b>. Solo hay un intento.</p>"
            : `<p>El pueblo ha cumplido tres encargos. ${esc(pname(m.cazador))} tiene un intento para <b>señalar a la Abuela</b>. Si acierta, ganan los liantes.</p>`,
      };
    case "recu":
      return {
        titulo: "Un momento…",
        centro:
          "<p>Quien llevaba la sala se ha ido. Estamos recomponiendo la partida con lo que sabe cada uno.</p>",
      };
    case "fin": {
      const x = m.fin,
        ab = E.sala.ord.find((id) => x.roles[id] === "abuela");
      return {
        titulo: x.gana === "pueblo" ? "¡Hay romería!" : "Romería aguada",
        centro: `<p>${
          x.gana === "pueblo"
            ? `Gana <b>el pueblo</b>${x.dedo ? `: el Chivato señaló a ${x.dedo === yo ? "ti" : lista([x.dedo])}, que no ${x.dedo === yo ? "eras" : "era"} la Abuela` : " con tres encargos cumplidos"}. La Abuela ${ab === yo ? "eras" : "era"} <b>${lista([ab])}</b>.`
            : x.motivo === "abuela"
              ? `Ganan <b>los liantes</b>: el Chivato ha descubierto a la Abuela, <b>${lista([ab])}</b>.`
              : x.motivo === "rechazos"
                ? "Ganan <b>los liantes</b>: cinco grupos rechazados seguidos."
                : "Ganan <b>los liantes</b>: tres encargos saboteados."
        }</p>`,
        pie: canEdit()
          ? `${rxBar()}<button class="pri big" data-cfg="again">Volver a la sala</button>`
          : `${rxBar()}${nota("Quien lleva la sala puede empezar otra.")}`,
      };
    }
  }
}

/* ---- lo que ya ha pasado ---- */
function historial() {
  const m = E.sala.rm;
  if (!m.hist.length) return "";
  return `<details class="hist" data-d="hist"><summary><span>Votaciones<small>quién propuso, quién fue y qué votó cada uno</small></span></summary><div class="hs"><table><thead><tr><th scope="col">Encargo</th>${E.sala.ord.map((id) => `<th scope="col">${quien(id)}</th>`).join("")}</tr></thead><tbody>${m.hist
    .map(
      (h) =>
        `<tr><th scope="row">${h.n + 1}. ${!h.ok ? "Rechazado" : h.fallos == null ? "En marcha" : h.fallos ? h.fallos + (h.fallos > 1 ? " sabotajes" : " sabotaje") : "Limpio"}</th>${E.sala.ord
          .map((id) => {
            const si = h.si.includes(id),
              va = h.eq.includes(id);
            return `<td class="${si ? "s" : "n"} ${va ? "f" : ""}">${si ? "Sí" : "No"}${h.lider === id ? '<i title="Tenía la vara">vara</i>' : ""}</td>`;
          })
          .join("")}</tr>`,
    )
    .join("")}</tbody></table></div><p class="note">En amarillo, quienes iban en el grupo.</p></details>`;
}
export function vistaRomeria() {
  const m = E.sala.rm,
    x = accion(),
    aus = ausentes();
  if (m.f !== "caza") fijo = "";
  const falta =
    aus.length && m.f !== "recu"
      ? `<div class="avisos"><p class="warn">${lista(aus)} ${aus.length > 1 ? "se han ido" : "se ha ido"} y ${aus.length > 1 ? "les" : "le"} toca.${canEdit() ? ` <button data-cfg="sinoff">Seguir sin ${aus.length > 1 ? "ellos" : esc(pname(aus[0]))}</button>` : " Esperad a que vuelva o a que quien lleva la sala decida seguir."}</p></div>`
      : "";
  document.body.classList.add("entera");
  return `<section class="jgo rom entera f-${m.f} ${m.fin ? "g-" + m.fin.gana : ""}">${escena({
    titulo: x.titulo,
    alto: camino(),
    centro: `${gente()}<div class="centro">${x.centro}</div>`,
    carta: ["rol", "fin", "recu"].includes(m.f) ? "" : miCarta(false),
    pie: x.pie,
  }).replace(
    "<!--falta-->",
    falta,
  )}<div class="cajon"><div id="charla"></div>${historial()}${canEdit() && m.f !== "fin" ? '<button class="link acabar" data-cfg="fuera">Dejar la partida a medias</button>' : ""}</div></section>`;
}
/* lo que suena y lo que avisa en cada paso */
export function sonidoRomeria() {
  const m = E.sala.rm,
    yo = E.myPeer,
    ult = m.hist[m.hist.length - 1];
  if (m.f === "rol") sfx.go();
  if (m.f === "prop") {
    if (m.lider === yo) avisa("¡Tienes la vara!", "Elige al grupo", personaDe(yo));
    else sfx.pass();
  }
  if (m.f === "voto") avisa("¡A votar!", jugador(yo) ? "¿Os fiais de ese grupo?" : "");
  if (m.f === "encargo") {
    if (m.eq.includes(yo)) avisa("¡Te toca!", "Cumplir o sabotear", personaDe(yo));
    else sfx.pass();
  }
  if (m.f === "recuento") {
    redoble(E.sala.ord.length, 0.5, 0.12);
    luego(0.9 + E.sala.ord.length * 0.12, ult.ok ? sfx.reveal : sfx.no);
  }
  if (m.f === "saca") {
    redoble(ult.eq.length, EMPIEZA + 0.2, PASO);
    luego(veredicto(), m.res[m.res.length - 1].ok ? sfx.luna : burn);
  }
  if (m.f === "caza") sfx.evt();
  if (m.f === "fin") {
    const mio = E.priv?.rol;
    if (!mio || esLiante(mio) === (m.fin.gana === "liantes")) {
      sfx.win();
      confetti();
    } else sfx.out();
  }
}

/* ---- eventos ---- */
export function enlazaRomeria() {
  document.querySelectorAll<HTMLElement>("[data-rm]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.rm === "rca" && b.dataset.v === "mal" && !esLiante(E.priv?.rol)) {
        document.querySelector("#solo").textContent = "Eres del pueblo: tú solo puedes cumplir.";
        return;
      }
      act({ t: b.dataset.rm, v: b.dataset.v });
    };
  });
  document
    .querySelectorAll<HTMLElement>("[data-req]")
    .forEach((b) => (b.onclick = () => act({ t: "req", to: b.dataset.req })));
  document.querySelectorAll<HTMLElement>("[data-rse]").forEach((b) => {
    b.onclick = () => {
      // un solo intento: hay que tocar dos veces a la misma persona
      if (fijo === b.dataset.rse) return act({ t: "rse", to: fijo });
      fijo = b.dataset.rse;
      render();
    };
  });
  enlazaMenu();
  enlazaComunes();
}

/* ---- ajustes en la sala ---- */
export function ajustesRomeria(segL: (k: string, v: string[][], l: string) => string): string {
  const s: Ajustes = E.sala.set,
    n = Math.max(MINIMO, Math.min(10, E.sala.ord.length)),
    R = reparto(n, s),
    cuenta: Mapa<number> = {};
  R.forEach((r) => (cuenta[r] = (cuenta[r] || 0) + 1));
  const fuera = (
    [
      ["rnieto", "suegra"],
      ["rcunado", "cunado"],
      ["rdespi", "despistado"],
    ] as const
  )
    .filter(([k, r]) => s[k] === "si" && !R.includes(r))
    .map(([, r]) => NOMBRE_ROL[r]);
  const SN = [
    ["no", "No"],
    ["si", "Sí"],
  ];
  const ficha = (r: Rol) =>
    `<li class="${esLiante(r) ? "malo" : ""}">${personaje(r)}<span><b>${cuenta[r] > 1 ? cuenta[r] + " " + (r === "vecino" ? "vecinos" : "liantes") : NOMBRE_ROL[r]}</b><small>${RESUMEN_ROL[r]}</small></span></li>`;
  return `${hoja("pj", "Papeles", "quién es quién", `<p class="lbl">Papeles <span class="cnt">${E.sala.ord.length < MINIMO ? "siendo " + MINIMO : "siendo " + n}</span></p><ul class="papeles">${(Object.keys(cuenta) as Rol[]).map(ficha).join("")}</ul>`)}
  <details data-d="com" ${abiertos.com === undefined && !esMovil() ? "open" : ""}><summary><span>Cómo se juega</span></summary><div class="desc"><p>Hay que sacar adelante la romería del pueblo, pero <b>entre vosotros hay liantes</b> que quieren estropearla. Nadie sabe quiénes son.</p><ol class="pasos"><li><b>Se elige un grupo.</b> Cada vez le toca a uno decidir quién va al siguiente encargo.</li><li><b>Votáis todos</b> si os fiais de ese grupo. Si se rechaza, elige otra persona.</li><li><b>El grupo decide en secreto:</b> cumplir o sabotear. Con un solo sabotaje, el encargo falla.</li></ol><p><b>Gana el pueblo</b> con tres encargos cumplidos. <b>Ganan los liantes</b> con tres fallidos o con cinco grupos rechazados seguidos.</p><p><b>Última jugada:</b> si gana el pueblo, el Chivato aún puede darle la vuelta adivinando quién es la Abuela.</p><p>Entre paso y paso, hablad, acusad y mentid: el juego está en eso.</p></div></details>
  <details data-d="aj"><summary><span>${canEdit() ? "Ajustes" : "Ver los ajustes"}<small>papeles especiales</small></span></summary>
  <p class="lbl">El Nieto y la Suegra <span class="cnt">recomendado</span></p>${segL("rnieto", SN, "El Nieto y la Suegra")}
  <p class="lbl">El Cuñado <span class="cnt">ayuda a los liantes</span></p>${segL("rcunado", SN, "El Cuñado")}
  <p class="lbl">El Despistado <span class="cnt">ayuda al pueblo</span></p>${segL("rdespi", SN, "El Despistado")}
  ${fuera.length ? `<p class="note">Siendo ${n} solo ${R.filter(esLiante).length === 2 ? "hay dos liantes" : `hay ${CIFRA[R.filter(esLiante).length]} liantes`}, así que ${fuera.join(" y ")} se ${fuera.length > 1 ? "quedan" : "queda"} fuera.</p>` : ""}</details>`;
}
