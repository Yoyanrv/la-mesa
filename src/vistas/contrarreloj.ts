import { NIVELES } from "../rutas/niveles";
import { esc } from "../util";
import { E, alive, hostNow, jugador, myCr, pname } from "../estado";
import { rxBar } from "./reacciones";
import { evHtml, modB, track } from "./carrera";

export function vistaContrarreloj() {
  const c = E.sala.cr,
    t = hostNow(),
    me = jugador(E.myPeer),
    open = t >= c.st,
    k = "c" + E.sala.qn;
  E.shownKey = k + (open ? "o" : "p");
  const mine = myCr[E.sala.qn] || [];
  const mx = Math.max(300, ...E.sala.ord.map((id) => E.sala.pl[id].qs + 60));
  let inp;
  if (!open)
    inp = `<div class="peek"><span data-st="${c.st - 3000}" data-en="${c.st}">3</span><small>Prepara los dedos…</small></div>`;
  else if (!me || me.out)
    inp = `<p class="note">${me ? "Estás fuera: miras cómo acaba." : E.isHost && E.sala.tv ? "¡Contestad desde el móvil!" : "Mirando la carrera."}</p>`;
  else
    inp = `<form id="cf" class="ansrow"><input id="ans" data-k="${k}" maxlength="40" autocomplete="off" placeholder="Escribe y pulsa Enter, ¡otra, otra!"><button class="pri">Enviar</button></form><p id="fb" class="fbh" data-k="${k}" aria-live="polite"></p>`;
  return `<div class="game"><div class="qbox"><p class="meta">Contrarreloj, pregunta ${E.sala.qn}</p><h2 class="q">${esc(E.sala.qt)}</h2>${modB()}
    ${open ? `<div class="bar" data-st="${c.st}" data-en="${c.en}"><b></b></div><p class="secs"><span data-st="${c.st}" data-en="${c.en}"></span> s · llevas ${mine.length} ${mine.length === 1 ? "respuesta" : "respuestas"}</p>` : ""}
    ${inp}<div class="said">${mine
      .slice()
      .reverse()
      .map(
        ([a, tc, p]) =>
          `<span class="chip" style="--c:${tc ? NIVELES[tc].c : "#86d3f7"}">${esc(a)} <small>+${p}</small></span>`,
      )
      .join("")}</div>
    <p class="got">${alive()
      .map(
        (id) =>
          `<span class="${E.sala.pl[id].cn ? "ok" : ""}">${esc(id === E.myPeer ? "Tú" : E.sala.pl[id].n)} · ${E.sala.pl[id].cn}</span>`,
      )
      .join("")}</p>
  </div>${track(mx, (p) => p.qs)}</div>`;
}
export function vistaFinContrarreloj() {
  const r = E.sala.crr;
  return `<div class="game crr ${r.list.length > 3 ? "mucho" : ""} ${r.list.length > 6 ? "multitud" : ""}"><div class="qbox"><p class="meta">Fin del contrarreloj, pregunta ${E.sala.qn}</p><h2 class="q">${esc(E.sala.qt)}</h2>
  <div class="rl">${r.list
    .map(
      ([
        id,
        m,
        ans,
      ]) => `<div class="ri cri ${id === E.myPeer ? "me" : ""}"><span class="who">${esc(id === E.myPeer ? "Tú" : pname(id))}</span><span class="a">${ans.length} ${ans.length === 1 ? "respuesta" : "respuestas"}</span><span></span><b class="pts">${m} m</b>
    <div class="crl">${ans.map(([a, tc, p]) => `<span class="chip" style="--c:${tc ? NIVELES[tc].c : "#86d3f7"}">${esc(a)} <small>+${p}</small></span>`).join("") || "<i class='note'>Nada de nada</i>"}</div></div>`,
    )
    .join("")}</div>
  ${evHtml(r.ev)}${rxBar()}<p class="note">${r.over ? "Fin de la carrera" : "Siguiente pregunta"} en <span data-st="${r.nx - 11000}" data-en="${r.nx}"></span> s</p></div>
  ${track(Math.max(300, ...r.list.map((x) => x[1] + 60)), (p) => p.qs)}</div>`;
}
