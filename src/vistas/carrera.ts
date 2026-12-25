import type { Jugador, Mapa, Suceso } from "../tipos";
import { NIVELES, PARADAS } from "../rutas/niveles";
import { motors } from "../dibujos/guaguas";
import { esc } from "../util";
import { evScene, sg } from "../dibujos/escenas";
import { T5 } from "../rutas/rutas";
import { E, alive, colorOf, guaguaDe, hostNow, jugador, myAns, pname } from "../estado";
import { EQUIPOS, teamsOn } from "../reglas/partida";
import { LISTAS } from "../respuestas/listas";
import { notaCorreccion } from "../respuestas/corrector";
import { evtOf, revAt } from "../reglas/carrera";
import { rxBar } from "./reacciones";

/* la subida: la costa a la izquierda y el destino a la derecha, con las paradas clavadas en la ladera */
export const CLY = [0.86, 0.74, 0.6, 0.47, 0.33, 0.2];
export function climb(max: number) {
  return `<div class="climb"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 78C14 70 20 60 32 58S52 40 62 36S84 14 100 12V100H0Z" fill="var(--h1)" opacity=".45"/><path d="M0 90C10 87 14 86 ${CLY.map((y, i) => `${22 + i * 12.2} ${(y * 100 + 6).toFixed(0)}`).join(" L")} L100 20V100H0Z" fill="var(--h1)"/><path d="M0 97C30 92 60 74 100 48V100H0Z" fill="var(--h2)"/></svg>
  <div class="pins">${PARADAS.map((n, i) => `<span style="left:${i * 20}%;top:calc(${(CLY[i] * 100).toFixed(0)}% - 17px)" title="${Math.round((max * i) / 5)} m">${esc(n)}</span>`).join("")}</div></div>`;
}
export function track(max: number, valKey: (p: Jugador) => number, gain: Mapa<number[]> = null) {
  const ids = E.sala.ord,
    fog = E.sala.mod === "calima" && (E.sala.ph === "q" || E.sala.ph === "cr"),
    evs = E.sala.ph === "res" ? E.sala.res.ev : E.sala.ph === "crr" ? E.sala.crr.ev : [],
    pin = new Set(evs.filter((e) => e[1] === "motor" || e[1] === "out").map((e) => e[0]));
  return `<div class="track ${ids.length > 4 ? "llena" : ""}" style="--n:${ids.length}">${climb(max)}<div class="lanes">${ids
    .map((id) => {
      const p = E.sala.pl[id],
        hid = fog && id !== E.myPeer,
        v0 = hid ? 0 : valKey(p),
        gn = (!hid && gain?.[id]) || [0, 0],
        v = v0 + gn[0],
        h = Math.max(0, Math.min(1, v / max)).toFixed(3);
      return `<div class="lane ${E.sala.ph === "q" && E.sala.got?.includes(id) ? "lista" : ""} ${p.out ? "out" : ""} ${id === E.myPeer ? "me" : ""}" data-l="${esc(id)}" data-p="${h}" data-at="${gn[1]}" style="--p:${h};--c:${colorOf(id)}"><div class="ln"><b>${teamsOn() && p.tm != null ? `<i class="tdot" style="--c:${EQUIPOS[p.tm].c}"></i>` : ""}${id === E.myPeer ? "Tú" : esc(p.n)}</b>${p.out ? "<small>Fuera</small>" : E.sala.mode === "crono" ? "" : motors(p.m, E.sala.set.mot)}${p.off ? '<small class="off">sin conexión</small>' : ""}</div>
    <div class="rd"><i class="dn" style="width:calc(${h}*(100% - var(--bw) - 6px) + 3px + var(--bw)/2)"></i><div class="lr">${pin.has(id) ? '<span class="psss">¡PSSS!</span>' : ""}${guaguaDe(id, { fly: v > 0 && !p.out && !hid, dead: p.out, pinch: pin.has(id), fog: hid })}</div></div><span class="alt" ${gn[0] ? `data-cnt="${v}" data-from="${v0}" data-at="${gn[1]}" data-u=" m"` : ""}>${hid ? "¿? m" : v + " m"}</span></div>`;
    })
    .join("")}</div></div>`;
}
export const modB = () => {
  const e = E.sala.mod && evtOf(E.sala.mod);
  return e ? `<p class="modb">${sg(E.sala.mod)}<span><b>${e.t}</b>. ${e.d}</span></p>` : "";
};
export function vistaSorpresa() {
  const v = E.sala.evt,
    e = evtOf(v.id),
    cr = v.kind === "cr";
  const who = v.who.length
    ? `<p class="ev gold">${v.who.length > 1 ? "Les toca a" : "Le toca a"} <b>${v.who.map((id: string) => esc(id === E.myPeer ? "ti" : pname(id))).join(", ")}</b></p>`
    : "";
  return `<div class="game"><div class="qbox evt"><div class="evp">${evScene(v)}</div><p class="kick">Sorpresa en la carretera</p><h2 class="q">${e.t}</h2><p class="evd">${e.d}</p>${who}
  ${rxBar()}<p class="note">Pregunta ${E.sala.qn} en <span data-st="${v.nx - 6000}" data-en="${v.nx}"></span> s</p></div>${track(cr ? Math.max(300, ...E.sala.ord.map((id) => E.sala.pl[id].qs + 60)) : E.sala.set.ron * 100, (p) => p.qs)}</div>`;
}
export function vistaPregunta() {
  const q = E.sala.q,
    t = hostNow(),
    me = jugador(E.myPeer),
    k = E.sala.qn + "-" + q.r,
    open = t >= q.st;
  E.shownKey = k + (open ? "o" : "p");
  const dots = Array.from(
    { length: q.R },
    (_, i) => `<i class="${i + 1 < q.r ? "done" : i + 1 === q.r ? "cur" : ""}"></i>`,
  ).join("");
  const sent = myAns[k];
  let inp = "";
  if (!open)
    inp = `<div class="peek"><span data-st="${q.st - 3000}" data-en="${q.st}">3</span><small>Lee bien la pregunta…</small></div>`;
  else if (!me || me.out)
    inp = `<p class="note">${me ? "Estás fuera: miras cómo acaba la carrera." : E.isHost && E.sala.tv ? "¡Contestad desde el móvil!" : "Mirando la carrera."}</p>`;
  else if (sent !== undefined || E.sala.got.includes(E.myPeer))
    inp = `<p class="sent">Respuesta enviada${sent ? ": <b>" + esc(sent) + "</b>" + notaCorreccion(sent) : ""}. Esperando a los demás…</p>`;
  else
    inp = `<form id="af" class="ansrow"><input id="ans" data-k="${k}" maxlength="40" autocomplete="off" placeholder="Tu respuesta"><button class="pri">Enviar</button></form><p id="fb" class="fbh" aria-live="polite"></p>`;
  const al = alive(),
    srt = [...al].sort((a, b) => E.sala.pl[a].qs - E.sala.pl[b].qs),
    low =
      me &&
      !me.out &&
      q.r === q.R &&
      al.length > 1 &&
      open &&
      srt[0] === E.myPeer &&
      E.sala.pl[srt[1]].qs > me.qs;
  return `<div class="game"><div class="qbox">
    <p class="meta">Pregunta ${E.sala.qn}, ronda ${q.r} de ${q.R} <span class="dots">${dots}</span></p>
    <h2 class="q">${esc(E.sala.qt)}</h2>${modB()}
    ${open ? `<div class="bar" data-st="${q.st}" data-en="${q.en}"><b></b></div><p class="secs"><span data-st="${q.st}" data-en="${q.en}"></span> s</p>` : ""}
    ${inp}${q.r > 1 && E.sala.used?.length ? `<div class="usedq"><p class="lbl">Ya han salido, no valen</p><div class="said">${E.sala.used.map((u) => `<span class="chip used">${esc(u[1])}</span>`).join("")}</div></div>` : ""}${low ? `<p class="warn">${q.R > 1 ? "<b>Última ronda y vas abajo.</b> Si no subes, pinchas una rueda." : "<b>Vas el último.</b>"}</p>` : ""}
    <p class="got">${E.sala.ord
      .filter((id) => !E.sala.pl[id].out)
      .map(
        (id) =>
          `<span class="${E.sala.got.includes(id) ? "ok" : ""}">${esc(id === E.myPeer ? "Tú" : E.sala.pl[id].n)}</span>`,
      )
      .join("")}</p>
  </div>${track(E.sala.q.R * 100, (p) => p.qs)}</div>`;
}
export const evHtml = (ev: Suceso[]) =>
  ev
    .map(([id, t, n]) => {
      if (t === "guess") {
        const w = esc(id === E.myPeer ? "Tú" : pname(id));
        return `<p class="ev gold"><b>${w}</b> ${id === E.myPeer ? "aciertas" : "acierta"} ${n} de quién lo dijo: +${15 * n} m.</p>`;
      }
      const w = esc(id === E.myPeer ? "Tú" : pname(id));
      return t === "tie"
        ? `<p class="ev">Empate abajo: nadie ${E.sala.mode === "crono" ? "queda fuera" : "pincha"}.</p>`
        : t === "luna"
          ? `<p class="ev gold"><b>${w}</b>: ${LISTAS[E.sala.qt] ? "respuesta " + T5() + " que nadie más ha dicho" : "única respuesta que nadie más ha dicho"}, gana una rueda.</p>`
          : t === "out"
            ? `<p class="ev bad"><b>${w}</b> ${E.sala.mode === "crono" ? (id === E.myPeer ? "eres quien menos ha subido" : "es quien menos ha subido") : "se queda sin ruedas"}. Fuera.</p>`
            : `<p class="ev bad"><b>${w}</b> pincha una rueda.</p>`;
    })
    .join("");
export function vistaRevelado() {
  const r = E.sala.rev,
    me = jugador(E.myPeer),
    canVote = me && !me.out,
    need = Math.floor((alive().length - 1) / 2) + 1;
  return `<div class="game rev ${r.list.length > 5 ? "mucho" : ""}"><div class="qbox">
    <p class="meta">${r.last ? "Fin de la pregunta" : "Respuestas"}, ronda ${E.sala.q.r} de ${E.sala.q.R}</p><h2 class="q">${esc(E.sala.qt)}</h2>
    ${r.anon ? `<p class="warn"><b>¿Quién lo dijo?</b> Elige de quién crees que es cada respuesta. Cada acierto, +15 m.${me && !me.out ? ` Llevas ${Object.values(r.g?.[E.myPeer] || {}).filter(Boolean).length} de ${r.list.filter((x) => x[1] && x[0] !== E.myPeer).length}.` : ""}</p>` : ""}
    ${LISTAS[E.sala.qt] ? "" : `<p class="note">Esta pregunta es vuestra y no tiene lista: si alguna no cumple, votad «No vale». Con ${need} ${need === 1 ? "voto" : "votos"} se anula.</p>`}
    <div class="rl ${r.anon ? "anon" : ""}">${r.list
      .map(([id, a, k, pts, solo, v, ok, rep, bonus, tc, lt, dd, pv], ix) => {
        const t = tc,
          mine = (r.votes[id] || []).includes(E.myPeer);
        const whoC =
          r.anon && id !== E.myPeer
            ? canVote && a
              ? `<select class="guess" data-guess="${esc(id)}" aria-label="¿Quién lo dijo?"><option value="">¿Quién?</option>${alive()
                  .filter((o) => o !== E.myPeer)
                  .map(
                    (o) =>
                      `<option value="${esc(o)}" ${(r.g?.[E.myPeer] || {})[id] === o ? "selected" : ""}>${esc(pname(o))}</option>`,
                  )
                  .join("")}</select>`
              : "¿?"
            : esc(id === E.myPeer ? "Tú" : pname(id));
        return `<div class="ri rv ${id === E.myPeer ? "me" : ""} ${tc === 5 && ok && !rep ? "top5" : ""}" style="--at:${Math.round(revAt(r, ix) - hostNow())}ms"><span class="who">${whoC}</span><span class="a">${a ? esc(a) : "<i>Sin respuesta</i>"}${ok && LISTAS[E.sala.qt] && E.sala.qst && E.sala.qst.t >= 10 ? `<small class="pct">${E.sala.qst.a[k] || 0 ? Math.round((100 * (E.sala.qst.a[k] || 0)) / E.sala.qst.t) + " % de las veces" : "nadie la había dicho"}</small>` : ""}</span><span class="tier" style="--c:${t ? NIVELES[t].c : "#d4dde8"}">${t ? NIVELES[t].n : rep ? "Ya había salido" : pv ? "A votación" : a ? "No vale" : "—"}${solo && ok ? ", solo tuya" : ""}${ok && dd > 1 && LISTAS[E.sala.qt] ? `, ${dd} iguales` : ""}</span><b class="pts" ${pts ? `data-cnt="${pts}" data-from="0" data-at="${revAt(r, ix)}"` : ""}>+${pts}</b>
      ${pv && !rep ? `<span class="pv">${canVote && id !== E.myPeer ? `<button class="vote yes ${mine ? "on" : ""}" data-vote="${esc(id)}">Vale</button>` : ""}<span>${v} de ${need} ${need === 1 ? "voto" : "votos"}</span></span>` : a && !rep && canVote && id !== E.myPeer && !LISTAS[E.sala.qt] ? `<button class="vote ${mine ? "on" : ""}" data-vote="${esc(id)}">No vale${v ? " · " + v : ""}</button>` : v ? `<span class="vc">${v} ${v === 1 ? "voto" : "votos"} en contra</span>` : ""}</div>`;
      })
      .join("")}</div>
    ${rxBar()}<p class="note">${r.last ? "Resultado de la pregunta en" : "Siguiente ronda en"} <span data-st="${r.nx - r.dur}" data-en="${r.nx}"></span> s${E.isHost ? `. <button class="link" id="nx">Seguir ya</button>` : ""}</p>
  </div>${track(E.sala.q.R * 100, (p) => p.qs, r.anon ? null : Object.fromEntries(r.list.map((x, ix) => [x[0], [x[3], revAt(r, ix) + 250]])))}</div>`;
}
export function vistaResultado() {
  const r = E.sala.res;
  return `<div class="game res ${r.rv?.length > 4 ? "mucho" : ""}"><div class="qbox"><p class="meta">Fin de la pregunta ${E.sala.qn}</p><h2 class="q">${esc(E.sala.qt)}</h2>${r.rv ? `<p class="lbl">Quién lo dijo</p><div class="rl">${r.rv.map(([o, a, ok], i) => `<div class="ri" style="--i:${i}"><span class="who">${esc(o === E.myPeer ? "Tú" : pname(o))}</span><span class="a">${esc(a)}</span><span class="note">${ok.length ? "Acertaron: " + ok.map((v) => esc(v === E.myPeer ? "tú" : pname(v))).join(", ") : "Nadie acertó"}</span><span></span></div>`).join("")}</div>` : ""}${evHtml(r.ev)}
  ${rxBar()}<p class="note">${r.over ? "Fin de la carrera" : "Siguiente pregunta"} en <span data-st="${r.nx - (r.rv ? 9000 : 6000)}" data-en="${r.nx}"></span> s</p></div>${track(E.sala.q.R * 100, (p) => p.qs)}</div>`;
}
