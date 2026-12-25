import type { Mapa } from "../tipos";
import qrcode from "qrcode-generator";
import { $, app, ls } from "../util";
import { skyFx } from "../dibujos/escenas";
import { skyTime } from "../rutas/cielo";
import { endFin } from "./final";
import { applyRoute, homeBus } from "../rutas/fondo";
import { E, hostNow, jugador } from "../estado";
import { cargaDatos } from "../respuestas/datos";
import { claveFase, efectosDeFase } from "./efectos";
import { estrena, montaEscenario } from "./escena";
import { vistaEntrando, rellenaPortada, vistaPortada, vistaSinAnfitrion } from "./portada";
import { vistaSala } from "./sala";
import { actualizaPapa, mueveCorro, recuerdaPapa } from "./papa";
import { ambTick, ambiente } from "./ritmo";
import { colocaCharla, focoCharla, pintaCharla } from "./charla";
import { guardaCampos } from "./mesa";
import { abiertos, enlazaEventos } from "./eventos";
import { alCambiarMovil, esMovil, ajustaPista, marcaMovil, subePaisaje } from "./movil";

/* vistas */
export function render() {
  if (E.sala?.qt) void cargaDatos(E.sala.qt);
  if (E.sala?.ph !== "over" && document.body.classList.contains("fin")) endFin();
  document.body.dataset.view = E.view === "room" && E.sala ? "room" : "home";
  document.body.dataset.juego = (E.view === "room" && E.sala?.juego) || ls.get("mesa.juego", "guaguas");
  if (E.view !== "room" || !["jm", "rm"].includes(E.sala?.ph))
    document.body.classList.remove("entera", "menua");
  document.body.classList.toggle("tv", !!(E.view === "room" && E.isHost && E.sala?.tv));
  document.body.classList.toggle(
    "mando",
    !!(E.view === "room" && !E.isHost && E.sala?.tv && jugador(E.myPeer)),
  );
  marcaMovil();
  // al volver a la sala no aparece abierta la hoja de antes
  if (esMovil() && (E.view !== "room" || E.sala?.ph !== "lobby"))
    for (const k in abiertos) abiertos[k] = false;
  montaEscenario();
  applyRoute((E.view === "room" && E.sala?.set?.ruta) || ls.get("tunte.ruta", "tunte"));
  if (E.view === "room" && E.sala?.set?.ruta && ls.get("tunte.ruta", "") !== E.sala.set.ruta)
    ls.set("tunte.ruta", E.sala.set.ruta);
  if (E.view === "room" && E.sala && actualizaPapa()) {
    efectosDeFase();
    enlazaEventos();
    mueveCorro();
    return;
  }
  const a = document.activeElement,
    oi = $("#ans"),
    keep = oi ? { v: oi.value, k: oi.dataset.k, f: a === oi } : null,
    ofb = $("#fb"),
    wasP = !!$<HTMLFormElement>("#pf");
  let campos: (() => void) | undefined;
  if (E.view === "room" && E.sala) {
    const html = vistaSala(),
      charla = focoCharla(),
      mesa = E.sala.ph === "rm" || E.sala.ph === "jm";
    // si solo ha cambiado la charla no se vuelve a pintar la mesa: no se corta ninguna animación ni pulsación
    if (mesa && html === pintado && app.firstElementChild) {
      pintaCharla();
      return;
    }
    pintado = mesa ? html : "";
    campos = guardaCampos();
    app.innerHTML = html;
    colocaCharla(charla);
    if (mesa) estrena(claveFase());
    efectosDeFase();
  } else {
    pintado = "";
    app.innerHTML =
      { home: vistaPortada, joining: vistaEntrando, nohost: vistaSinAnfitrion, room: vistaPortada }[
        E.view
      ]?.() || vistaPortada();
    rellenaPortada();
  }
  enlazaEventos();
  campos?.();
  homeBus();
  subePaisaje();
  skyFx();
  skyTime();
  ambiente.scan = 0;
  ambTick();
  const nfb = $("#fb");
  if (ofb && nfb && ofb.dataset.k && ofb.dataset.k === nfb.dataset.k && ofb.textContent) nfb.replaceWith(ofb);
  ajustaPista();
  slide();
  const n = $("#ans");
  if (n) {
    if (keep && n.dataset.k === keep.k) {
      n.value = keep.v;
      if (keep.f) n.focus();
    } else if (n.dataset.k !== shownInput) {
      shownInput = n.dataset.k;
      n.focus();
      if (wasP && keep?.v && E.sala?.ph === "pt") {
        const f = $("#fb");
        f.className = "fbh";
        f.innerHTML = "<b>Pregunta nueva.</b> Lo que tenías escrito ya no vale.";
      }
    }
  }
  if (E.sala?.pt && (E.sala.ph === "pt" || E.sala.ph === "boom") && E.view === "room") {
    recuerdaPapa();
    mueveCorro();
  }
}
alCambiarMovil(() => render());
addEventListener("resize", () => {
  marcaMovil();
  subePaisaje();
  ajustaPista();
});
let pintado = "";
export let shownInput = "";
/* las guaguas ruedan hasta su nueva posición en vez de saltar */
export const SL: Mapa<{ a: number; b: number; t: number }> = {};
export function slide() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    now = performance.now(),
    D = 1100;
  document.querySelectorAll<HTMLElement>(".lane[data-l]").forEach((el) => {
    const id = el.dataset.l,
      p = +el.dataset.p,
      at = +el.dataset.at || 0,
      s = SL[id] || (SL[id] = { a: p, b: p, t: -1e9 });
    if (s.b !== p) {
      const k = Math.max(0, Math.min(1, (now - s.t) / D));
      s.a = s.a + (s.b - s.a) * k;
      s.b = p;
      s.t = now + (at ? Math.max(0, at - hostNow()) : 0);
    }
    const e = now - s.t;
    if (still || e >= D || s.a === s.b) return;
    const L = (q: number) => `calc(${q}*(100% - var(--bw) - 6px) + 3px)`,
      W = (q: number) => `calc(${q}*(100% - var(--bw) - 6px) + 3px + var(--bw)/2)`,
      o: KeyframeAnimationOptions = {
        duration: D,
        easing: "cubic-bezier(.35,.1,.2,1)",
        delay: Math.max(0, -e),
        fill: "backwards",
      };
    const partes: [string, string, (q: number) => string][] = [
      [".lr", "left", L],
      [".dn", "width", W],
    ];
    for (const [c, pr, F] of partes) {
      const x = el.querySelector<HTMLElement>(c);
      if (!x) continue;
      const an = x.animate([{ [pr]: F(s.a) }, { [pr]: F(s.b) }], o);
      if (e > 0) an.currentTime = e;
    }
  });
  counts(still);
}
/* números que suben */
export let cntF = 0;
export function counts(still: boolean) {
  cancelAnimationFrame(cntF);
  if (still) return;
  const st = () => {
    let more = false;
    const t = hostNow();
    document.querySelectorAll<HTMLElement>("[data-cnt]").forEach((el) => {
      const a = +el.dataset.from,
        b = +el.dataset.cnt,
        k = (t - +el.dataset.at) / 650,
        u = el.dataset.u || "",
        q = k <= 0 ? a : k >= 1 ? b : Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))),
        tx = (u ? "" : "+") + q + u;
      if (el.textContent !== tx) el.textContent = tx;
      if (k < 1) more = true;
    });
    if (more) cntF = requestAnimationFrame(st);
  };
  st();
}
export const roomUrl = () => location.origin + location.pathname + "#" + String(E.codigo).toLowerCase();
export function qrSvg(t: string) {
  try {
    const q = qrcode(0, "M");
    q.addData(t);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch {
    return "";
  }
}
