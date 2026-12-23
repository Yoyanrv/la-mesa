import type { Ganada, Id, Quemada } from "../tipos";
import { NIVELES } from "../rutas/niveles";
import { norm } from "../util";
import { E, alive, anfi, now } from "../estado";
import { emitState } from "../red/conexion";
import { checkOver, eliminate, maxRuedas, nextQ, stat } from "./partida";
import { LISTAS, lookup, qStat, recStat, saveStats } from "../respuestas/listas";
import { tramoSeguro } from "../vistas/papa";

/* patata */
export const METROS_PAPA = 50;
export function startPQ(holder: Id, boom?: Quemada | null, gain?: Ganada | null) {
  saveStats();
  E.sala.mod = null;
  E.sala.evt = null;
  E.sala.qn = (E.sala.qn || 0) + 1;
  E.sala.qt = nextQ();
  E.sala.qst = qStat(E.sala.qt);
  E.sala.pt = {
    h: holder,
    said: [],
    ex: 0,
    streak: 0,
    msg: "",
    vt: [],
    lost: "",
    boom: boom || null,
    gain: gain || null,
  };
  E.sala.ph = "pt";
  newFuse(3000);
}
export function nextAlive(id: string) {
  const o = E.sala.ord,
    i = o.indexOf(id);
  for (let k = 1; k <= o.length; k++) {
    const n = o[(i + k) % o.length];
    if (!E.sala.pl[n].out) return n;
  }
  return id;
}
export function newFuse(w = 0) {
  const f = E.sala.set.fuse * 1000,
    t = now() + w,
    sur = alive().length <= 3,
    sf = tramoSeguro();
  E.sala.pt.st = t;
  E.sala.pt.en = t + f;
  E.sala.pt.sur = sur;
  anfi.exAt = sur ? t + sf + Math.random() * (f - sf) : t + f;
  emitState();
}
export function patataAnswer(id: string, text: string) {
  const pt = E.sala.pt;
  if (E.sala.ph !== "pt" || id !== pt.h || now() < pt.st - 250) return;
  const a = String(text).trim().slice(0, 40);
  if (!a) return;
  const n = norm(a);
  if (!n) return;
  if (pt.said.some((x) => x[2] === n)) {
    pt.msg = "«" + a + "» ya ha salido";
    return emitState();
  }
  const L = lookup(E.sala.qt, a),
    key = L && L.t ? L.k : n;
  if (L && !L.t) return;
  if (L && pt.said.some((x) => x[2] === key)) {
    pt.msg = "«" + a + "» ya ha salido";
    return emitState();
  }
  const tc = L ? L.t : 0,
    pts = L ? NIVELES[L.t].p : METROS_PAPA;
  const p = E.sala.pl[id];
  p.tot += pts;
  p.carga += pts;
  pt.gain = null;
  pt.msg = "";
  pt.boom = null;
  if (p.carga >= E.sala.set.exm) {
    p.carga -= E.sala.set.exm;
    if (p.m < maxRuedas()) {
      p.m++;
      pt.gain = [id, "carga"];
    }
  }
  if (tc === 5 && p.m < maxRuedas()) {
    p.m++;
    pt.gain = [id, "luna"];
  }
  if (L && tc) recStat(E.sala.qt, key);
  pt.said.push([id, a, key, tc, pts]);
  stat(id, a, tc, pts);
  pt.vt = [];
  pt.streak++;
  pt.h = nextAlive(id);
  if (pt.streak >= 16 || pt.h === pt.lost) return startPQ(pt.h, null, pt.gain);
  newFuse();
}
export function patataVeto(id: string) {
  const pt = E.sala.pt;
  if (E.sala.ph !== "pt" || !pt.said.length) return;
  const last = pt.said[pt.said.length - 1],
    au = last[0];
  if (LISTAS[E.sala.qt] || id === au || !E.sala.pl[id] || E.sala.pl[id].out || pt.vt.includes(id)) return;
  pt.vt.push(id);
  const others = alive().filter((x) => x !== au).length;
  if (pt.vt.length >= Math.floor(others / 2) + 1) {
    pt.said.pop();
    pt.vt = [];
    const p = E.sala.pl[au];
    p.tot = Math.max(0, p.tot - (last[4] || METROS_PAPA));
    p.carga = Math.max(0, p.carga - (last[4] || METROS_PAPA));
    pt.streak = Math.max(0, pt.streak - 1);
    pt.msg = "«" + last[1] + "» no vale: la papa vuelve a " + E.sala.pl[au].n;
    pt.h = au;
    pt.gain = null;
    return newFuse();
  }
  emitState();
}
export function explode() {
  const pt = E.sala.pt,
    id = pt.h,
    p = E.sala.pl[id];
  if (p.st) p.st.x++;
  p.m--;
  let out = false;
  if (p.m <= 0) {
    p.m = 0;
    eliminate(id);
    out = true;
  }
  pt.ex++;
  pt.streak = 0;
  pt.boom = { p: id, out, at: now() };
  pt.vt = [];
  pt.gain = null;
  pt.msg = "";
  if (alive().length <= 1) {
    E.sala.ph = "boom";
    pt.nx = now() + 2800;
    return emitState();
  }
  const nx = nextAlive(id);
  if (pt.ex >= 2) return startPQ(nx, pt.boom);
  pt.lost = out ? "" : id;
  pt.h = nx;
  newFuse(3000);
}
export function afterBoom() {
  if (checkOver()) {
    E.sala.ph = "over";
    return emitState();
  }
  startPQ(nextAlive(E.sala.pt.h));
}
