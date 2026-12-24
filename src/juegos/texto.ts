import { norm } from "../util";

/* compara lo que escribe la gente sin mirar tildes, artículos ni una letra de más o de menos */
const VACIAS = new Set(["el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del", "a", "al", "en"]);
export const raiz = (s: string) => {
  const p = norm(s).split(" "),
    q = p.filter((x) => !VACIAS.has(x));
  return (q.length ? q : p).map((x) => (x.length > 3 ? x.replace(/(es|s)$/, "") : x)).join(" ");
};
function unaDeDiferencia(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return (
    x.slice(1) === y.slice(1) ||
    x.slice(1) === y ||
    x === y.slice(1) ||
    // dos letras cambiadas de sitio
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  );
}
export function parecidas(a: string, b: string) {
  const x = raiz(a),
    y = raiz(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 5 && unaDeDiferencia(x, y)));
}
