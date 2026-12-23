import type { Id, RespuestaCrono, Suceso } from "../tipos";
import { NIVELES } from "../rutas/niveles";
import { norm } from "../util";
import { E, alive, anfi, now } from "../estado";
import { emitState } from "../red/conexion";
import { checkOver, eliminate, nextQ, stat } from "./partida";
import { lookup, qStat, recStat, saveStats } from "../respuestas/listas";
import { aplicaSorpresa, maybeEvt } from "./carrera";
import { METROS_PAPA } from "./papa";

/* contrarreloj */
export function startCR() {
  E.sala.qn = (E.sala.qn || 0) + 1;
  E.sala.qt = nextQ();
  E.sala.qst = qStat(E.sala.qt);
  E.sala.ord.forEach((id) => {
    E.sala.pl[id].qs = 0;
    E.sala.pl[id].cn = 0;
  });
  anfi.cra = {};
  if (maybeEvt("cr")) return;
  beginCR();
}
export function beginCR() {
  const t = now();
  E.sala.ph = "cr";
  E.sala.cr = {
    st: t + 3000,
    en: t + 3000 + ((E.sala.set.tcr || 25) - (E.sala.mod === "cola" ? 5 : 0)) * 1000,
  };
  emitState();
}
export function crAnswer(id: string, text: string) {
  if (E.sala.ph !== "cr" || !E.sala.pl[id] || E.sala.pl[id].out) return;
  const t = now();
  if (t < E.sala.cr.st - 500 || t > E.sala.cr.en + 400) return;
  const a = String(text).trim().slice(0, 40);
  if (!a) return;
  const L = lookup(E.sala.qt, a);
  if (L && !L.t) return;
  const key = L ? L.k : norm(a);
  if (!key) return;
  const mine = (anfi.cra[id] ??= []);
  if (mine.some((x) => x[3] === key)) return;
  const tc = L ? L.t : 0,
    pts = aplicaSorpresa(L ? NIVELES[L.t].p : METROS_PAPA, tc);
  if (L && tc) recStat(E.sala.qt, key);
  mine.push([a, tc, pts, key]);
  const p = E.sala.pl[id];
  p.qs += pts;
  p.tot += pts;
  p.cn++;
  stat(id, a, tc, pts);
  emitState();
}
export function endCR() {
  if (E.sala.ph !== "cr") return;
  saveStats();
  const ids = alive(),
    ev: Suceso[] = [];
  ids.forEach((id) => {
    if (!E.sala.pl[id].cn) stat(id, "", 0, 0);
  });
  const v = ids.map((id) => E.sala.pl[id].qs),
    lo = Math.min(...v);
  const low = ids.filter((id) => E.sala.pl[id].qs === lo);
  if (ids.length > 1 && low.length === 1) {
    E.sala.pl[low[0]].m = 0;
    eliminate(low[0]);
    ev.push([low[0], "out"]);
  } else ev.push([null, "tie"]);
  const list = ids
    .slice()
    .sort((a, b) => E.sala.pl[b].qs - E.sala.pl[a].qs)
    .map((id): [Id, number, RespuestaCrono[]] => [
      id,
      E.sala.pl[id].qs,
      (anfi.cra[id] || []).map((x) => [x[0], x[1], x[2]]),
    ]);
  E.sala.ph = "crr";
  E.sala.crr = { list, ev, over: checkOver(), nx: now() + 11000 };
  emitState();
}
