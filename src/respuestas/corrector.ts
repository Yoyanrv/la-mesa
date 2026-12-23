import type { Mapa } from "../tipos";
import { DATA } from "../datos/banco";
import { $, esc, norm } from "../util";
import { E } from "../estado";
import { CONDICIONES, LISTAS, NOMBRES, VACIAS, deacc } from "./listas";
import { REGLAS_DICCIONARIO } from "./wikipedia";
import { alias } from "./datos";
import { contadores } from "../sonido/audio";

/* Corrector: compara cómo suena, no solo las letras */
export const cacheCandidatas: Mapa<{ n: number; l: [letras: string, sonido: string, clave: string][] }> = {};
export function comoSuena(s: string) {
  return s
    .replace(/ /g, "")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/sch|sh|tch/g, "ch")
    .replace(/ck/g, "k")
    .replace(/qu(?=[ei])/g, "k")
    .replace(/q/g, "k")
    .replace(/gu(?=[ei])/g, "G")
    .replace(/g(?=[ei])/g, "j")
    .replace(/G/g, "g")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/ch/g, "X")
    .replace(/hu(?=[aeio])/g, "gu")
    .replace(/w/g, "gu")
    .replace(/h/g, "")
    .replace(/[cq]/g, "k")
    .replace(/[zx]/g, "s")
    .replace(/ll/g, "Y")
    .replace(/y(?=[aeiou])/g, "Y")
    .replace(/y/g, "i")
    .replace(/v/g, "b")
    .replace(/n(?=[bp])/g, "m")
    .replace(/(.)\1+/g, "$1");
}
/* distancia que cuenta como un solo fallo cambiar dos letras de sitio */
export function distanciaOSA(a: string, b: string, max: number) {
  const A = a.length,
    B = b.length;
  if (Math.abs(A - B) > max) return max + 1;
  let p2 = null,
    p = Array.from({ length: B + 1 }, (_, i) => i);
  for (let i = 1; i <= A; i++) {
    const c = [i];
    let mn = i;
    for (let j = 1; j <= B; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v;
      if (v < mn) mn = v;
    }
    if (mn > max) return max + 1;
    p2 = p;
    p = c;
  }
  return p[B];
}
/* ¿es una respuesta conocida de otra pregunta? Entonces no es una falta y no se cambia sola */
export let vocabulario: string | string[] = null;
export const known = (v: string) => {
  vocabulario ??= deacc(
    "," +
      Object.values(DATA)
        .map((c) =>
          Object.values(c)
            .map((t) => t.join(","))
            .join(","),
        )
        .join(",") +
      ",",
  );
  return vocabulario.includes("," + deacc(v) + ",");
};
export function candidatas(q: string) {
  return cacheCandidatas[q]?.n === LISTAS[q].size
    ? cacheCandidatas[q].l
    : (cacheCandidatas[q] = {
        n: LISTAS[q].size,
        l: [
          ...[...LISTAS[q].keys()].map((k) => [k, k]),
          ...(alias[q] ? [...alias[q]].filter((x) => x[0].length > 3) : []),
        ].map(([n, k]) => {
          const f = n.replace(/ /g, "");
          return [f, comoSuena(f), k];
        }),
      }).l;
}
/* «río Tajo» en «Un río» es «Tajo»: quita la palabra que ya está en la pregunta */
export function strip(q: string, n: string) {
  const w = norm(n).split(" ");
  if (w.length < 2 || w[0].length < 3 || VACIAS.has(w[0]) || !norm(q).split(" ").includes(w[0])) return "";
  let i = 1;
  while (i < w.length - 1 && /^(de|del|la|el|los|las)$/.test(w[i])) i++;
  const r = w.slice(i).join(" ");
  return r.length >= 3 ? r : "";
}
/* devuelve la respuesta más parecida: sure=true si se puede corregir sin preguntar */
export function corrige(q: string, ans: string) {
  const r = corrigeUna(q, ans);
  if (r?.sure) return r;
  const s = strip(q, ans),
    r2 = s && corrigeUna(q, s);
  return r2 || r;
}
export function corrigeUna(q: string, ans: string) {
  const m = LISTAS[q];
  if (!m) return null;
  const f = norm(ans).replace(/ /g, ""),
    L = f.length;
  if (L < 3 || (REGLAS_DICCIONARIO[q] && L === 3)) return null;
  const p = comoSuena(f),
    num = f.replace(/\D/g, "");
  const lim = Math.max(1, Math.min(3, Math.floor(Math.min(L, p.length) * 0.34)));
  let b = null,
    b2 = 9;
  for (const [g, h, k] of candidatas(q)) {
    if (Math.abs(g.length - L) > lim + 2 || g.replace(/\D/g, "") !== num) continue;
    let d = h === p ? 0 : distanciaOSA(p, h, lim);
    const r = distanciaOSA(f, g, lim);
    if (d > r) d = r;
    if (d > lim) continue;
    const s = d + Math.min(r, lim + 1) * 0.1 + (g[0] === f[0] || h[0] === p[0] ? 0 : 0.35);
    if (CONDICIONES[q] && !CONDICIONES[q](NOMBRES[q].get(k) || k)) continue;
    if (!b || s < b.s) {
      if (b && b.k !== k) b2 = b.s;
      b = { s, d, r, k, g, h };
    } else if (b.k !== k && s < b2) b2 = s;
  }
  if (!b) return null;
  const gap = b2 - b.s,
    one = b.g[0] === f[0] || b.h[0] === p[0];
  const sure =
    !known(ans) &&
    (b.d === 0
      ? L >= 4 && gap > 0.25
      : one &&
        gap >= 0.6 &&
        (b.d === 1
          ? L >= 7 || (L >= 5 && b.g.length === L && letrasEnOrden(b.g) === letrasEnOrden(f))
          : b.d === 2 && L >= 11));
  return { t: NOMBRES[q].get(b.k), k: b.k, sure };
}
const letrasEnOrden = (s: string) => [...s].sort((a, b) => a.localeCompare(b)).join("");
export const corregidas = new Map<string, string>();
export const notaCorreccion = (a: string) => {
  const f = a && E.sala && corregidas.get(E.sala.qt + "|" + norm(a));
  return f ? ` <small class="corr">(corregida de «${esc(f)}»)</small>` : "";
};
export function aplicaCorreccion(v: string, t: string, form: string) {
  corregidas.set(E.sala.qt + "|" + norm(t), v);
  E.ultimaCorreccion = [v, t];
  contadores.sg = 1;
  E.sugerencia = null;
  $("#ans").value = t;
  const q = E.sala.qt;
  setTimeout(() => {
    const f = $<HTMLFormElement>(form);
    if (f && E.sala?.qt === q) {
      $("#ans").value = t;
      f.requestSubmit();
    }
  }, 0);
}
