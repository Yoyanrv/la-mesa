import type { ArchivoDatos, Mapa } from "../tipos";
import { norm } from "../util";
import { LISTAS, NOMBRES } from "./listas";
import { cacheCandidatas } from "./corrector";

/* Datos aparte: un archivo por pregunta en la carpeta datos/, se baja solo cuando sale esa pregunta */
export let indiceDatos: Mapa<[archivo: string, version: string]> = null;
export const descargas: Mapa<Promise<void> | null> = {};
export const clavesDatos: Mapa<Set<string>> = {};
export const alias: Mapa<Map<string, string>> = {};
export const DBASE = new URL("datos/", location.href.split("#")[0].split("?")[0]).href;
export const indiceListo = /^https?:/.test(location.protocol)
  ? fetch(DBASE + "indice.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && typeof j === "object") {
          indiceDatos = {};
          for (const s in j)
            if (/^[a-z0-9-]+$/.test(s) && Array.isArray(j[s])) indiceDatos[j[s][0]] = [s, j[s][2] || ""];
        }
      })
      .catch(() => {})
  : Promise.resolve();
export function cargaDatos(q: string) {
  if (!q || clavesDatos[q]) return null;
  return (descargas[q] ??= indiceListo
    .then(() => {
      const e = indiceDatos && indiceDatos[q];
      if (!e || !LISTAS[q]) return;
      return fetch(DBASE + e[0] + ".json?v=" + e[1])
        .then((r) => {
          if (!r.ok) throw 0;
          return r.json();
        })
        .then((j) => mezclaDatos(q, j))
        .then(() => {
          descargas[q] = null;
        });
    })
    .catch(() => {
      setTimeout(() => {
        delete descargas[q];
      }, 4000);
    }));
}
/* mezcla: manda la lista escrita a mano, los datos añaden respuestas y otras formas de llamar a lo mismo */
export function mezclaDatos(q: string, j: ArchivoDatos) {
  if (!j || j.q !== q || !j.t) return;
  const m = LISTAS[q],
    d = NOMBRES[q],
    al = new Map<string, string>(),
    mine = new Set<string>(),
    flat = (s: string) => s.replace(/ /g, "");
  const put = (n: string, k: string) => {
    if (n && n !== k && !m.has(n) && !al.has(n)) al.set(n, k);
  };
  for (const t of [3, 4, 5])
    for (const g of String(j.t[t] || "").split(",")) {
      if (!g) continue;
      const F = g.split("|"),
        N = F.map(norm),
        i = N.findIndex((n) => m.has(n) && !mine.has(n));
      let k = i >= 0 ? N[i] : N[0];
      if (!k) continue;
      if (i < 0 && !m.has(k) && !al.has(k)) {
        m.set(k, t);
        d.set(k, F[0]);
        mine.add(k);
      }
      // «Toulouse» y «Tolosa» son la misma: si no, se podría repetir con el otro nombre
      if (i >= 0)
        new Set(N).forEach((n) => {
          if (n !== k && m.has(n) && !mine.has(n)) {
            m.set(k, Math.min(m.get(k), m.get(n)));
            m.delete(n);
            d.delete(n);
          }
        });
      N.forEach((n) => {
        put(n, k);
        if (n.includes(" ")) put(flat(n), k);
      });
    }
  for (const k in j.c || {}) if (m.has(k) && !mine.has(k) && m.get(k) >= 3) m.set(k, j.c[k]);
  clavesDatos[q] = mine;
  alias[q] = al;
  delete cacheCandidatas[q];
}
