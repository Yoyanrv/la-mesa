import type { Borondon, Id } from "../tipos";
import { shuffle } from "../util";

/* La forma de la isla: 19 hexágonos, 54 cruces y 72 caminos. Se calcula una vez y no cambia nunca */
export interface Cruce {
  x: number;
  y: number;
  hex: number[];
  cam: number[];
  vec: number[];
}
export interface Camino {
  a: number;
  b: number;
  hex: number[];
}
const R3 = Math.sqrt(3);
export const HEX: { x: number; y: number; v: number[] }[] = [];
export const CRUCES: Cruce[] = [];
export const CAMINOS: Camino[] = [];
{
  const porXY = new Map<string, number>(),
    porAB = new Map<string, number>();
  for (let r = -2; r <= 2; r++)
    for (let q = Math.max(-2, -r - 2); q <= Math.min(2, -r + 2); q++) {
      const h = HEX.length,
        x = R3 * (q + r / 2),
        y = 1.5 * r,
        v = [0, 1, 2, 3, 4, 5].map((i) => {
          const t = ((60 * i + 30) * Math.PI) / 180,
            vx = x + Math.cos(t),
            vy = y + Math.sin(t),
            k = Math.round(vx * 100) + "," + Math.round(vy * 100);
          if (!porXY.has(k)) {
            porXY.set(k, CRUCES.length);
            CRUCES.push({ x: vx, y: vy, hex: [], cam: [], vec: [] });
          }
          return porXY.get(k);
        });
      HEX.push({ x, y, v });
      v.forEach((a, i) => {
        CRUCES[a].hex.push(h);
        const b = v[(i + 1) % 6],
          k = Math.min(a, b) + "-" + Math.max(a, b);
        if (!porAB.has(k)) {
          porAB.set(k, CAMINOS.length);
          CAMINOS.push({ a, b, hex: [] });
          CRUCES[a].cam.push(porAB.get(k));
          CRUCES[b].cam.push(porAB.get(k));
          CRUCES[a].vec.push(b);
          CRUCES[b].vec.push(a);
        }
        CAMINOS[porAB.get(k)].hex.push(h);
      });
    }
}
const vecinos = (h: number) => [...new Set(HEX[h].v.flatMap((v) => CRUCES[v].hex).filter((x) => x !== h))];
/* madera, ladrillo, lana, trigo y mineral; el 5 es el desierto, que no da nada */
export const DESIERTO = 5;
export function reparteIsla() {
  const t = shuffle([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, DESIERTO]);
  let n: number[];
  // el 6 y el 8 son los que más salen: nunca van juntos
  do {
    const f = shuffle([2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]);
    n = t.map((x) => (x === DESIERTO ? 0 : f.pop()));
  } while (n.some((x, h) => (x === 6 || x === 8) && vecinos(h).some((k) => n[k] === 6 || n[k] === 8)));
  const costa = CAMINOS.map((c, i) => ({ c, i }))
      .filter((x) => x.c.hex.length === 1)
      .map(({ c, i }) => ({ i, t: Math.atan2(CRUCES[c.a].y + CRUCES[c.b].y, CRUCES[c.a].x + CRUCES[c.b].x) }))
      .sort((a, b) => a.t - b.t),
    tipos = shuffle([-1, -1, -1, -1, 0, 1, 2, 3, 4]);
  return {
    hex: t.map((x, i) => ({ t: x, n: n[i] })),
    // -1: cualquiera, tres por uno
    puertos: [0, 3, 7, 10, 13, 17, 20, 23, 27].map((k, i) => ({ e: costa[k].i, t: tipos[i] })),
  };
}

/* ---- qué se puede hacer: lo usan quien lleva la sala, para comprobarlo, y cada pantalla, para enseñarlo ---- */
export const COSTE = {
  pista: [1, 1, 0, 0, 0],
  casa: [1, 1, 1, 1, 0],
  pueblo: [0, 0, 0, 2, 3],
  carta: [0, 0, 1, 1, 1],
};
export const TOPE = { pista: 15, casa: 5, pueblo: 4 };
export const llega = (mano: number[], c: number[]) => c.every((n, i) => (mano[i] || 0) >= n);
export const cuantas = (j: Borondon, id: Id) => ({
  pista: Object.values(j.pistas).filter((x) => x === id).length,
  casa: Object.values(j.casas).filter((x) => x[0] === id && x[1] === 1).length,
  pueblo: Object.values(j.casas).filter((x) => x[0] === id && x[1] === 2).length,
});
export function valeCasa(j: Borondon, id: Id, v: number, fundando: boolean) {
  const c = CRUCES[v];
  if (!c || j.casas[v] || c.vec.some((x) => j.casas[x])) return false;
  return fundando || c.cam.some((e) => j.pistas[e] === id);
}
export function valePista(j: Borondon, id: Id, e: number, desde?: number) {
  const c = CAMINOS[e];
  if (!c || j.pistas[e]) return false;
  if (desde != null) return c.a === desde || c.b === desde;
  return [c.a, c.b].some((v) => {
    const k = j.casas[v];
    // no se puede pasar por en medio de la casa de otro
    return k ? k[0] === id : CRUCES[v].cam.some((x) => j.pistas[x] === id);
  });
}
export const valePueblo = (j: Borondon, id: Id, v: number) => j.casas[v]?.[0] === id && j.casas[v][1] === 1;
export const cruces = (f: (v: number) => boolean) => CRUCES.map((_, i) => i).filter(f);
export const caminos = (f: (e: number) => boolean) => CAMINOS.map((_, i) => i).filter(f);
/* a cuánto cambia el banco cada cosa, según los puertos que tenga */
export function cambios(j: Borondon, id: Id) {
  const r = [4, 4, 4, 4, 4];
  j.puertos.forEach((p) => {
    const c = CAMINOS[p.e];
    if (j.casas[c.a]?.[0] !== id && j.casas[c.b]?.[0] !== id) return;
    if (p.t < 0) r.forEach((x, i) => (r[i] = Math.min(x, 3)));
    else r[p.t] = 2;
  });
  return r;
}
/* la pista más larga sin repetir tramos; las casas de los demás la cortan */
export function pistaLarga(j: Borondon, id: Id) {
  const mias = new Set(caminos((e) => j.pistas[e] === id)),
    corta = (v: number) => j.casas[v] && j.casas[v][0] !== id;
  const anda = (v: number, usadas: Set<number>): number => {
    if (usadas.size && corta(v)) return 0;
    let max = 0;
    for (const e of CRUCES[v].cam) {
      if (!mias.has(e) || usadas.has(e)) continue;
      usadas.add(e);
      max = Math.max(max, 1 + anda(CAMINOS[e].a === v ? CAMINOS[e].b : CAMINOS[e].a, usadas));
      usadas.delete(e);
    }
    return max;
  };
  const pts = new Set([...mias].flatMap((e) => [CAMINOS[e].a, CAMINOS[e].b]));
  return Math.max(0, ...[...pts].map((v) => anda(v, new Set())));
}
export const robables = (j: Borondon, id: Id, h: number) => [
  ...new Set(HEX[h].v.map((v) => j.casas[v]?.[0]).filter((x) => x && x !== id && j.nman[x] > 0)),
];
