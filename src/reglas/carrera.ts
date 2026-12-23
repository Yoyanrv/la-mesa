import type { Id, Mapa, Revelada, Revelado, Sorpresa, Suceso } from "../tipos";
import { NIVELES } from "../rutas/niveles";
import { norm } from "../util";
import { T1, T5 } from "../rutas/rutas";
import { E, alive, anfi, now } from "../estado";
import { emitState } from "../red/conexion";
import { checkOver, eliminate, maxRuedas, nextQ, stat } from "./partida";
import { LISTAS, lookup, modoRepetidas, qStat, recStat, saveStats } from "../respuestas/listas";
import { learn } from "../respuestas/wikipedia";

export function aplicaSorpresa(p: number, tc: number) {
  if (!p) return 0;
  if (E.sala.mod === "pino" && tc === 5) p *= 2;
  if (E.sala.mod === "llena" && tc === 1) p = 0;
  if (E.sala.mod === "brisa") p += 10;
  return p;
}
export const ptsFor = (k: number, n: number) =>
  k === 1 ? 100 : Math.max(10, Math.round(10 + (90 * (n - k)) / Math.max(1, n - 1)));
export const tierOf = (p: number) =>
  p <= 0 ? 0 : p >= 100 ? 5 : p >= 80 ? 4 : p >= 55 ? 3 : p >= 30 ? 2 : 1;
export function startQ() {
  E.sala.qn = (E.sala.qn || 0) + 1;
  E.sala.qt = nextQ();
  E.sala.used = [];
  E.sala.qst = qStat(E.sala.qt);
  E.sala.ord.forEach((id) => (E.sala.pl[id].qs = 0));
  anfi.mine = {};
  if (maybeEvt("q")) return;
  startRound(1);
}
export function startRound(r: number) {
  anfi.answers = {};
  const t = now();
  E.sala.ph = "q";
  E.sala.q = {
    r,
    R: E.sala.set.ron,
    st: t + 3000,
    en: t + 3000 + (E.sala.set.time - (E.sala.mod === "cola" ? 5 : 0)) * 1000,
  };
  E.sala.got = [];
  emitState();
}
export function score() {
  const r = E.sala.rev,
    ids = alive(),
    n = ids.length,
    cnt: Mapa<number> = {},
    hasList = !!LISTAS[E.sala.qt];
  const need = () => Math.floor((n - 1) / 2) + 1;
  r.list.forEach((x) => {
    const [id, a] = x;
    x[5] = (r.votes[id] || []).length;
    if (x[12]) {
      x[10] = x[5] >= need() ? 3 : 0;
      x[6] = !!a && !x[7] && !!x[10];
    } else x[6] = !!a && !x[7] && x[5] < need();
    if (x[6]) cnt[x[2]] = (cnt[x[2]] || 0) + 1;
  });
  r.list.forEach((x) => {
    if (!x[6]) {
      x[3] = 0;
      x[4] = false;
      x[9] = 0;
      x[11] = 0;
      return;
    }
    const c = cnt[x[2]] || 1;
    x[11] = c;
    if (hasList) {
      x[9] = x[10] || 0;
      let b = x[10] ? NIVELES[x[10]].p : 0;
      if (c > 1 && modoRepetidas() === "rep") b = Math.round(b / c);
      if (c > 1 && modoRepetidas() === "cero") b = 0;
      x[3] = aplicaSorpresa(b, x[10]);
      x[4] = x[10] === 5 && c === 1;
      if (!x[10]) {
        x[6] = false;
      }
    } else {
      const b = ptsFor(c, n);
      x[9] = tierOf(b);
      x[3] = aplicaSorpresa(b, x[9]);
      x[4] = c === 1;
    }
  });
  const solos = r.list.filter((x) => x[4]);
  r.list.forEach((x) => (x[8] = x[4] && (hasList || (solos.length === 1 && n > 2))));
  r.list.sort((a, b) => b[3] - a[3]);
}
/* cada respuesta sale cuando le toca, de la más común (abajo) a la más rara (arriba) */
export const revT = (n: number, anon: boolean) => (anon ? 160 : Math.min(750, 4400 / n));
export const revAt = (r: Revelado, ix: number) =>
  r.nx - r.dur + 350 + (r.list.length - 1 - ix) * revT(r.list.length, r.anon);
export function endRound() {
  if (E.sala.ph !== "q") return;
  const last = E.sala.q.r === E.sala.q.R,
    ids = alive();
  const used = new Set((E.sala.used || []).map((u) => u[0]));
  const list = ids.map((id): Revelada => {
    const a = anfi.answers[id] || "",
      L = a ? lookup(E.sala.qt, a) : null,
      k = a ? (L && L.t ? L.k : norm(a)) : "",
      rep = !!k && (used.has(k) || (anfi.mine[id] || []).includes(k));
    const pv = !!a && !!L && !L.t && anfi.pv?.[id] === E.sala.qn + "-" + E.sala.q.r;
    return [id, a, k, 0, false, 0, false, rep, false, 0, L ? L.t : 0, 0, pv];
  });
  const anon = E.sala.set.quien === "si" && ids.length >= 3 && list.filter((x) => x[1]).length >= 2,
    dur = anon
      ? 24000
      : (list.some((x) => x[12]) ? 5000 : 0) +
        (E.sala.set.ron > 1 && !last ? 8000 : 10000) +
        revT(ids.length, false) * ids.length;
  E.sala.ph = "rev";
  E.sala.rev = { last, list, votes: {}, anon, g: {}, nx: now() + dur, dur };
  score();
  emitState();
}
export function finish() {
  const r = E.sala.rev;
  score();
  const ev: Suceso[] = [];
  r.list.forEach((x) => {
    if (x[12] && x[6]) learn(E.sala.qt, x[1], 3);
  });
  E.sala.used ??= [];
  r.list.forEach((x) => {
    if (x[6] && x[2] && !E.sala.used.some((u) => u[0] === x[2])) E.sala.used.push([x[2], x[1]]);
    if (x[6] && x[10]) recStat(E.sala.qt, x[2]);
  });
  saveStats();
  if (r.anon) {
    const own: Mapa<string> = {};
    r.list.forEach((x) => {
      if (x[1]) own[x[0]] = x[1];
    });
    r.rv = Object.keys(own).map((o) => [o, own[o], Object.keys(r.g).filter((v) => r.g[v][o] === o)]);
    Object.keys(r.g).forEach((v) => {
      const p = E.sala.pl[v];
      if (!p || p.out) return;
      const n = Object.keys(r.g[v]).filter((o) => r.g[v][o] === o && own[o]).length;
      if (n) {
        p.qs += 15 * n;
        p.tot += 15 * n;
        ev.push([v, "guess", n]);
      }
    });
  }
  r.list.forEach((x) => {
    const p = E.sala.pl[x[0]];
    stat(x[0], x[6] ? x[1] : "", x[10] || tierOf(x[3]), x[3]);
    p.qs += x[3];
    p.tot += x[3];
    if (x[1]) (anfi.mine[x[0]] ??= []).push(x[2]);
    if (x[8] && p.m < maxRuedas()) {
      p.m++;
      ev.push([x[0], "luna"]);
    }
  });
  if (r.last) {
    const a = alive().sort((x, y) => E.sala.pl[x].qs - E.sala.pl[y].qs),
      k = a.length <= 3 ? 1 : 2;
    if (a.length > 1 && E.sala.pl[a[0]].qs !== E.sala.pl[a[a.length - 1]].qs) {
      const th = E.sala.pl[a[k - 1]].qs;
      let L = a.filter((id) => E.sala.pl[id].qs <= th);
      if (L.length > k) L = a.filter((id) => E.sala.pl[id].qs < th);
      if (L.length >= a.length) L = [];
      L.forEach((id) => {
        E.sala.pl[id].m--;
        if (E.sala.pl[id].m <= 0) {
          E.sala.pl[id].m = 0;
          eliminate(id);
          ev.push([id, "out"]);
        } else ev.push([id, "motor"]);
      });
      if (!L.length) ev.push([null, "tie"]);
    } else ev.push([null, "tie"]);
  }
  const over = r.last && checkOver();
  if (ev.length || r.rv) {
    E.sala.ph = "res";
    E.sala.res = { ev, over, last: r.last, rv: r.rv || null, nx: now() + (r.rv ? 9000 : 6000) };
    emitState();
  } else advance2(over, r.last);
}
export function advance2(over: boolean, last: boolean) {
  if (over) {
    E.sala.ph = "over";
    return emitState();
  }
  if (last) startQ();
  else startRound(E.sala.q.r + 1);
}
/* sorpresas en la carretera */
export const SORPRESAS: { id: Sorpresa; e: string; t: string; d: string | (() => string) }[] = [
  {
    id: "chorizo",
    e: "🌭",
    t: "Parada en Teror a por chorizo",
    d: "Quien va más abajo empieza esta pregunta con 30 m de ventaja.",
  },
  {
    id: "curva",
    e: "🌀",
    t: "Curvas de Tejeda",
    d: "Quien va más arriba se marea y empieza esta pregunta con 20 m menos.",
  },
  { id: "taller", e: "🔧", t: "Taller en Valleseco", d: "Quien tiene menos ruedas recupera una." },
  {
    id: "pino",
    e: "🎉",
    t: "Fiesta del Pino",
    d: () => `En esta pregunta, las respuestas ${T5()} valen el doble.`,
  },
  { id: "llena", e: "🧍", t: "Guagua llena", d: () => `En esta pregunta, las respuestas ${T1()} no suman.` },
  { id: "brisa", e: "🌬️", t: "Alisios a favor", d: "En esta pregunta, cada respuesta válida sube 10 m más." },
  { id: "cola", e: "🚦", t: "Atasco en la GC-1", d: "Esta pregunta va con 5 segundos menos." },
  {
    id: "calima",
    e: "🌫️",
    t: "Calima",
    d: "En esta pregunta no se ve a qué altura van los demás hasta el final.",
  },
];
export const evtOf = (id: string) => {
  const b = SORPRESAS.find((e) => e.id === id);
  if (!b) return null;
  const o = E.ruta.ev[id];
  return { id, e: o ? o[0] : b.e, t: o ? o[1] : b.t, d: typeof b.d === "function" ? b.d() : b.d };
};
export function maybeEvt(kind: "q" | "cr") {
  E.sala.mod = null;
  E.sala.evt = null;
  if (E.sala.set.sor === "no" || E.sala.qn < 2 || Math.random() > 0.45) return false;
  const a = alive(),
    tots = a.map((id) => E.sala.pl[id].tot),
    ms = a.map((id) => E.sala.pl[id].m),
    dif = (x: number[]) => Math.min(...x) !== Math.max(...x);
  const ok = SORPRESAS.filter((e) => (e.id !== "chorizo" && e.id !== "curva") || dif(tots))
    .filter((e) => e.id !== "taller" || (kind !== "cr" && dif(ms) && Math.min(...ms) < maxRuedas()))
    .filter((e) => e.id !== "cola" || (kind === "cr" ? E.sala.set.tcr || 25 : E.sala.set.time) > 10);
  if (!ok.length) return false;
  const e = ok[(Math.random() * ok.length) | 0];
  let who: Id[] = [];
  if (e.id === "chorizo") {
    const m = Math.min(...tots);
    who = a.filter((id) => E.sala.pl[id].tot === m);
    who.forEach((id) => (E.sala.pl[id].qs += 30));
  }
  if (e.id === "curva") {
    const m = Math.max(...tots);
    who = a.filter((id) => E.sala.pl[id].tot === m);
    who.forEach((id) => (E.sala.pl[id].qs -= 20));
  }
  if (e.id === "taller") {
    const m = Math.min(...ms);
    who = a.filter((id) => E.sala.pl[id].m === m);
    who.forEach((id) => E.sala.pl[id].m++);
  }
  E.sala.mod = e.id;
  E.sala.evt = { id: e.id, who, kind, nx: now() + 6000 };
  E.sala.ph = "evt";
  emitState();
  return true;
}
