import type { Id, Mensaje, Pagina, PrivadoRecado, Recado, Trazo } from "../tipos";
import RECADOS from "../datos/recados.json";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { shuffle } from "../util";
import { MOTORES, base, limpio, reloj, sinReloj } from "./base";

/* El Recado: una frase pasa de mano en mano, un rato escrita y otro dibujada */
const J = () => E.sala.jg as Recado;
/* cad[c][p]: página p del recado que empezó el jugador c */
const secreto = { cad: [] as (Pagina | null)[][] };
export const ANCHO = 1000;
export const ALTO = 750;
export const N_TINTAS = 10;
export const GROSORES = [6, 14, 34];
const MAX_NUMEROS = 14000;

/* frase, dibujo, frase… y siempre se acaba en frase */
export const pasosDe = (n: number) => (n % 2 ? n : n - 1);
export const idea = () => RECADOS[(Math.random() * RECADOS.length) | 0];
/* en el paso p, el jugador i tiene el recado del que está p sitios antes */
export const cadenaDe = (i: number, p: number, n: number) => (((i - p) % n) + n) % n;

/* un dibujo llega de fuera: solo se aceptan números dentro del papel */
export function limpiaDibujo(v: unknown): Trazo[] {
  if (!Array.isArray(v)) return [];
  let total = 0;
  const L: Trazo[] = [];
  for (const t of v.slice(0, 600)) {
    if (!t || !Array.isArray(t.p)) continue;
    const p = t.p.slice(0, 4000).map((x: unknown, i: number) => {
      const n = Math.round(Number(x));
      return Math.max(0, Math.min(i % 2 ? ALTO : ANCHO, Number.isFinite(n) ? n : 0));
    });
    if (p.length % 2) p.pop();
    total += p.length;
    if (total > MAX_NUMEROS) break;
    L.push({
      c: Math.max(0, Math.min(N_TINTAS - 1, Number(t.c) | 0)),
      g: Math.max(0, Math.min(GROSORES.length, Number(t.g) | 0)),
      p,
    });
  }
  return L;
}
export function limpiaPagina(x: unknown, k: Pagina["k"], id: Id): Pagina | null {
  const v = (x as Pagina | null)?.v;
  if (k === "t") {
    const t = typeof v === "string" ? limpio(v, 90) : "";
    return t ? { k, id, v: t } : null;
  }
  const d = limpiaDibujo(v);
  return d.length ? { k, id, v: d } : null;
}
const tipo = (p: number): Pagina["k"] => (p % 2 ? "d" : "t");
function paso(p: number) {
  Object.assign(J(), { f: "paso", p, tipo: tipo(p), listos: [] });
  reloj(p % 2 ? 90 : p ? 50 : 60);
}
function avanza() {
  if (J().p + 1 < J().P) return paso(J().p + 1);
  sinReloj();
  Object.assign(J(), { f: "album", listos: [], c: 0 });
  ensena(1);
}
/* solo viajan las páginas que ya se han enseñado de este recado */
function ensena(n: number) {
  // la página de quien no llegó a tiempo cuenta como hoja en blanco
  J().pags = Array.from({ length: n }, (_, i) => secreto.cad[J().c][i] ?? null);
  J().total = J().P;
}
function comprueba() {
  if (E.sala.ord.every((id) => J().listos.includes(id))) avanza();
}

MOTORES.recado = {
  empieza() {
    const n = E.sala.ord.length;
    E.sala.jg = {
      ...base("paso"),
      p: 0,
      P: pasosDe(n),
      tipo: "t",
      orden: shuffle(E.sala.ord),
      c: 0,
      pags: [],
      total: 0,
    } as Recado;
    secreto.cad = E.sala.ord.map((): Pagina[] => []);
    paso(0);
  },
  olvida() {
    secreto.cad = [];
  },
  acabada: () => J().f === "fin",
  act(id: Id, d: Mensaje) {
    const j = J();
    if (d.a !== "pag" || j.f !== "paso" || +d.v !== j.p || j.listos.includes(id)) return;
    const pag = limpiaPagina(d.d, j.tipo, id);
    secreto.cad[cadenaDe(j.orden.indexOf(id), j.p, j.orden.length)][j.p] = pag;
    j.listos.push(id);
    comprueba();
    emitState();
  },
  vence() {
    if (J().f === "paso") avanza();
  },
  sigue() {
    const j = J();
    if (j.f !== "album") return;
    if (j.pags.length < j.P) ensena(j.pags.length + 1);
    else if (j.c + 1 < j.orden.length) {
      j.c++;
      ensena(1);
    } else {
      j.f = "fin";
      j.pags = [];
    }
  },
  pendientes: () => (J().f === "paso" ? E.sala.ord.filter((id) => !J().listos.includes(id)) : []),
  sinEllos(fuera) {
    J().listos.push(...fuera);
    comprueba();
  },
  privado(id): PrivadoRecado | null {
    const j = J(),
      i = j.orden.indexOf(id);
    if (i < 0 || j.f !== "paso" || !secreto.cad.length) return null;
    const c = cadenaDe(i, j.p, j.orden.length);
    return { c, p: j.p, prev: j.p ? secreto.cad[c][j.p - 1] || null : null };
  },
  recupera(rec) {
    const j = J(),
      n = j.orden.length;
    secreto.cad = j.orden.map((): Pagina[] => []);
    // cada móvil guarda lo que ha hecho y lo que le ha llegado: entre todos están casi todas las páginas
    rec.forEach((x) => {
      if (!Array.isArray(x)) return;
      for (const [c, p, pag] of x.slice(0, 40)) {
        if (!(Number.isInteger(c) && c >= 0 && c < n && Number.isInteger(p) && p >= 0 && p < j.P)) continue;
        const autor = j.orden[(c + p) % n];
        secreto.cad[c][p] ||= limpiaPagina(pag, tipo(p), autor);
      }
    });
    if (j.f === "album") return ensena(Math.max(1, j.pags.length));
    if (j.f !== "paso") return;
    j.listos = j.orden.filter((_, i) => secreto.cad[cadenaDe(i, j.p, n)][j.p]);
    reloj(j.p % 2 ? 90 : 60);
    comprueba();
  },
};
