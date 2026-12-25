import type { Mapa } from "../tipos";
import { CATEGORIAS } from "../datos/banco";
import { POT, interiorGuagua } from "../dibujos/guaguas";
import { esc } from "../util";
import { DEST, T1, T5 } from "../rutas/rutas";
import { ROUTES } from "../rutas/niveles";
import { E, anfi, guaguaDe, hostNow, jugador, personaDe, pname } from "../estado";
import { fichaDe } from "../coleccion";
import { PANTALLAS, vistaMesa } from "./mesa";
import { abiertos } from "./eventos";
import { ajustesRomeria, vistaRomeria } from "./romeria";
import { EQUIPOS, sitios, teamSums, teamsOn } from "../reglas/partida";
import { qrSvg, roomUrl } from "./dibujar";
import { canEdit, eligeJuego, vipId } from "./portada";
import { vistaPregunta, vistaResultado, vistaRevelado, vistaSorpresa } from "./carrera";
import { vistaContrarreloj, vistaFinContrarreloj } from "./contrarreloj";
import { vistaVestidor } from "./vestidor";
import { vistaPapa } from "./papa";
import { vistaFinal } from "./resultados";
import { ICONOS } from "../dibujos/juegos";
import { esMovil, hoja, pestanas } from "./movil";

export function teamBar() {
  const t = teamSums(),
    mx = Math.max(1, t[0] + t[1]);
  return `<div class="tbar"><span>${EQUIPOS[0].e} ${EQUIPOS[0].n} <b>${t[0]} m</b></span><div class="tmeter"><i style="width:${((100 * t[0]) / mx).toFixed(1)}%;background:${EQUIPOS[0].c}"></i><i style="width:${((100 * t[1]) / mx).toFixed(1)}%;background:${EQUIPOS[1].c}"></i></div><span><b>${t[1]} m</b> ${EQUIPOS[1].n} ${EQUIPOS[1].e}</span></div>`;
}
export function vistaSala() {
  const me = jugador(E.myPeer),
    spect = !me && !!E.myPeer;
  const head = `<div class="rhead"><div class="plate"><p class="code-big">${esc(E.codigo)}</p><p class="kick">${E.sala.juego !== "guaguas" ? `${fichaDe(E.sala.juego).n}<br>${fichaDe(E.sala.juego).d}` : `${esc(E.ruta.stops[0])} a ${esc(DEST())}<br>${E.ruta.isla}`}</p></div><div class="row">${E.sala.ph === "lobby" && jugador(E.myPeer) ? `<button id="dressb">${E.dress ? "Cerrar vestidor" : "Vestidor"}</button>` : ""}<button id="inv">Invitar</button><button id="out">Salir</button></div></div>
  ${E.mig ? `<p class="warn mig">${textoMig()}</p>` : ""}${E.sala.hm && hostNow() < E.sala.hm.t ? `<p class="note hm">Ahora lleva la sala <b>${esc(E.sala.hm.n)}</b>.</p>` : ""}${teamsOn() && E.sala.ph !== "lobby" ? teamBar() : ""}${E.hostGone ? `<p class="err">${E.otraPestana ? "Has seguido la partida en otra pestaña." : "No se ha podido volver a la sala."} <button id="rc">${E.otraPestana ? "Seguir en esta" : "Volver a conectar"}</button></p>` : ""}${spect && !(E.isHost && E.sala.tv) ? `<p class="note spec">${E.sala.ph === "lobby" ? "La sala está llena" : "La partida ya ha empezado"}: la ves como espectador.</p>` : ""}${E.isHost && E.sala.tv && E.sala.ph !== "lobby" ? `<div class="tvcorner"><div class="qr">${qrSvg(roomUrl())}</div><b>${esc(E.codigo)}</b></div>` : ""}`;
  return (
    head +
    (E.dress && E.sala.ph === "lobby" ? vistaVestidor() : "") +
    {
      lobby: vistaLobby,
      evt: vistaSorpresa,
      q: vistaPregunta,
      rev: vistaRevelado,
      res: vistaResultado,
      pt: vistaPapa,
      boom: vistaPapa,
      cr: vistaContrarreloj,
      crr: vistaFinContrarreloj,
      over: vistaFinal,
      rm: vistaRomeria,
      jm: vistaMesa,
    }[E.sala.ph]()
  );
}
export const MI = {
  carrera: `<svg class="mi" viewBox="-8 -12 76 54" aria-hidden="true">${interiorGuagua("#4aa9ea", { acc: "bandera" })}</svg>`,
  crono: `<svg class="mi" viewBox="0 0 56 48" aria-hidden="true"><path d="M23 1h10v6H23zM44 9l5 5-4 4-5-5z" fill="#17253f"/><circle cx="28" cy="27" r="19" fill="#17253f"/><circle cx="28" cy="27" r="14.500" fill="#fff"/><path d="M28 27V12.500A14.500 14.500 0 0 1 40.500 34.300Z" fill="#ffc629"/><path d="M28 27l8.500 5" stroke="#d63d2f" stroke-width="3.200" stroke-linecap="round"/><circle cx="28" cy="27" r="2.800" fill="#17253f"/></svg>`,
  patata: `<svg class="mi" viewBox="0 -8 64 56" aria-hidden="true"><path d="M22 7C18 1 26 -1 22 -7M32 6C28 0 36 -2 32 -8M42 7C38 1 46 -1 42 -7" stroke="#e8702a" stroke-width="3" fill="none" stroke-linecap="round"/>${POT}</svg>`,
};
/* lo que se cuenta mientras se busca a quien lleva la sala */
function textoMig() {
  const { tarda, cands, me } = E.mig;
  if (!tarda) return "Volviendo a la sala…";
  const quien = me === 0 ? "la llevarás tú" : cands[0] ? `la llevará ${esc(pname(cands[0]))}` : "";
  return `Quien lleva la sala ha salido un momento. Esperando a que vuelva…${quien ? ` Si tarda, ${quien}.` : ""}`;
}
export function vistaLobby() {
  const ids = E.sala.ord,
    slots = [],
    mx = sitios();
  for (let i = 0; i < mx; i++) {
    const id = ids[i];
    slots.push(
      id
        ? `<div class="slot ${E.sala.pl[id].off ? "fuera" : ""} ${id === vipId() ? "vip" : ""}" ${teamsOn() ? `style="--tm:${EQUIPOS[E.sala.pl[id].tm || 0].c}"` : ""}>${E.sala.juego === "guaguas" ? guaguaDe(id) : personaDe(id)}<b>${id === E.myPeer ? "Tú" : esc(E.sala.pl[id].n)}</b><small>${E.sala.pl[id].off ? "Ahora vuelve" : id === vipId() ? (E.sala.tv ? "Lleva la sala" : "Anfitrión") : ""}</small></div>`
        : "",
    );
  }
  const s = E.sala.set,
    dis = canEdit() ? "" : "disabled";
  const aj = s as unknown as Mapa<string | number>;
  const seg = (k: string, vals: (string | number)[], lab: string) =>
    `<div class="seg" role="group" aria-label="${lab}">${vals.map((v) => `<button ${dis} data-set="${k}" data-v="${v}" class="${aj[k] == v ? "sel" : ""}">${v}${k === "time" || k === "fuse" || k === "tcr" ? " s" : ""}</button>`).join("")}</div>`;
  const segL = (k: string, vals: string[][], lab: string) =>
    `<div class="seg" role="group" aria-label="${lab}">${vals.map(([v, t]) => `<button ${dis} data-set="${k}" data-v="${v}" class="${String(aj[k] ?? vals[0][0]) === v ? "sel" : ""}">${t}</button>`).join("")}</div>`;
  const desc =
    E.sala.mode === "crono"
      ? `Todos salís de ${T1()} a la vez. <b>Escribe todas las respuestas válidas que puedas</b> en ${s.tcr} s: cada una te sube lo que vale según su rareza. Al acabar el tiempo, <b>el que esté más abajo queda fuera</b> y se pasa a otra pregunta. Si hay empate abajo, no cae nadie.`
      : E.sala.mode === "carrera"
        ? `Cada guagua lleva <b>${s.mot} ${s.mot == 1 ? "rueda" : "ruedas"}</b>. Cada pregunta dura ${s.ron} ${s.ron == 1 ? "ronda" : "rondas"} y los metros se suman. Al acabarla, <b>los que menos han sumado pinchan una rueda</b> (dos si quedáis más de tres); sin ruedas, fuera. Si tu respuesta no vale, el juego la rechaza y puedes probar otra mientras quede tiempo. Cada respuesta sube según lo rara que es: de 10 m (${T1()}) si la diría todo el mundo a 100 m (${T5()}) si es rarísima. Una respuesta ${T5()} que solo digas tú te da una rueda.${(s.dup || "rep") === "rep" ? " Si dos decís lo mismo, os repartís los metros." : s.dup === "cero" ? " Si dos decís lo mismo, no suma ninguno." : ""}`
        : `La papa caliente, por turnos. Quien tiene la papa dice una respuesta que no haya salido y se la pasa al siguiente. <b>Si se le quema en las manos, pincha una rueda</b>. Mientras la tiene otro <b>puedes ir escribiendo la tuya</b> y soltarla en cuanto te llegue. La papa dura ${s.fuse} s y se ve la cuenta atrás, pero <b>con tres guaguas o menos es sorpresa</b>: desde los ${s.fuse * 0.4} s se puede quemar en cualquier momento. Cada ${s.exm} m ganas una rueda, y otra con cada respuesta ${T5()}, hasta ${Math.max(s.maxm || 3, s.mot)}. La pregunta cambia con dos papas quemadas, cuando la papa vuelve a quien pinchó o tras 16 respuestas seguidas.`;
  const qr = `<div class="qrbox ${E.sala.tv ? "big" : ""}"><div class="qr">${qrSvg(roomUrl())}</div><div><p class="lbl">${E.sala.tv ? "Entra desde el móvil" : "Escanea para entrar"}</p>${E.sala.tv ? `<p class="code-huge">${esc(E.codigo)}</p><p class="note">${esc(location.host + location.pathname)}#${esc(E.codigo.toLowerCase())}</p><p class="note">${E.sala.ord.length ? "El primero que entra lleva la sala desde su móvil." : "Escanea el código con la cámara o abre el enlace y escribe tu nombre."}</p>` : `<p class="note">Tus colegas pueden escanearlo con la cámara del móvil.</p>`}</div></div>`;
  const teamsBox = teamsOn()
    ? `<div class="tbox">${EQUIPOS.map(
        (t, i) =>
          `<div class="tcol" style="--c:${t.c}"><b>${t.e} ${t.n}</b>${
            E.sala.ord
              .filter((id) => E.sala.pl[id].tm === i)
              .map((id) => `<span>${esc(id === E.myPeer ? "Tú" : E.sala.pl[id].n)}</span>`)
              .join("") || "<small>Nadie todavía</small>"
          }</div>`,
      ).join(
        "",
      )}${jugador(E.myPeer) ? `<button id="tsw">Cambiarme al ${EQUIPOS[1 - (jugador(E.myPeer).tm || 0)].n}</button>` : ""}</div>`
    : "";
  const nf = mx - E.sala.ord.length,
    mesa = E.sala.juego !== "guaguas",
    ficha = fichaDe(E.sala.juego),
    min = ficha.min,
    rutas = `<div class="modes rutas" data-cual="${esc(E.ruta.stops[0])} a ${esc(E.ruta.stops[5])}">${ROUTES.map((r) => `<button ${dis} data-ruta="${r.id}" class="${(s.ruta || "tunte") === r.id ? "sel" : ""}"><span class="th th-${r.id}"></span><b>De ${esc(r.stops[0])} a ${esc(r.stops[5])}</b><span>${r.isla}</span></button>`).join("")}</div>`,
    juegos = hoja(
      "jue",
      `<span class="cual">${ICONOS[ficha.id] || MI.carrera}<span>${ficha.n}</span></span>`,
      canEdit() ? "Cambiar" : "Ver todos",
      `<p class="lbl">Juego</p>${eligeJuego("data-juego", E.sala.juego, dis)}`,
    ),
    pj = PANTALLAS[E.sala.juego],
    panel =
      juegos +
      (pj
        ? `<p class="lemaj">${ficha.lema}</p>${pj.antes ? hoja("pj", "Personajes", "ponlos o quítalos", pj.antes(dis)) : ""}<details data-d="com" ${abiertos.com === undefined && !esMovil() ? "open" : ""}><summary><span>Cómo se juega</span></summary><div class="desc">${pj.pasos}</div></details>
  <details data-d="aj"><summary><span>${canEdit() ? "Ajustes" : "Ver los ajustes"}<small>tiempo y partida</small></span></summary><div class="cuerpo">${pj.ajustes(segL)}
  <p class="lbl">Tiempo</p>${segL(
    "jt",
    [
      ["normal", "Normal"],
      ["largo", "El doble"],
      ["no", "Sin límite"],
    ],
    "Tiempo",
  )}</div></details>`
        : mesa
          ? ajustesRomeria(segL)
          : `    <p class="lbl">Ruta</p>${rutas}
    <p class="lbl">Modo</p>
    <div class="modes"><button ${dis} data-mode="carrera" class="${E.sala.mode === "carrera" ? "sel" : ""}">${MI.carrera}<b>Carrera</b><span>Una respuesta por ronda</span></button><button ${dis} data-mode="crono" class="${E.sala.mode === "crono" ? "sel" : ""}">${MI.crono}<b>Contrarreloj</b><span>Todas las que puedas</span></button><button ${dis} data-mode="patata" class="${E.sala.mode === "patata" ? "sel" : ""}">${MI.patata}<b>Papa caliente</b><span>Por turnos, que no se te queme</span></button></div>
    <details data-d="aj"><summary><span>${canEdit() ? "Ajustes" : "Ver los ajustes"}<small>${(() => {
      const a = [
        E.sala.mode === "carrera"
          ? s.time + " s por ronda"
          : E.sala.mode === "crono"
            ? s.tcr + " s por pregunta"
            : s.fuse + " s con la papa",
        ...(E.sala.mode === "carrera" ? [s.ron + (s.ron == 1 ? " ronda" : " rondas")] : []),
        ...(E.sala.mode === "crono" ? [] : [s.mot + (s.mot == 1 ? " rueda" : " ruedas")]),
        ...(s.eq === "si" ? ["Norte contra Sur"] : []),
        ...(E.sala.mode === "carrera" && s.quien === "si" ? ["¿Quién lo dijo?"] : []),
        s.cats.length === CATEGORIAS.length ? "todas las categorías" : s.cats.length + " categorías",
      ];
      return a.join(", ");
    })()}</small></span></summary>
    ${pestanas("aj", [
      [
        "Partida",
        `${
          E.sala.mode === "carrera"
            ? `<p class="lbl">¿Quién lo dijo? <span class="cnt">adivinar de quién es cada una</span></p>${segL(
                "quien",
                [
                  ["no", "No"],
                  ["si", "Sí"],
                ],
                "Quién lo dijo",
              )}${s.quien === "si" ? `<p class="note">En el revelado las respuestas salen sin nombre y cada uno adivina quién escribió cada una. Cada acierto da <b>15 m</b>. Hacen falta 3 guaguas o más.</p>` : ""}`
            : ""
        }
    <p class="lbl">Equipos</p>${segL(
      "eq",
      [
        ["no", "Cada uno a lo suyo"],
        ["si", "Norte contra Sur"],
      ],
      "Equipos",
    )}${s.eq === "si" ? `<p class="note">Se juega igual que siempre, pero los metros de cada equipo se suman. Gana el equipo que más sube, aunque su gente se quede sin ruedas.</p>` : ""}
    ${E.sala.mode === "crono" ? `<p class="lbl">Tiempo por pregunta</p>${seg("tcr", [10, 15, 20, 25], "Tiempo")}` : E.sala.mode === "carrera" ? `<p class="lbl">Tiempo por ronda</p>${seg("time", [10, 15, 20, 30], "Tiempo por ronda")}` : `<p class="lbl">Tiempo con la papa</p>${seg("fuse", [10, 15, 20], "Tiempo con la papa")}`}
      <p class="lbl">Guaguas como mucho</p>${seg("max", [2, 3, 4, 5, 6, 7, 8, 9, 10], "Guaguas")}
`,
      ],
      [
        E.sala.mode === "carrera" ? "Rondas y ruedas" : "Ruedas",
        E.sala.mode === "crono"
          ? ""
          : `      <p class="lbl">Ruedas al empezar</p>${seg("mot", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "Ruedas")}
      <p class="lbl">Ruedas como mucho <span class="cnt">las extra no pasan de aquí</span></p>${seg("maxm", [2, 3, 4, 5, 6, 7, 8, 9, 10], "Ruedas como mucho")}
      ${
        E.sala.mode === "carrera"
          ? `<p class="lbl">Si dos dicen lo mismo</p>${segL(
              "dup",
              [
                ["rep", "Se reparten"],
                ["cero", "No suman"],
                ["nada", "Da igual"],
              ],
              "Si dos dicen lo mismo",
            )}<p class="lbl">Rondas por pregunta</p>${seg("ron", [1, 2, 3], "Rondas")}`
          : E.sala.mode === "patata"
            ? `<p class="lbl">Rueda extra cada (metros)</p>${seg("exm", [300, 500, 800], "Rueda extra")}`
            : ""
      }`,
      ],
      [
        "Preguntas",
        `
      <p class="lbl">Buscar en Wikipedia <span class="cnt">lo que no esté en la lista</span></p>${segL(
        "wiki",
        [
          ["si", "Sí"],
          ["no", "No"],
        ],
        "Buscar en Wikipedia",
      )}
      ${
        E.sala.mode !== "patata"
          ? `<p class="lbl">Sorpresas en la carretera <span class="cnt">entre preguntas</span></p>${segL(
              "sor",
              [
                ["si", "Sí"],
                ["no", "No"],
              ],
              "Sorpresas en la carretera",
            )}`
          : ""
      }
      <p class="lbl">Categorías</p><div class="cats">${CATEGORIAS.map((k) => `<label class="ck"><input type="checkbox" ${dis} data-cat="${k}" ${s.cats.includes(k) ? "checked" : ""}>${k}</label>`).join("")}</div>
      ${E.isHost ? `<p class="lbl">Vuestras preguntas <span class="cnt">una por línea</span></p><textarea id="cus" rows="3" placeholder="Algo que siempre dice Dani">${esc(anfi.custom)}</textarea>` : ""}`,
      ],
    ])}
    </details>
    <details data-d="com"><summary><span>Cómo se juega</span></summary><p class="desc">${desc}</p></details>
`);
  return `${E.sala.aviso ? `<p class="warn">${esc(E.sala.aviso)}</p>` : ""}<div class="lob"><div class="card lob-a">${qr}${teamsBox}<p class="lbl">${mesa ? "En la mesa" : "En la parada"} <span class="cnt">${E.sala.ord.length} de ${mx}</span></p><div class="slots ${ids.length > 5 ? "muchos" : ""} ${teamsOn() ? "bandos" : ""}">${slots.join("")}</div>${nf > 0 ? `<p class="free">${"<i></i>".repeat(nf)}<span>${nf === 1 ? "Queda 1 sitio" : "Quedan " + nf + " sitios"}</span></p>` : ""}</div>
  <div class="panel lob-s">
    ${panel}</div>
  <div class="card lob-g">${
    canEdit()
      ? `<button class="pri big" id="go" ${E.sala.ord.length < min ? "disabled" : ""}>${ficha.empezar}</button><p class="note">${E.sala.ord.length < min ? (E.sala.tv ? "Entrad desde el móvil: hacen falta " : "Invita a más gente: hacen falta ") + min + (E.sala.ord.length ? ` y ${E.sala.ord.length > 1 ? "sois" : "hay"} ${E.sala.ord.length}.` : ".") : mesa ? "Cada uno juega con su móvil." : E.sala.tv && !E.isHost ? "Llevas tú la sala: elige el modo y arranca cuando estéis todos." : "Cuanto más rara sea tu respuesta, más alto subes."}</p>`
      : `<p class="note center">${E.sala.tv && !E.sala.ord.length ? "Entrad desde el móvil escaneando el código." : "Esperando a que " + esc(E.sala.tv ? pname(vipId()) : pname(E.sala.host)) + (mesa ? " empiece la partida…" : " arranque la guagua…")}</p>`
  }</div></div>`;
}
