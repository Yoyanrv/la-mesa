import type { Borondon, Id } from "../tipos";
import { shuffle } from "../util";

/* La forma de la isla, en sus dos tamaños. Se calcula una vez y no cambia nunca */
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
export interface Forma {
  HEX: { x: number; y: number; v: number[] }[];
  CRUCES: Cruce[];
  CAMINOS: Camino[];
}
/* filas de hexágonos centradas: con eso salen los cruces y los caminos */
function forma(filas: number[]): Forma {
  const HEX: Forma["HEX"] = [],
    CRUCES: Cruce[] = [],
    CAMINOS: Camino[] = [],
    porXY = new Map<string, number>(),
    porAB = new Map<string, number>();
  const cruce = (x: number, y: number) => {
    const k = Math.round(x * 100) + "," + Math.round(y * 100);
    if (!porXY.has(k)) {
      porXY.set(k, CRUCES.length);
      CRUCES.push({ x, y, hex: [], cam: [], vec: [] });
    }
    return porXY.get(k);
  };
  const camino = (a: number, b: number) => {
    const k = Math.min(a, b) + "-" + Math.max(a, b);
    if (!porAB.has(k)) {
      const e = CAMINOS.length;
      porAB.set(k, e);
      CAMINOS.push({ a, b, hex: [] });
      CRUCES[a].cam.push(e);
      CRUCES[b].cam.push(e);
      CRUCES[a].vec.push(b);
      CRUCES[b].vec.push(a);
    }
    return CAMINOS[porAB.get(k)];
  };
  filas.forEach((n, f) => {
    for (let c = 0; c < n; c++) {
      const h = HEX.length,
        x = R3 * (c - (n - 1) / 2),
        y = 1.5 * (f - (filas.length - 1) / 2),
        v = [0, 1, 2, 3, 4, 5].map((i) => {
          const t = ((60 * i + 30) * Math.PI) / 180;
          return cruce(x + Math.cos(t), y + Math.sin(t));
        });
      HEX.push({ x, y, v });
      v.forEach((a, i) => {
        CRUCES[a].hex.push(h);
        camino(a, v[(i + 1) % 6]).hex.push(h);
      });
    }
  });
  return { HEX, CRUCES, CAMINOS };
}
/* madera, ladrillo, lana, trigo y mineral; el 5 es el desierto, que no da nada */
export const DESIERTO = 5;
/* cuántos terrenos hay de cada, los números, los puertos (-1: cualquiera, tres por uno), y lo que tiene el banco */
export const TAMANOS = {
  normal: {
    ...forma([3, 4, 5, 4, 3]),
    terrenos: [4, 3, 4, 4, 3, 1],
    numeros: [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12],
    puertos: [-1, -1, -1, -1, 0, 1, 2, 3, 4],
    hay: 19,
    baraja: { alisio: 14, tesoro: 5, caminos: 2, cosecha: 2, acaparar: 2 },
  },
  // para 5 y 6 personas
  grande: {
    ...forma([3, 4, 5, 6, 5, 4, 3]),
    terrenos: [6, 5, 6, 6, 5, 2],
    numeros: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12],
    puertos: [-1, -1, -1, -1, -1, 0, 1, 2, 2, 3, 4],
    hay: 24,
    baraja: { alisio: 20, tesoro: 5, caminos: 3, cosecha: 3, acaparar: 3 },
  },
};
export type Tamano = keyof typeof TAMANOS;
/* el tamaño se sabe por los terrenos que tiene */
export const isla = (j: Pick<Borondon, "hex">) =>
  j.hex.length > TAMANOS.normal.HEX.length ? TAMANOS.grande : TAMANOS.normal;
export function reparteIsla(cual: Tamano) {
  const { HEX, CRUCES, CAMINOS, terrenos, numeros, puertos } = TAMANOS[cual],
    t = shuffle(terrenos.flatMap((n, i) => Array(n).fill(i) as number[])),
    alto = (x: number) => x === 6 || x === 8;
  let n: number[];
  // el 6 y el 8 son los que más salen: nunca van juntos
  do {
    const f = shuffle(numeros);
    n = t.map((x) => (x === DESIERTO ? 0 : f.pop()));
  } while (CAMINOS.some((c) => c.hex.length === 2 && c.hex.every((h) => alto(n[h]))));
  const costa = CAMINOS.map((c, i) => ({ c, i }))
      .filter((x) => x.c.hex.length === 1)
      .map(({ c, i }) => ({ i, t: Math.atan2(CRUCES[c.a].y + CRUCES[c.b].y, CRUCES[c.a].x + CRUCES[c.b].x) }))
      .sort((a, b) => a.t - b.t),
    tipos = shuffle(puertos);
  return {
    hex: HEX.map((_, i) => ({ t: t[i], n: n[i] })),
    // repartidos por la costa, sin que dos compartan cruce
    puertos: tipos.map((x, i) => ({ e: costa[Math.floor((i * costa.length) / tipos.length)].i, t: x })),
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
  const c = isla(j).CRUCES[v];
  if (!c || j.casas[v] || c.vec.some((x) => j.casas[x])) return false;
  return fundando || c.cam.some((e) => j.pistas[e] === id);
}
export function valePista(j: Borondon, id: Id, e: number, desde?: number) {
  const { CRUCES, CAMINOS } = isla(j),
    c = CAMINOS[e];
  if (!c || j.pistas[e]) return false;
  if (desde != null) return c.a === desde || c.b === desde;
  return [c.a, c.b].some((v) => {
    const k = j.casas[v];
    // no se puede pasar por en medio de la casa de otro
    return k ? k[0] === id : CRUCES[v].cam.some((x) => j.pistas[x] === id);
  });
}
export const valePueblo = (j: Borondon, id: Id, v: number) => j.casas[v]?.[0] === id && j.casas[v][1] === 1;
export const cruces = (j: Borondon, f: (v: number) => boolean) =>
  isla(j)
    .CRUCES.map((_, i) => i)
    .filter(f);
export const caminos = (j: Borondon, f: (e: number) => boolean) =>
  isla(j)
    .CAMINOS.map((_, i) => i)
    .filter(f);
/* a cuánto cambia el banco cada cosa, según los puertos que tenga */
export function cambios(j: Borondon, id: Id) {
  const r = [4, 4, 4, 4, 4];
  j.puertos.forEach((p) => {
    const c = isla(j).CAMINOS[p.e];
    if (j.casas[c.a]?.[0] !== id && j.casas[c.b]?.[0] !== id) return;
    if (p.t < 0) r.forEach((x, i) => (r[i] = Math.min(x, 3)));
    else r[p.t] = 2;
  });
  return r;
}
/* la pista más larga sin repetir tramos; las casas de los demás la cortan */
export function pistaLarga(j: Borondon, id: Id) {
  const { CRUCES, CAMINOS } = isla(j),
    mias = new Set(caminos(j, (e) => j.pistas[e] === id)),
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
  ...new Set(
    isla(j)
      .HEX[h].v.map((v) => j.casas[v]?.[0])
      .filter((x) => x && x !== id && j.nman[x] > 0),
  ),
];
