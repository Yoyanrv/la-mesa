import type { Casilla, Id, Mapa, Mensaje, PrivadoSilbo, Silbo } from "../tipos";
import PALABRAS from "../datos/palabras.json";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { shuffle } from "../util";
import { MOTORES, base, limpio, reloj, sinReloj } from "./base";
import { raiz } from "./texto";

/* El Silbo: dos bandos a cada lado del barranco. Quien silba da una palabra y un número */
const J = () => E.sala.jg as Silbo;
export const NEUTRA = 2;
export const BARRANCO = 3;
const secreto = { clave: [] as Casilla[] };
const sueltas = Object.values(PALABRAS as Mapa<string[]>)
  .flat()
  .filter((x) => !/[ -]/.test(x));
const usadas = new Set<string>();

export const bando = (id: Id) => J().tm[id];
export const delBando = (t: number) => E.sala.ord.filter((id) => J().tm[id] === t);
export const listos = () => [0, 1].every((t) => delBando(t).length >= 2 && !!J().sil[t]);
function ajustaSilbador(t: number) {
  if (bando(J().sil[t]) !== t) J().sil[t] = delBando(t)[0] || null;
}
function tablero() {
  let L = sueltas.filter((x) => !usadas.has(x));
  if (L.length < 25) {
    usadas.clear();
    L = sueltas;
  }
  const pal = shuffle(L).slice(0, 25),
    t = Math.random() < 0.5 ? 0 : 1;
  pal.forEach((x) => usadas.add(x));
  secreto.clave = shuffle<Casilla>([
    ...Array(9).fill(t),
    ...Array(8).fill(1 - t),
    ...Array(7).fill(NEUTRA),
    BARRANCO,
  ]);
  const q = [8, 8];
  q[t] = 9;
  Object.assign(J(), { f: "pista", pal, ver: Array(25).fill(null), turno: t, quedan: q, hist: [], sel: {} });
  reloj(120);
}
function cambiaTurno() {
  Object.assign(J(), { f: "pista", turno: 1 - J().turno, pista: undefined, tiros: 0, sel: {} });
  reloj(120);
}
function acaba(gana: number, motivo: Silbo["motivo"]) {
  Object.assign(J(), { f: "fin", gana, motivo, clave: secreto.clave.slice(), sel: {} });
  sinReloj();
}
/* por qué no vale una pista; vacío si vale */
export function pegaPista(j: Silbo, v: string) {
  if (!v) return "Escribe una palabra.";
  if (/\s/.test(v)) return "Tiene que ser una sola palabra.";
  const r = raiz(v);
  if (j.pal.some((p, i) => j.ver[i] == null && (raiz(p) === r || (r.length > 3 && raiz(p).includes(r)))))
    return "Esa palabra está en el tablero.";
  return "";
}

MOTORES.silbo = {
  empieza() {
    const tm: Mapa<number> = {};
    shuffle(E.sala.ord).forEach((id, i) => (tm[id] = i % 2));
    E.sala.jg = {
      ...base("equipos"),
      tm,
      sil: [null, null],
      pal: [],
      ver: [],
      turno: 0,
      tiros: 0,
      quedan: [0, 0],
      hist: [],
      sel: {},
    } as Silbo;
    ajustaSilbador(0);
    ajustaSilbador(1);
  },
  olvida() {
    secreto.clave = [];
  },
  acabada: () => J().f === "fin",
  act(id: Id, d: Mensaje) {
    const j = J(),
      t = j.tm[id];
    if (d.a === "bando" && j.f === "equipos") {
      j.tm[id] = 1 - t;
      ajustaSilbador(0);
      ajustaSilbador(1);
    } else if (d.a === "silbo" && j.f === "equipos") j.sil[t] = id;
    else if (d.a === "pista" && j.f === "pista" && j.sil[j.turno] === id) {
      const v = limpio(d.v, 22),
        n = Math.max(1, Math.min(9, Number(d.n) | 0));
      if (pegaPista(j, v)) return;
      j.pista = { p: v, n };
      j.hist.push({ t: j.turno, p: v, n, ok: 0 });
      j.f = "toca";
      j.tiros = n + 1;
      j.sel = {};
      reloj(120);
    } else if (d.a === "toca" && j.f === "toca" && t === j.turno && !j.sil.includes(id)) {
      const i = Number(d.v);
      if (!Number.isInteger(i) || i < 0 || i > 24 || j.ver[i] != null) return;
      // el primer toque señala para que lo vean los demás; el segundo, en la misma, la destapa
      if (j.sel[id] !== i) j.sel[id] = i;
      else destapa(i);
    } else if (d.a === "paso" && j.f === "toca" && t === j.turno && !j.sil.includes(id)) cambiaTurno();
    else return;
    emitState();
  },
  vence() {
    if (J().f === "pista" || J().f === "toca") cambiaTurno();
  },
  sigue() {
    if (J().f === "equipos" && listos()) tablero();
  },
  pendientes() {
    const j = J();
    if (j.f === "pista") return [j.sil[j.turno]];
    if (j.f === "toca") {
      const L = delBando(j.turno).filter((id) => id !== j.sil[j.turno]);
      // mientras quede alguien del bando, puede tocar
      return L.every((id) => E.sala.pl[id].off) ? L : L.filter((id) => !E.sala.pl[id].off);
    }
    return [];
  },
  sinEllos() {
    const j = J(),
      otro = delBando(j.turno).find((id) => !E.sala.pl[id].off);
    // si falta quien silba y quedan al menos dos, silba otra persona
    if (j.f === "pista" && delBando(j.turno).filter((id) => !E.sala.pl[id].off).length > 1)
      j.sil[j.turno] = otro;
    else cambiaTurno();
  },
  privado: (id): PrivadoSilbo | null =>
    secreto.clave.length && J().sil.includes(id) ? { clave: secreto.clave.slice() } : null,
  recupera(rec) {
    const j = J();
    if (j.f === "equipos") return;
    // la clave la tienen quienes silban
    for (const x of rec.values()) {
      const c = (x as PrivadoSilbo | null)?.clave;
      if (
        Array.isArray(c) &&
        c.length === 25 &&
        c.every((k, i) => [0, 1, 2, 3].includes(k) && (j.ver[i] == null || j.ver[i] === k))
      ) {
        secreto.clave = c.slice();
        break;
      }
    }
    if (!secreto.clave.length) {
      // se fue la única persona que la sabía: se reparte otra vez lo que está sin destapar
      const queda: Casilla[] = [
        ...Array(j.quedan[0]).fill(0),
        ...Array(j.quedan[1]).fill(1),
        ...Array(7 - j.ver.filter((v) => v === NEUTRA).length).fill(NEUTRA),
        BARRANCO,
      ];
      const m = shuffle(queda);
      secreto.clave = j.ver.map((v) => v ?? m.pop());
    }
    reloj(120);
  },
};
function destapa(i: number) {
  const j = J(),
    k = secreto.clave[i];
  j.ver[i] = k;
  j.ult = i;
  j.sel = {};
  if (k === BARRANCO) return acaba(1 - j.turno, "barranco");
  if (k === 0 || k === 1) {
    j.quedan[k]--;
    if (!j.quedan[k]) return acaba(k, "todas");
  }
  if (k !== j.turno) return cambiaTurno();
  j.hist[j.hist.length - 1].ok++;
  if (!--j.tiros) cambiaTurno();
}
