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
import { canEdit, cfg } from "./portada";
import { abiertos } from "./eventos";

const CIFRA = ["", "una", "dos", "tres", "cuatro", "cinco"];
const personas = (n: number) => (n === 1 ? "una persona" : CIFRA[n] + " personas");
const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const quien = (id: Id) => (id === E.myPeer ? "Tú" : esc(pname(id)));
const lista = (ids: Id[]) => esc(nombres(ids));

/* ---- el camino: cinco encargos hasta Tunte ---- */
function camino() {
  const m = E.sala.rm;
  return `<ol class="camino" aria-label="Encargos">${ENCARGOS.map((t, i) => {
    const r = m.res[i],
      c = r ? (r.ok ? "bien" : "mal") : i === m.n && m.f !== "fin" && m.f !== "caza" ? "ahora" : "",
      nueva = m.f === "saca" && i === m.n ? " nueva" : "";
    return `<li class="${c}${nueva}"><span class="sen">${iconoEncargo(i)}${r ? `<i class="sello">${r.ok ? "Hecho" : "Fallo"}</i>` : ""}</span><b>${t}</b><small>${r ? (r.fallos ? r.fallos + (r.fallos === 1 ? " sabotaje" : " sabotajes") : "sin sabotajes") : `van ${m.gente[i]}${m.doble && i === 3 ? ", aguanta 1 sabotaje" : ""}`}</small></li>`;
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
  return `<div class="carta ${grande ? "grande" : ""}"><button type="button" class="cara" data-carta aria-label="Mantén pulsado para ver tu papel"><span class="dorso">${REVERSO}<em>Mantén pulsado</em></span><span class="frente ${malo ? "malo" : ""}">${personaje(p.rol)}<span class="tx"><small>${malo ? "Liante" : "Del pueblo"}</small><b>${NOMBRE_ROL[p.rol]}</b></span></span></button><div class="dice"><p>${TU_ROL[p.rol]}</p>${sabe}<p class="meta-r">${malo ? "Ganas si fallan tres encargos." : "Ganas si salen bien tres encargos."}</p></div><p class="tapado">${grande ? "Mantén pulsada la carta para ver tu papel. Que no la vea nadie más." : "Mantén pulsada la carta para volver a ver tu papel."}</p></div>`;
}

/* ---- la gente ---- */
function gente() {
  const m = E.sala.rm,
    elige = m.f === "prop" && m.lider === E.myPeer,
    caza = m.f === "caza" && m.cazador === E.myPeer,
    pend = pendientes(),
    ult = m.hist[m.hist.length - 1],
    lleno = m.eq.length >= m.gente[m.n];
  return `<div class="gente">${E.sala.ord
    .map((id) => {
      const va = m.eq.includes(id) && m.f !== "caza" && m.f !== "fin" && m.f !== "rol",
        descubierto = m.f === "fin" ? m.fin.roles[id] : null,
        liante = m.liantes?.includes(id),
        voto = m.f === "recuento" ? (ult.si.includes(id) ? "si" : "no") : "";
      const estado = E.sala.pl[id].off
        ? "Se ha ido"
        : descubierto
          ? NOMBRE_ROL[descubierto]
          : m.f === "caza" && liante
            ? "Liante"
            : voto
              ? voto === "si"
                ? "Que vayan"
                : "Que no"
              : m.f === "rol" || m.f === "voto" || m.f === "encargo"
                ? pend.includes(id)
                  ? m.f === "voto"
                    ? "Pensando…"
                    : "Falta"
                  : m.f === "encargo" && !va
                    ? ""
                    : "Listo"
                : va
                  ? "Va"
                  : "";
      const cls = [
        "per",
        va ? "va" : "",
        id === E.myPeer ? "yo" : "",
        voto ? "v-" + voto : "",
        (m.f === "caza" && liante) || (descubierto && esLiante(descubierto)) ? "malo" : "",
        descubierto && !esLiante(descubierto) ? "bueno" : "",
        E.sala.pl[id].off ? "ido" : "",
        m.fin?.dedo === id ? "dedo" : "",
      ].join(" ");
      const dentro = `${id === m.lider && m.f !== "caza" && m.f !== "fin" ? `<span class="vm" title="Tiene la vara">${VARA}</span>` : ""}<span class="fig">${descubierto ? personaje(descubierto) : personaDe(id)}</span><b>${quien(id)}</b><small>${estado}</small>`;
      if (elige)
        return `<button type="button" class="${cls}" data-req="${esc(id)}" aria-pressed="${va}" ${!va && lleno ? "disabled" : ""}>${dentro}</button>`;
      if (caza && !liante)
        return `<button type="button" class="${cls} tiro" data-rse="${esc(id)}">${dentro}</button>`;
      return `<div class="${cls}">${dentro}</div>`;
    })
    .join("")}</div>`;
}

/* ---- qué toca hacer ---- */
function accion(): [string, string] {
  const m = E.sala.rm,
    yo = E.myPeer,
    juego = !!jugador(yo),
    hecho = m.listos.includes(yo),
    enc = ENCARGOS[m.n],
    ult = m.hist[m.hist.length - 1],
    pend = pendientes(),
    espera = (t: string) =>
      `<p class="sent">${t}${pend.length ? ` Falta${pend.length > 1 ? "n" : ""}: ${lista(pend)}.` : ""}</p>`;
  switch (m.f) {
    case "rol":
      return [
        "Mira tu papel",
        juego
          ? `${miCarta(true)}${hecho ? espera("Hecho.") : `<button class="pri big" data-rm="rl">Ya lo he visto</button>`}`
          : espera("Cada uno está mirando su papel en su móvil."),
      ];
    case "prop": {
      const n = m.gente[m.n];
      if (m.lider !== yo)
        return [
          `Elige ${pname(m.lider)}`,
          `<p>${esc(pname(m.lider))} tiene la vara y elige a <b>${personas(n)}</b> para «${enc}». ${m.eq.length ? `De momento: <b>${lista(m.eq)}</b>.` : "Convéncele."}</p>`,
        ];
      return [
        `Elige a ${personas(n)}`,
        `<p>Tienes la vara: toca a quien quieras mandar a «${enc}». Puedes ir tú.</p>`,
      ];
    }
    case "voto":
      return [
        "¿Que vayan?",
        `<p>${mayus(quien(m.lider) === "Tú" ? "propones" : esc(pname(m.lider)) + " propone")} que ${m.eq.length === 1 ? "vaya" : "vayan"} <b>${lista(m.eq)}</b>.${m.rech === RECHAZOS - 1 ? ` <b class="ojo">Si se rechaza este grupo, ganan los liantes.</b>` : ""}</p>${
          !juego
            ? espera("Votando.")
            : hecho
              ? espera(`Has votado que ${E.priv?.voto ? "vayan" : "no vayan"}.`)
              : `<div class="dos"><button class="vsi" data-rm="rvo" data-v="si">Que vayan</button><button class="vno" data-rm="rvo" data-v="no">Que no vayan</button></div>`
        }`,
      ];
    case "recuento": {
      const no = E.sala.ord.length - ult.si.length;
      return [
        ult.ok ? "¡Allá van!" : "Se quedan",
        `<p class="cuenta"><b class="csi">${ult.si.length}</b> a favor <b class="cno">${no}</b> en contra</p><p>${ult.ok ? `${lista(ult.eq)} ${ult.eq.length > 1 ? "van" : "va"} a «${enc}».` : m.rech >= RECHAZOS ? "Cinco grupos rechazados seguidos: aquí no hay quien organice una romería." : `La vara pasa a la siguiente persona. ${m.rech === 1 ? "Va 1 rechazo" : "Van " + m.rech + " rechazos"} de ${RECHAZOS}.`}</p>`,
      ];
    }
    case "encargo":
      if (!m.eq.includes(yo))
        return [
          "Están en ello",
          `<p>${lista(m.eq)} ${m.eq.length > 1 ? "deciden" : "decide"} en secreto si ${m.eq.length > 1 ? "cumplen" : "cumple"} o ${m.eq.length > 1 ? "sabotean" : "sabotea"}.</p>${pend.length ? espera("") : ""}`,
        ];
      return [
        "¿Qué haces?",
        hecho
          ? espera("Ya has decidido.")
          : `<p>Nadie sabrá qué has elegido, solo cuántos sabotajes hay.</p><div class="dos"><button class="vsi" data-rm="rca" data-v="ok">Cumplir</button><button class="vno" data-rm="rca" data-v="mal">Sabotear</button></div><p class="avisoc" id="solo" role="status"></p>`,
      ];
    case "saca": {
      const r = m.res[m.res.length - 1],
        sacos = Array.from({ length: ult.eq.length }, (_, i) =>
          i < ult.eq.length - r.fallos ? "ok" : "mal",
        );
      return [
        r.ok ? "Encargo cumplido" : "¡Saboteado!",
        `<div class="sacos">${sacos.map((x, i) => `<span class="saco ${x}" style="--i:${i}">${x === "ok" ? "Cumplido" : "Sabotaje"}</span>`).join("")}</div><p>${r.ok ? (r.fallos ? "Ha habido un sabotaje, pero este encargo aguanta uno." : `«${enc}» ha salido redondo.`) : `Al menos ${r.fallos === 1 ? "uno" : CIFRA[r.fallos]} de este grupo ${r.fallos === 1 ? "es liante" : "son liantes"}: ${lista(ult.eq)}.`}</p>`,
      ];
    }
    case "caza":
      return [
        m.cazador === yo ? "Señala a la Abuela" : "La última jugada",
        m.cazador === yo
          ? "<p>El pueblo ha cumplido tres encargos, pero aún podéis ganar. Hablad entre los liantes y <b>toca a quien creas que es la Abuela</b>. Solo hay un intento.</p>"
          : `<p>El pueblo ha cumplido tres encargos. Los liantes se descubren y ${esc(pname(m.cazador))} tiene un intento para <b>señalar a la Abuela</b>. Si acierta, ganan ellos.</p>`,
      ];
    case "recu":
      return [
        "Un momento…",
        "<p>Quien llevaba la sala se ha ido. Estamos recomponiendo la partida con lo que sabe cada uno.</p>",
      ];
    case "fin": {
      const x = m.fin,
        ab = E.sala.ord.find((id) => x.roles[id] === "abuela");
      return [
        x.gana === "pueblo" ? "¡Hay romería!" : "Romería aguada",
        `<p>${
          x.gana === "pueblo"
            ? `Gana <b>el pueblo</b>: tres encargos cumplidos${x.dedo ? ` y el Chivato señaló a ${x.dedo === yo ? "ti" : lista([x.dedo])}, que no ${x.dedo === yo ? "eras" : "era"} la Abuela` : ""}. La Abuela ${ab === yo ? "eras" : "era"} <b>${lista([ab])}</b>.`
            : x.motivo === "abuela"
              ? `Ganan <b>los liantes</b>: el Chivato ha descubierto a la Abuela, <b>${lista([ab])}</b>.`
              : x.motivo === "rechazos"
                ? "Ganan <b>los liantes</b>: cinco grupos rechazados seguidos."
                : "Ganan <b>los liantes</b>: tres encargos saboteados."
        }</p>${canEdit() ? `<button class="pri big" data-cfg="again">Volver a la sala</button>` : `<p class="note">Quien lleva la sala puede empezar otra.</p>`}`,
      ];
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
    [titulo, cuerpo] = accion(),
    n = m.gente[m.n],
    f = n - m.eq.length,
    propone = m.f === "prop" && m.lider === E.myPeer,
    aus = ausentes(),
    sigue = m.f !== "fin" && m.f !== "rol";
  const rech = `<span class="rech" title="Grupos rechazados seguidos">Rechazos <span class="dots">${Array.from({ length: RECHAZOS }, (_, i) => `<i class="${i < m.rech ? "cur" : ""}"></i>`).join("")}</span></span>`;
  const falta =
    aus.length && m.f !== "recu"
      ? `<p class="warn">${lista(aus)} ${aus.length > 1 ? "se han ido" : "se ha ido"} y ${aus.length > 1 ? "les" : "le"} toca.${canEdit() ? ` <button data-cfg="sinoff">Seguir sin ${aus.length > 1 ? "ellos" : esc(pname(aus[0]))}</button>` : " Esperad a que vuelva o a que quien lleva la sala decida seguir."}</p>`
      : "";
  return `<section class="rom f-${m.f} ${m.fin ? "g-" + m.fin.gana : ""}">${camino()}<div class="game"><div class="qbox"><div class="meta"><span>${m.f === "fin" ? "Fin de la partida" : m.f === "caza" ? "Tres encargos cumplidos" : `Encargo ${m.n + 1} de 5`}</span>${m.f === "prop" || m.f === "voto" || m.f === "recuento" ? rech : ""}</div><p class="q">${esc(titulo)}</p>${falta}${cuerpo}</div>
  <div class="panel mesa">${gente()}${propone ? `<div class="pie"><button class="pri big" data-rm="rpr" ${f ? "disabled" : ""}>${f ? (f === 1 ? "Falta una persona" : "Faltan " + CIFRA[f] + " personas") : "Proponer este grupo"}</button></div>` : ""}${sigue ? miCarta(false) : ""}</div></div><div class="abajo"><div id="charla"></div>${historial()}${canEdit() && m.f !== "fin" ? `<button class="link acabar" data-cfg="fuera">Dejar la partida a medias</button>` : ""}</div></section>`;
}

/* ---- eventos ---- */
let seguro = 0;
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
      if (b.classList.contains("fijo")) return act({ t: "rse", to: b.dataset.rse });
      document.querySelectorAll(".per.fijo").forEach((x) => {
        x.classList.remove("fijo");
        x.querySelector("small").textContent = "";
      });
      b.classList.add("fijo");
      b.querySelector("small").textContent = "Toca otra vez";
    };
  });
  document.querySelectorAll<HTMLElement>("[data-cfg]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.cfg === "fuera" && Date.now() - seguro > 4000) {
        seguro = Date.now();
        b.textContent = "¿Seguro? Toca otra vez para volver a la sala";
        return;
      }
      cfg({ k: b.dataset.cfg });
    };
  });
  document.querySelectorAll<HTMLElement>("[data-carta]").forEach((b) => {
    const pon = (v: boolean) => {
      viendo = v;
      b.closest(".carta").classList.toggle("ver", v);
    };
    b.closest(".carta").classList.toggle("ver", viendo);
    b.onpointerdown = () => pon(true);
    b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        pon(true);
      }
    };
    b.onkeyup = b.onblur = () => pon(false);
  });
}
let viendo = false;
const tapa = () => {
  if (!viendo) return;
  viendo = false;
  document.querySelectorAll(".carta.ver").forEach((c) => c.classList.remove("ver"));
};
for (const e of ["pointerup", "pointercancel", "blur"]) addEventListener(e, tapa);

/* ---- ajustes en la sala ---- */
export function ajustesRomeria(segL: (k: string, v: string[][], l: string) => string, rutas: string): string {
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
  return `<p class="lbl">Papeles <span class="cnt">${E.sala.ord.length < MINIMO ? "siendo " + MINIMO : "siendo " + n}</span></p><ul class="papeles">${(Object.keys(cuenta) as Rol[]).map(ficha).join("")}</ul>
  <details data-d="com" ${abiertos.com === undefined ? "open" : ""}><summary><span>Cómo se juega</span></summary><div class="desc"><p>Hay que sacar adelante la romería del pueblo, pero <b>entre vosotros hay liantes</b> que quieren estropearla. Nadie sabe quiénes son.</p><ol class="pasos"><li><b>Se elige un grupo.</b> Cada vez le toca a uno decidir quién va al siguiente encargo.</li><li><b>Votáis todos</b> si os fiais de ese grupo. Si se rechaza, elige otra persona.</li><li><b>El grupo decide en secreto:</b> cumplir o sabotear. Con un solo sabotaje, el encargo falla.</li></ol><p><b>Gana el pueblo</b> con tres encargos cumplidos. <b>Ganan los liantes</b> con tres fallidos o con cinco grupos rechazados seguidos.</p><p><b>Última jugada:</b> si gana el pueblo, el Chivato aún puede darle la vuelta adivinando quién es la Abuela.</p><p>Entre paso y paso, hablad, acusad y mentid: el juego está en eso.</p></div></details>
  <details data-d="aj"><summary><span>${canEdit() ? "Ajustes" : "Ver los ajustes"}<small>papeles especiales y paisaje</small></span></summary>
  <p class="lbl">El Nieto y la Suegra <span class="cnt">recomendado</span></p>${segL("rnieto", SN, "El Nieto y la Suegra")}
  <p class="lbl">El Cuñado <span class="cnt">ayuda a los liantes</span></p>${segL("rcunado", SN, "El Cuñado")}
  <p class="lbl">El Despistado <span class="cnt">ayuda al pueblo</span></p>${segL("rdespi", SN, "El Despistado")}
  ${fuera.length ? `<p class="note">Siendo ${n} solo ${R.filter(esLiante).length === 2 ? "hay dos liantes" : `hay ${CIFRA[R.filter(esLiante).length]} liantes`}, así que ${fuera.join(" y ")} se ${fuera.length > 1 ? "quedan" : "queda"} fuera.</p>` : ""}
  <p class="lbl">Paisaje</p>${rutas}</details>`;
}
