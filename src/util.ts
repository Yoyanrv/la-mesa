export const $ = <T extends Element = HTMLInputElement>(s: string): T | null => document.querySelector<T>(s);
export const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      (({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }) as Record<string, string>)[
        c
      ],
  );
export const norm = (s: string): string => {
  s = String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(el|la|los|las|un|una|unos|unas) /, "");
  return s
    .split(" ")
    .map((w) =>
      w.length > 3 && w.endsWith("es") && !/[aeiou]es$/.test(w)
        ? w.slice(0, -2)
        : w.length > 3 && w.endsWith("s")
          ? w.slice(0, -1)
          : w,
    )
    .join(" ");
};
/* entero al azar entre 0 y n - 1. Usa el generador criptográfico: con Math.random alguien podría llegar a
   predecir quién es el impostor o el código de la sala. Se descartan los últimos valores para que todos
   salgan con la misma probabilidad */
export function azar(n: number): number {
  const tope = 2 ** 32 - (2 ** 32 % n),
    b = new Uint32Array(1);
  do crypto.getRandomValues(b);
  while (b[0] >= tope);
  return b[0] % n;
}
export const alAzar = <T>(L: readonly T[]): T => L[azar(L.length)];
export const shuffle = <T>(a: T[]): T[] => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = azar(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/* deja solo las letras de un código de sala */
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const soloLetras = (s: string): string =>
  Array.from(s.toUpperCase(), (c) => ABC[ABC.indexOf(c)] ?? "").join("");
export const ls = {
  get<T>(k: string, d: T): T {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
export const app = $("#app");
