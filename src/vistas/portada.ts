import type { CambioAjuste, Id, Juego, Mapa, Mensaje, Modo } from "../tipos";
import { CATEGORIAS } from "../datos/banco";
import { ic } from "../dibujos/guaguas";
import { $, esc, ls } from "../util";
import { DEST, T1 } from "../rutas/rutas";
import { ROUTES } from "../rutas/niveles";
import { E, anfi } from "../estado";
import { act, emitState } from "../red/conexion";
import { launch, syncLobby } from "../reglas/partida";
import { abandona, sigueSinAusentes } from "../reglas/romeria";
import { ICONOS } from "../dibujos/juegos";
import { motor, sigueSinAusentesJuego } from "../juegos/base";
import { COLECCION, JUEGOS, fichaDe } from "../coleccion";
import { MI } from "./sala";
import { vistaVestidor } from "./vestidor";
import { esMovil } from "./movil";

export const canEdit = () => !!E.sala && (E.isHost || (E.sala.tv && E.myPeer === E.sala.ord[0]));
export const vipId = () =>
  E.sala.tv ? E.sala.ord.find((id) => !E.sala.pl[id].off) || E.sala.ord[0] : E.sala.host;
export function cfg(d: CambioAjuste) {
  if (E.isHost) hostCfg(E.myPeer, d);
  else act({ t: "cfg", ...d } as Mensaje);
}
export function hostCfg(id: Id, d: CambioAjuste) {
  if (!E.sala) return;
  if (!(id === E.myPeer || (E.sala.tv && id === vipId()))) return;
  if (d.k === "again" && (E.sala.ph === "over" || E.sala.rm?.f === "fin" || motor()?.acabada()))
    return abandona();
  if (E.sala.ph === "jm") {
    if (d.k === "fuera") abandona();
    else if (d.k === "sinoff") sigueSinAusentesJuego();
    else if (d.k === "sig" && E.sala.jg.f !== "recu") {
      motor().sigue();
      emitState();
    }
    return;
  }
  if (E.sala.ph === "rm") {
    if (d.k === "fuera") abandona();
    if (d.k === "sinoff") sigueSinAusentes();
    return;
  }
  if (E.sala.ph !== "lobby") return;
  if (d.k === "juego" && JUEGOS.some((j) => j.id === d.v)) {
    E.sala.juego = d.v as Juego;
    if (id === E.myPeer) ls.set("mesa.juego", d.v);
  } else if (d.k === "mode" && ["carrera", "crono", "patata"].includes(String(d.v)))
    E.sala.mode = d.v as Modo;
  else if (d.k === "set" && typeof d.s === "string" && d.s in E.sala.set && d.s !== "cats")
    (E.sala.set as unknown as Mapa<unknown>)[d.s] = d.v;
  else if (d.k === "ruta" && ROUTES.some((r) => r.id === d.v)) {
    E.sala.set.ruta = String(d.v);
    if (id === E.myPeer) ls.set("tunte.ruta", d.v);
  } else if (d.k === "cats" && Array.isArray(d.v)) {
    const c = d.v.filter((k: string) => CATEGORIAS.includes(k));
    if (c.length || anfi.custom.trim()) E.sala.set.cats = c;
  } else if (d.k === "go") return launch();
  syncLobby();
  emitState();
}
/* las fichas de los juegos, iguales en la portada y en la sala */
export const eligeJuego = (attr: string, sel: Juego, dis = "") =>
  `<div class="eligej" role="group" aria-label="Juego">${JUEGOS.map((j) => `<button type="button" ${dis} ${attr}="${j.id}" class="${sel === j.id ? "sel" : ""}" aria-pressed="${sel === j.id}">${ICONOS[j.id] || MI.carrera}<b>${j.n}</b><small>${j.d}</small></button>`).join("")}</div>`;
export function vistaPortada() {
  const ficha = fichaDe(ls.get<Juego>("mesa.juego", "guaguas")),
    jg = ficha.id;
  return `<section class="home">
  <div class="hero"><h1 class="title t8">${COLECCION}</h1>
  <p class="ledline">${jg === "guaguas" ? `De ${esc(T1())} a ${esc(DEST())}` : ficha.n}</p>
  <p class="lead">${ficha.lema}</p>
  <div class="rdots" role="group" aria-label="Elige la ruta">${ROUTES.map((r) => `<button type="button" data-hr="${r.id}" class="th-${r.id} ${E.ruta.id === r.id ? "sel" : ""}" aria-pressed="${E.ruta.id === r.id}" aria-label="${esc(r.stops[0])} a ${esc(r.stops[5])}, ${r.isla}" title="${esc(r.stops[0])} a ${esc(r.stops[5])} (${r.isla})"></button>`).join("")}</div></div>
  <form class="join" id="hf">
    <p class="lead2">${ficha.lema}</p>
    <p class="lbl">¿A qué jugamos? <span class="cnt">se puede cambiar luego</span></p>${eligeJuego("data-hj", jg)}
    <label class="lbl" for="nm">Tu nombre</label>
    <div class="quien"><input id="nm" maxlength="16" placeholder="${esMovil() ? "Tu nombre" : "Cómo te verán los demás"}" autocomplete="off">
    <button type="button" id="dressb" class="link dl">${E.dress ? "Cerrar vestidor" : jg === "guaguas" ? "Tunear mi guagua" : "Elegir mi cara"}</button></div>
    ${E.dress ? vistaVestidor() : ""}
    ${E.joinErr ? `<p class="err" style="margin:12px 0 0">${esc(E.joinErr)}</p>` : ""}
    <button class="pri" id="mk" type="button">Crear sala</button>
    <label class="lbl" for="cd">¿Te han pasado un código?</label>
    <div class="row"><input id="cd" maxlength="4" placeholder="${esMovil() ? "Código" : "4 letras"}" autocomplete="off" class="code"><button id="jn">Entrar</button></div>
    <button type="button" id="tvb" class="tvb">${ic("tv")}Poner la sala en la tele</button>
  </form></section>`;
}
/* lo que ya se sabe se escribe en los campos como texto, no dentro del HTML */
export function rellenaPortada() {
  const n = $("#nm"),
    c = $("#cd");
  if (n) n.value = E.miNombre;
  if (c) c.value = E.codigo;
}
export function vistaEntrando() {
  const c = esc(E.codigo),
    [titulo, texto] = {
      "": ["Entrando en la sala…", `Conectando con la sala ${c}.`],
      nadie: [
        `Buscando la sala ${c}…`,
        `Ahora mismo no hay nadie con ese código. Mira que esté bien escrito.<br>Si lo está, quien creó la sala habrá salido un momento de la página: <b>quédate aquí y entrarás solo en cuanto vuelva</b>.`,
      ],
      lento: [
        `Llamando a la sala ${c}…`,
        `La sala existe, pero no contesta. Quien la lleva habrá salido un momento de la página: <b>quédate aquí y entrarás solo en cuanto vuelva</b>.`,
      ],
    }[E.busca];
  return `<section class="home msg"><div class="card"><h2 class="h2">${titulo}</h2><p class="wk">${texto}</p><button id="back">Volver</button></div></section>`;
}
export function vistaSinAnfitrion() {
  return `<section class="home msg"><div class="card"><h2 class="h2">Sala ${esc(E.codigo)} vacía</h2><p>No hay ningún anfitrión en esta sala ahora mismo. Comprueba el código o créala tú.</p>
  <div class="row"><button class="pri" id="takeover">Ser el anfitrión de ${esc(E.codigo)}</button><button id="back">Volver</button></div></div></section>`;
}
