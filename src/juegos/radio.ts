import type { Bulo, Id, Mapa, Mensaje, OpcionRadio, PrivadoRadio, Radio } from "../tipos";
import BULOS from "../datos/bulos.json";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { alAzar, shuffle } from "../util";
import { MOTORES, base, limpio, reloj, sinReloj, suma } from "./base";
import { parecidas } from "./texto";

/* Radio Macuto: un dato con un hueco; cada uno se inventa un bulo y hay que dar con la verdad */
const J = () => E.sala.jg as Radio;
const LISTA = BULOS as Bulo[];
const secreto = {
  bulo: null as Bulo | null,
  mias: {} as Mapa<string>,
  aviso: {} as Mapa<boolean>,
  votos: {} as Mapa<number>,
  ops: [] as OpcionRadio[],
};
/* en la votación todas se ven igual: en mayúsculas, sin tildes, sin artículo delante ni puntos.
   Así la verdadera no se distingue por cómo está escrita */
export const cartel = (s: string) =>
  s
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u0302\u0304-\u036f]/g, "")
    .replace(/(^|[^N])\u0303/g, "$1")
    .normalize("NFC")
    .replace(/[^A-Z0-9Ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(EL|LA|LOS|LAS|UN|UNA|UNOS|UNAS|AL|A) (?=\S)/, "");
/* si se pide un año o un número, solo valen cifras; si no, lo que haya escrito */
export function valeBulo(pide: string, v: string): string {
  if (pide !== "un año" && pide !== "un número") return cartel(v) ? v : "";
  const n = v.replace(/[.\s]/g, "");
  return (pide === "un año" ? /^[12]\d{3}$/ : /^\d{1,5}$/).test(n) ? String(+n) : "";
}
/* las que ya han salido en esta sesión, para no repetir al jugar otra */
const usadas = new Set<string>();
export const esVerdad = (b: Bulo, v: string) => [b.v, ...b.a].some((x) => parecidas(x, v));

function pregunta() {
  let L = LISTA.filter((b) => !usadas.has(b.q));
  if (!L.length) {
    usadas.clear();
    L = LISTA;
  }
  secreto.bulo = alAzar(L);
  usadas.add(secreto.bulo.q);
  secreto.mias = {};
  secreto.aviso = {};
  secreto.votos = {};
  secreto.ops = [];
  Object.assign(J(), {
    f: "escribe",
    qn: J().qn + 1,
    q: secreto.bulo.q,
    pide: secreto.bulo.p,
    listos: [],
    ops: [],
    res: undefined,
    delta: {},
  });
  reloj(75);
}
function aVotar() {
  const ops: OpcionRadio[] = [{ t: secreto.bulo.v, v: true, de: [] }];
  E.sala.ord.forEach((id) => {
    const t = secreto.mias[id];
    if (!t) return;
    // dos que han pensado lo mismo comparten la opción
    const o = ops.find((x) => !x.v && parecidas(x.t, t));
    if (o) o.de.push(id);
    else ops.push({ t, v: false, de: [id] });
  });
  // la casa añade alguna suya, para que no se acierte por descarte
  const quiero = Math.min(8, Math.max(5, ops.length + 1));
  for (const t of shuffle(secreto.bulo.m))
    if (ops.length < quiero && !ops.some((x) => parecidas(x.t, t))) ops.push({ t, v: false, de: [] });
  secreto.ops = shuffle(ops);
  Object.assign(J(), { f: "vota", listos: [], ops: secreto.ops.map((o) => cartel(o.t)) });
  reloj(45);
}
function resuelve() {
  const caen = (i: number) => E.sala.ord.filter((id) => secreto.votos[id] === i);
  J().delta = {};
  J().res = secreto.ops.map((o, i) => ({ ...o, caen: caen(i) }));
  J().res.forEach((o) => {
    o.caen.forEach((id) => o.v && suma(id, 2));
    if (!o.v) o.de.forEach((id) => suma(id, o.caen.filter((x) => x !== id).length));
  });
  J().f = "res";
  sinReloj();
}
function comprueba() {
  if (!E.sala.ord.every((id) => J().listos.includes(id))) return;
  if (J().f === "escribe") aVotar();
  else if (J().f === "vota") resuelve();
}

MOTORES.radio = {
  empieza() {
    E.sala.jg = { ...base("escribe"), qn: 0, N: +E.sala.set.rn || 7, q: "", pide: "", ops: [] } as Radio;
    pregunta();
  },
  olvida() {
    secreto.bulo = null;
    secreto.mias = {};
    secreto.aviso = {};
    secreto.votos = {};
    secreto.ops = [];
  },
  acabada: () => J().f === "fin",
  act(id: Id, d: Mensaje) {
    const j = J();
    if (d.a === "bulo" && j.f === "escribe" && !j.listos.includes(id)) {
      const v = valeBulo(j.pide, limpio(d.v, 50));
      if (!v) return;
      secreto.aviso[id] = esVerdad(secreto.bulo, v);
      if (!secreto.aviso[id]) {
        secreto.mias[id] = v;
        j.listos.push(id);
        comprueba();
      }
    } else if (d.a === "voto" && j.f === "vota" && !j.listos.includes(id)) {
      const o = secreto.ops[+d.v];
      if (!o || o.de.includes(id)) return;
      secreto.votos[id] = +d.v;
      j.listos.push(id);
      comprueba();
    } else return;
    emitState();
  },
  vence() {
    if (J().f === "escribe") aVotar();
    else if (J().f === "vota") resuelve();
  },
  sigue() {
    if (J().f !== "res") return;
    if (J().qn >= J().N) J().f = "fin";
    else pregunta();
  },
  pendientes: () =>
    J().f === "escribe" || J().f === "vota" ? E.sala.ord.filter((id) => !J().listos.includes(id)) : [],
  sinEllos(fuera) {
    J().listos.push(...fuera);
    comprueba();
  },
  privado(id): PrivadoRadio | null {
    if (!secreto.bulo || !E.sala.pl[id]) return null;
    return {
      mia: secreto.mias[id] || null,
      aviso: !!secreto.aviso[id],
      voto: secreto.votos[id] ?? null,
      no: secreto.ops.findIndex((o) => o.de.includes(id)),
    };
  },
  recupera(rec) {
    const j = J();
    if (j.f === "res") return;
    // la pregunta es pública y la respuesta está en la lista: solo faltan los bulos de cada uno
    secreto.bulo = LISTA.find((b) => b.q === j.q);
    if (!secreto.bulo) return pregunta();
    j.listos = [];
    rec.forEach((x, id) => {
      const t = limpio((x as PrivadoRadio | null)?.mia, 50);
      if (t && !esVerdad(secreto.bulo, t)) secreto.mias[id] = t;
    });
    if (j.f === "vota") return aVotar();
    j.listos = Object.keys(secreto.mias);
    reloj(75);
    comprueba();
  },
};
