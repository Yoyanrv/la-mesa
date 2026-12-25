import type { Id, Mensaje } from "../tipos";
import { NIVELES } from "../rutas/niveles";
import { meteor, motors } from "../dibujos/guaguas";
import { $, app, esc } from "../util";
import { T5 } from "../rutas/rutas";
import { E, colorOf, guaguaDe, hostNow, jugador, pname } from "../estado";
import { act } from "../red/conexion";
import { LISTAS } from "../respuestas/listas";
import { rxBar } from "./reacciones";
import { render } from "./dibujar";
import { vistaSala } from "./sala";
import { ajustaPista } from "./movil";

/* Papa caliente: todos en corro, la papa en el centro. El formulario no se vuelve a crear en toda la pregunta, así se puede ir escribiendo mientras la tiene otro */
export const tramoSeguro = () => E.sala.set.fuse * 400;
// tramo seguro de la mecha sorpresa: 6 s de 15
export let htmlAlrededor = "";
export let ptRot = 0;
export let ptHold = "";
export let tecleo: { p: Id; v: string; q: number } = null;
export const clavePapa = () => "p" + E.sala.qn;
export function vistaPapa() {
  const pt = E.sala.pt,
    t = hostNow(),
    me = jugador(E.myPeer),
    play = me && !me.out,
    mine = pt.h === E.myPeer && play,
    boom = E.sala.ph === "boom",
    open = t >= pt.st,
    last = pt.said[pt.said.length - 1],
    n = E.sala.ord.length;
  E.shownKey = clavePapa() + pt.st + (open ? "o" : "p");
  const b = pt.boom,
    bm =
      b && (boom || !open)
        ? `<b class="bad">${b.p === E.myPeer ? "Se te quemó la papa" : "A " + esc(pname(b.p)) + " se le quemó la papa"}: ${b.out ? "fuera" : b.p === E.myPeer ? "pinchas una rueda" : "pincha una rueda"}</b>`
        : `Pregunta ${E.sala.qn}, papa caliente`;
  const ys = E.sala.ord.map((_, i) => Math.sin(((i / n) * 2 - 0.5) * Math.PI)),
    my = Math.max(...ys);
  const ring = E.sala.ord
    .map((id, i) => {
      const p = E.sala.pl[id],
        x = Math.cos(((i / n) * 2 - 0.5) * Math.PI),
        y = ys[i];
      return `<div class="pj ${p.out ? "out" : ""} ${y < -0.05 ? "up" : ""}" data-j="${esc(id)}" style="--x:${x.toFixed(3)};--y:${y.toFixed(3)}"><span class="rr"><span>${guaguaDe(id, { dead: p.out })}</span></span><span class="lb"><b>${id === E.myPeer ? "Tú" : esc(p.n)}</b>${p.out ? "<small>Fuera</small>" : motors(p.m, E.sala.set.mot)}${p.off ? '<small class="off">sin conexión</small>' : ""}</span><span class="typ"></span></div>`;
    })
    .join("");
  const who = mine ? "Te toca" : "Le toca a " + esc(pname(pt.h)),
    cd = open ? "" : ` en <span data-st="${pt.st - 3000}" data-en="${pt.st}"></span>`;
  const chips = [
    play ? `Rueda extra: <b>${me.carga} de ${E.sala.set.exm} m</b>` : "",
    `Seguidas: <b>${pt.streak || 0} de 16</b>`,
    pt.ex ? `Quemadas: <b>${pt.ex} de 2</b>` : "",
    pt.sur ? "<i>Papa sorpresa: quedáis 3 o menos</i>" : "",
    pt.lost ? `Si vuelve a ${pt.lost === E.myPeer ? "ti" : esc(pname(pt.lost))}, pregunta nueva` : "",
  ].filter(Boolean);
  const ctl = boom
    ? ""
    : `<h3 class="ptt ${mine ? "mine" : ""}">${who}${cd}</h3><div class="pfl ${pt.sur ? "sur" : ""}" style="--sf:${100 - 40}%"><div class="bar" data-st="${pt.st}" data-en="${pt.en}"><b></b></div><span id="sfl"></span></div><p class="pch">${chips.map((c) => `<span>${c}</span>`).join("")}</p>`;
  const form = boom
    ? ""
    : play
      ? `<form id="pf" class="ansrow" data-k="${clavePapa()}"><input id="ans" data-k="${clavePapa()}" maxlength="40" autocomplete="off" enterkeyhint="send" placeholder="Prepara tu respuesta"><button class="pri">Pasar</button></form><p id="fb" class="fbh" data-k="${clavePapa()}" aria-live="polite"></p>`
      : `<p class="note center">${me ? "Estás fuera: miras cómo acaba." : E.isHost && E.sala.tv ? "¡Contestad desde el móvil!" : "Mirando la partida."}</p>`;
  const ext = `${pt.msg ? `<p class="warn">${esc(pt.msg)}</p>` : ""}${pt.gain ? `<p class="ev gold"><b>${esc(pt.gain[0] === E.myPeer ? "Tú" : pname(pt.gain[0]))}</b>: rueda extra ${pt.gain[1] === "luna" ? "por una respuesta " + T5() : "por llegar a " + E.sala.set.exm + " m"}.</p>` : ""}${last && play && last[0] !== E.myPeer && !LISTAS[E.sala.qt] ? `<p class="row vrow"><span>¿«${esc(last[1])}» no vale?</span><button class="vote ${pt.vt.includes(E.myPeer) ? "on" : ""}" id="veto" ${pt.vt.includes(E.myPeer) ? "disabled" : ""}>No vale${pt.vt.length ? " · " + pt.vt.length : ""}</button></p>` : ""}${rxBar()}`;
  return `<div class="game pg"><div class="qbox"><p class="meta" data-part="m">${bm}</p><h2 class="q">${esc(E.sala.qt)}</h2>
    <div class="said one" data-part="s">${pt.said
      .slice()
      .reverse()
      .map(
        ([id, a, k, tc]) =>
          `<span class="chip" style="--c:${tc ? NIVELES[tc].c : colorOf(id)}">${esc(a)}</span>`,
      )
      .join("")}</div>
    <div class="corro n${n <= 4 ? 1 : n <= 6 ? 2 : 3} ring" data-part="r" style="--my:${my.toFixed(3)}">${ring}<i class="pin"></i><span class="pot">${meteor}</span></div>
    <div data-part="c">${ctl}</div>${form}<div data-part="x">${ext}</div></div></div>`;
}
/* cambia solo las partes que han cambiado; devuelve false si hay que dibujar la página entera */
export function actualizaPapa() {
  const f = $<HTMLFormElement>("#pf");
  if (!f || E.sala.ph !== "pt" || f.dataset.k !== clavePapa() || jugador(E.myPeer)?.out) return false;
  const t = document.createElement("template");
  t.innerHTML = vistaSala();
  const nf = t.content.querySelector<HTMLElement>("#pf");
  if (!nf || fueraDelCorro(t.content) !== htmlAlrededor) return false;
  t.content.querySelectorAll<HTMLElement>("[data-part]").forEach((n) => {
    const o = app.querySelector<HTMLElement>(`[data-part="${n.dataset.part}"]`),
      h = n.innerHTML;
    if (o && o._h !== h) {
      o.innerHTML = h;
      o._h = h;
    }
  });
  return true;
}
export const fueraDelCorro = (c: DocumentFragment) =>
  [...c.children]
    .filter((e) => !e.classList.contains("pg"))
    .map((e) => e.outerHTML)
    .join("");
export function recuerdaPapa() {
  htmlAlrededor = "";
  if (E.sala?.ph !== "pt") return;
  const t = document.createElement("template");
  t.innerHTML = vistaSala();
  htmlAlrededor = fueraDelCorro(t.content);
  t.content.querySelectorAll<HTMLElement>("[data-part]").forEach((n) => {
    const o = app.querySelector<HTMLElement>(`[data-part="${n.dataset.part}"]`);
    if (o) o._h = n.innerHTML;
  });
}
/* lo que se mueve: quién la tiene, la flecha, el anillo de la rueda extra y el botón */
export function mueveCorro() {
  const pt = E.sala?.pt,
    c = $(".corro");
  if (!c || !pt) return;
  const boom = E.sala.ph === "boom";
  let hx = 0,
    hy = 0;
  c.querySelectorAll<HTMLElement>("[data-j]").forEach((e) => {
    const id = e.dataset.j,
      h = id === pt.h && !boom;
    e.classList.toggle("hold", h);
    e.classList.toggle("boomed", !!pt.boom && pt.boom.p === id && (boom || hostNow() - pt.boom.at < 1500));
    e.style.setProperty(
      "--pg",
      Math.min(100, (100 * (E.sala.pl[id]?.carga || 0)) / E.sala.set.exm).toFixed(1),
    );
    if (h) {
      const q = c.querySelector<HTMLElement>(".pin");
      hx = e.offsetLeft - q.offsetLeft;
      hy = e.offsetTop - q.offsetTop;
    }
  });
  const pin = c.querySelector<HTMLElement>(".pin");
  if (hx || hy) {
    const a = (Math.atan2(hy, hx) * 180) / Math.PI;
    ptRot += ((((a - ptRot) % 360) + 540) % 360) - 180;
  }
  pin.style.transform = `rotate(${ptRot}deg)`;
  c.querySelector<HTMLElement>(".pot").style.setProperty("--a", ptRot + "deg");
  if (tecleo && (tecleo.p !== pt.h || tecleo.q !== E.sala.qn)) tecleo = null;
  muestraTecleo();
  const mine = pt.h === E.myPeer,
    k = E.sala.qn + pt.h + pt.st + (hostNow() >= pt.st - 200),
    i = $("#ans"),
    f = $<HTMLFormElement>("#pf");
  if (f) {
    f.classList.toggle("mine", mine);
    if (i) i.placeholder = mine ? "¡Rápido! Una que no haya salido" : "Prepara tu respuesta";
  }
  if (k !== ptHold) {
    ptHold = k;
    if (mine && hostNow() >= pt.st - 200) {
      const fb = $("#fb");
      if (fb && /^Espera/.test(fb.textContent)) {
        fb.textContent = "";
        fb.className = "fbh";
      }
      if (i?.value) enviaTecleo();
    }
  }
  relojPapa();
}
export function relojPapa() {
  const pt = E.sala?.pt,
    l = $("#sfl");
  if (!pt || E.sala.ph !== "pt") return;
  const t = hostNow(),
    sf = pt.st + tramoSeguro(),
    hot = pt.sur ? t > sf : pt.en - t < 3000;
  if (l) {
    const x = pt.sur
      ? t < pt.st
        ? "Papa sorpresa"
        : hot
          ? "Se puede quemar"
          : "Segura " + Math.ceil((sf - t) / 1000) + " s"
      : Math.max(0, Math.ceil((pt.en - Math.max(t, pt.st)) / 1000)) + " s";
    if (l.textContent !== x) l.textContent = x;
    l.parentElement.classList.toggle("hot", hot);
  }
  $(".corro")?.classList.toggle("hot", hot);
  if (clavePapa() + pt.st + (t >= pt.st ? "o" : "p") !== E.shownKey) render();
}
/* lo que va tecleando quien tiene la papa lo ven todos, sin volver a enviar la partida entera */
export let tyT: Reloj = 0;
export let tyL = 0;
export function enviaTecleo() {
  if (E.sala?.ph !== "pt" || E.sala.pt.h !== E.myPeer || hostNow() < E.sala.pt.st - 200) return;
  clearTimeout(tyT);
  const w = Math.max(0, 110 - (Date.now() - tyL));
  tyT = setTimeout(() => {
    if (E.sala?.ph !== "pt" || E.sala.pt.h !== E.myPeer) return;
    tyL = Date.now();
    act({ t: "ty", v: ($("#ans")?.value || "").slice(0, 40) });
  }, w);
}
export function recibeTecleo(d: Mensaje) {
  if (!d || typeof d.p !== "string" || typeof d.v !== "string") return;
  tecleo = { p: d.p, v: d.v.slice(0, 40), q: E.sala?.qn };
  muestraTecleo();
}
export function muestraTecleo() {
  document.querySelectorAll<HTMLElement>(".typ").forEach((e) => {
    const v = tecleo && e.parentElement.dataset.j === tecleo.p && E.sala?.pt?.h === tecleo.p ? tecleo.v : "";
    if (e.textContent !== v) e.textContent = v;
  });
}
/* con el teclado del móvil abierto, el corro encoge para que quepa todo */
export const kbC = () => {
  const v = window.visualViewport;
  document.body.classList.toggle("kb", !!v && v.height * v.scale < innerHeight * 0.76 && innerWidth < 900);
  document.body.style.setProperty("--alto", v ? Math.round(v.height * v.scale) + "px" : "");
  if (document.body.classList.contains("movil") && !document.body.classList.contains("entera"))
    scrollTo(0, 0);
  ajustaPista();
};
window.visualViewport?.addEventListener("resize", kbC);
