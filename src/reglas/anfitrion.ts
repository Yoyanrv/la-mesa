import type { Id, Mensaje, CambioAjuste } from "../tipos";
import { E, alive, anfi, aspectos, cleanSk, hostNow, now } from "../estado";
import { emitState } from "../red/conexion";
import { equipoDe, syncLobby } from "./partida";
import { CONDICIONES, lookupBase } from "../respuestas/listas";
import { REGLAS_DICCIONARIO, REGLAS_WIKI, learn } from "../respuestas/wikipedia";
import { indiceDatos } from "../respuestas/datos";
import { advance2, endRound, finish, score, startRound } from "./carrera";
import { afterBoom, explode, patataAnswer, patataVeto } from "./papa";
import { relojRomeria, romAct } from "./romeria";
import { actJuego, motor, relojJuego } from "../juegos/base";
import { beginCR, crAnswer, endCR, startCR } from "./contrarreloj";
import { RX, showRx } from "../vistas/reacciones";
import { tickSound } from "../vistas/efectos";
import { render } from "../vistas/dibujar";
import { hostCfg } from "../vistas/portada";
import { despierta } from "../red/conexion";
import { recibeTecleo, relojPapa } from "../vistas/papa";

/* acciones y reloj */
export function hostAct(id: Id, d: Mensaje) {
  if (!E.sala || !d || typeof d !== "object") return;
  if ((d.t === "ans" || d.t === "pas" || d.t === "cra") && E.sala.pl[id]?.st) {
    E.sala.pl[id].st.r += Math.min(20, +d.rj || 0);
    E.sala.pl[id].st.sg += d.sg ? 1 : 0;
  }
  if (
    d.w &&
    E.sala.qt &&
    (E.sala.set.wiki !== "no" || !indiceDatos || indiceDatos[E.sala.qt]) &&
    !lookupBase(E.sala.qt, String(d.a || ""))?.t &&
    E.sala.pl[id] &&
    !E.sala.pl[id].out &&
    ["q", "cr", "pt"].includes(E.sala.ph) &&
    ["ans", "cra", "pas"].includes(d.t) &&
    (REGLAS_WIKI[E.sala.qt] || REGLAS_DICCIONARIO[E.sala.qt] || !indiceDatos || indiceDatos[E.sala.qt]) &&
    (!CONDICIONES[E.sala.qt] || CONDICIONES[E.sala.qt](String(d.a)))
  )
    learn(E.sala.qt, d.a, d.w);
  if (d.t === "ch") {
    const v = String(d.v || "")
      .trim()
      .slice(0, 160);
    if (!v || !E.sala.pl[id] || (E.sala.ph !== "rm" && E.sala.ph !== "jm")) return;
    if (E.sala.ph === "jm" && motor()?.mudo?.(id)) return;
    E.sala.charla = [...(E.sala.charla || []), [id, v] as [Id, string]].slice(-40);
    emitState();
    return;
  }
  if (d.t === "jg") return actJuego(id, d);
  if (d.t !== "cfg" && romAct(id, d)) return;
  if (d.t === "cfg") {
    hostCfg(id, d as Mensaje & CambioAjuste);
    return;
  }
  if (d.t === "team" && E.sala.ph === "lobby" && E.sala.pl[id]) {
    equipoDe[id] = 1 - (equipoDe[id] || 0);
    syncLobby();
    emitState();
    return;
  }
  if (
    d.t === "guess" &&
    E.sala.ph === "rev" &&
    E.sala.rev.anon &&
    E.sala.pl[id] &&
    !E.sala.pl[id].out &&
    d.o !== id &&
    E.sala.pl[d.o] &&
    (d.to === "" || E.sala.pl[d.to])
  ) {
    (E.sala.rev.g[id] ??= {})[d.o] = d.to;
    emitState();
    return;
  }
  if ((d.t === "react" && E.sala.pl[id] !== undefined) || d.t === "react") {
    const e = +d.e;
    if (e >= 0 && e < RX.length) {
      const m = { t: "rx", e, p: id };
      E.conns.forEach((c) => {
        try {
          c.open && c.send(m);
        } catch {}
      });
      showRx(e, id);
    }
    return;
  }
  if (
    d.t === "ans" &&
    E.sala.ph === "q" &&
    E.sala.pl[id] &&
    !E.sala.pl[id].out &&
    !(id in anfi.answers) &&
    now() >= E.sala.q.st - 500 &&
    d.k === E.sala.qn + "-" + E.sala.q.r
  ) {
    anfi.answers[id] = String(d.a || "")
      .trim()
      .slice(0, 40);
    anfi.pv ??= {};
    anfi.pv[id] = d.pv ? E.sala.qn + "-" + E.sala.q.r : "";
    E.sala.got.push(id);
    if (alive().every((x) => x in anfi.answers)) endRound();
    else emitState();
  }
  if (
    d.t === "vote" &&
    E.sala.ph === "rev" &&
    E.sala.pl[id] &&
    !E.sala.pl[id].out &&
    d.to !== id &&
    E.sala.pl[d.to]
  ) {
    const v = (E.sala.rev.votes[d.to] ??= []);
    const i = v.indexOf(id);
    if (i < 0) v.push(id);
    else v.splice(i, 1);
    score();
    emitState();
  }
  if (d.t === "ty") {
    if (E.sala.ph === "pt" && id === E.sala.pt.h) {
      const m = { t: "ty", p: id, v: String(d.v || "").slice(0, 40) };
      E.conns.forEach((c) => {
        try {
          c.open && c.send(m);
        } catch {}
      });
      recibeTecleo(m);
    }
    return;
  }
  if (d.t === "pas") patataAnswer(id, d.a);
  if (d.t === "cra") crAnswer(id, d.a);
  if (d.t === "skin") {
    const nk = cleanSk(d.sk);
    if (E.sala.ord.some((o) => o !== id && E.sala.pl[o]?.sk?.c === nk.c)) nk.c = E.sala.pl[id]?.sk?.c ?? nk.c;
    aspectos[id] = nk;
    if (E.sala.pl[id]) E.sala.pl[id].sk = aspectos[id];
    emitState();
  }
  if (d.t === "veto") patataVeto(id);
}
setInterval(() => {
  // antes de mirar los tiempos: si la página ha estado dormida, no se le echa encima lo que se perdió
  despierta();
  if (E.isHost && E.sala) {
    const t = now();
    if (E.sala.ph === "rm") relojRomeria(t);
    if (E.sala.ph === "jm") relojJuego(t);
    if (E.sala.ph === "q" && t > E.sala.q.en + 400) endRound();
    if (E.sala.ph === "evt" && t > E.sala.evt.nx) {
      if (E.sala.evt.kind === "cr") beginCR();
      else startRound(1);
    }
    if (E.sala.ph === "rev" && t > E.sala.rev.nx) finish();
    if (E.sala.ph === "res" && t > E.sala.res.nx) advance2(E.sala.res.over, E.sala.res.last);
    if (E.sala.ph === "pt" && t >= anfi.exAt) explode();
    if (E.sala.ph === "boom" && t > E.sala.pt.nx) afterBoom();
    if (E.sala.ph === "cr" && t > E.sala.cr.en + 400) endCR();
    if (E.sala.ph === "crr" && t > E.sala.crr.nx) {
      if (E.sala.crr.over) {
        E.sala.ph = "over";
        emitState();
      } else startCR();
    }
  }
  if (E.sala && E.view === "room") {
    const t = hostNow();
    document.querySelectorAll<HTMLElement>("[data-en]").forEach((el) => {
      const st = +el.dataset.st,
        en = +el.dataset.en,
        u = Math.max(0, Math.min(1, (en - t) / (en - st)));
      if (el.classList.contains("bar")) {
        const z = u < 0.25 ? 2 : u < 0.5 ? 1 : 0;
        if (el._z !== z) {
          el._z = z;
          el.classList.toggle("mid", z === 1);
          el.classList.toggle("low", z === 2);
        }
      } else {
        const x = String(Math.max(0, Math.ceil((en - t) / 1000)));
        if (el.textContent !== x) el.textContent = x;
      }
    });
    if (E.sala.ph === "q") {
      const k = E.sala.qn + "-" + E.sala.q.r + (t >= E.sala.q.st ? "o" : "p");
      if (k !== E.shownKey) render();
    }
    if (E.sala.ph === "cr") {
      const k = "c" + E.sala.qn + (t >= E.sala.cr.st ? "o" : "p");
      if (k !== E.shownKey) render();
    }
    if (E.sala.ph === "pt") relojPapa();
    tickSound();
  }
}, 120);
