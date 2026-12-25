import type { Id, Juego, Mapa, Mensaje, Partida } from "../tipos";
import { E, now } from "../estado";
import { emitState } from "../red/conexion";

/* Lo que tiene que saber hacer cada juego en el navegador que lleva la sala.
   Lo secreto se queda dentro de cada juego: a cada móvil le llega solo lo que devuelve privado() */
export interface Motor {
  empieza(): void;
  act(id: Id, d: Mensaje): void;
  /* se ha acabado el tiempo de la fase (nx) */
  vence(): void;
  /* quien lleva la sala pulsa «seguir» */
  sigue(): void;
  /* a quién se espera, y qué hacer si se ha ido */
  pendientes(): Id[];
  sinEllos(fuera: Id[]): void;
  privado(id: Id): unknown;
  olvida(): void;
  acabada(): boolean;
  /* quién no puede escribir en la charla ahora mismo */
  mudo?(id: Id): boolean;
  /* relevo: con lo que recuerda cada uno, deja la partida lista para seguir */
  recupera(recuerdos: Map<Id, unknown>): void;
}
export const MOTORES: Partial<Record<Juego, Motor>> = {};
export const motor = (): Motor | undefined => (E.sala?.jg ? MOTORES[E.sala.juego] : undefined);

export const base = (f: string): Partida => ({ f, listos: [], pts: {}, delta: {}, st: 0, en: 0, nx: 0 });
/* abre una fase con tiempo; sin límite, hasta que estén todos */
export function reloj(segundos: number) {
  const J = E.sala.jg,
    k = { normal: 1, largo: 2, no: 0 }[E.sala.set.jt] ?? 1;
  J.st = now();
  J.en = k ? J.st + segundos * k * 1000 : 0;
  // un margen para que llegue lo que se estaba enviando
  J.nx = k ? J.en + 2500 : 0;
}
export function sinReloj() {
  Object.assign(E.sala.jg, { st: 0, en: 0, nx: 0 });
}
export function suma(id: Id, n: number) {
  const J = E.sala.jg;
  J.pts[id] = (J.pts[id] || 0) + n;
  J.delta[id] = (J.delta[id] || 0) + n;
}
export const limpio = (v: unknown, n: number) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);

/* ---- lo que comparten todos ---- */
export function empiezaJuego() {
  const m = MOTORES[E.sala.juego];
  m.olvida();
  recuerdos.clear();
  E.sala.charla = [];
  E.sala.ph = "jm";
  m.empieza();
  emitState();
}
export function actJuego(id: Id, d: Mensaje) {
  const m = motor();
  if (!m || E.sala.ph !== "jm" || !E.sala.pl[id]) return;
  if (d.a === "rec") {
    if (E.sala.jg.f !== "recu") return;
    recuerdos.set(id, d.d);
    if (E.sala.ord.every((x) => recuerdos.has(x) || E.sala.pl[x].off)) acabaRelevo();
    return;
  }
  if (E.sala.jg.f !== "recu") m.act(id, d);
}
export function relojJuego(t: number) {
  const J = E.sala?.jg;
  if (!J || !J.nx || t < J.nx) return;
  J.nx = 0;
  if (J.f === "recu") return acabaRelevo();
  motor().vence();
  emitState();
}
const ausentesDe = (m: Motor) => m.pendientes().filter((id) => E.sala.pl[id]?.off);
export const ausentesJuego = () => (motor() && E.sala.jg.f !== "recu" ? ausentesDe(motor()) : []);
export function sigueSinAusentesJuego() {
  const a = ausentesJuego();
  if (a.length) motor().sinEllos(a);
  emitState();
}

/* ---- relevo del anfitrión ---- */
const recuerdos = new Map<Id, unknown>();
export function empiezaRelevo(mio: unknown) {
  const J = E.sala.jg;
  if (motor().acabada() && J.f !== "recu") return;
  recuerdos.clear();
  if (J.f !== "recu") J.antes = J.f;
  J.f = "recu";
  sinReloj();
  J.nx = now() + 12000;
  if (E.sala.pl[E.myPeer]) recuerdos.set(E.myPeer, mio);
}
function acabaRelevo() {
  const J = E.sala.jg;
  J.f = J.antes;
  J.antes = undefined;
  J.nx = 0;
  motor().olvida();
  motor().recupera(new Map(recuerdos));
  recuerdos.clear();
  emitState();
}
export const ordenPuntos = (pts: Mapa<number>) =>
  E.sala.ord.slice().sort((a, b) => (pts[b] || 0) - (pts[a] || 0));
