import type { Condicion, Encontrada, Estadistica, Mapa, Nivel } from "../tipos";
import { DATA } from "../datos/banco";
import { $, ls, norm } from "../util";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { alias, clavesDatos } from "./datos";
import { corrige, strip } from "./corrector";
import { contadores } from "../sonido/audio";

/* listas de respuestas por rareza */
export const LISTAS: Mapa<Map<string, Nivel>> = {};
export const NOMBRES: Mapa<Map<string, string>> = {};
/* cada lista se prepara la primera vez que hace falta: así la página abre antes */
export function creaLista(c: string, q: string) {
  const m = new Map<string, Nivel>(),
    d = new Map<string, string>();
  DATA[c][q].forEach((t, i) =>
    t.split(",").forEach((a) => {
      const n = norm(a.trim());
      if (n && !m.has(n)) {
        m.set(n, i + 1);
        d.set(n, a.trim());
      }
    }),
  );
  for (const [o, v] of [
    [LISTAS, m],
    [NOMBRES, d],
  ])
    Object.defineProperty(o, q, { value: v, enumerable: true, configurable: true });
}
for (const c in DATA)
  for (const q in DATA[c])
    for (const o of [LISTAS, NOMBRES])
      Object.defineProperty(o, q, {
        enumerable: true,
        configurable: true,
        get() {
          creaLista(c, q);
          return o[q];
        },
      });
export function levenshtein(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let mn = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      mn = Math.min(mn, c[j]);
    }
    if (mn > max) return max + 1;
    p = c;
  }
  return p[b.length];
}
export const deacc = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export const VACIAS = new Set(
  "para porque cuando como donde pero esto esta este estos estas tengo tiene tienes tener hacer algo nada todo todos todas mucho mucha muchos muchas muy mas menos con sin por los las del una uno unos unas que quien cual sus tus mis ese esa eso aqui alli gusta gusto gustan quiero quiere puedo puede poder podria estar estoy estas esta decir digo dice siempre nunca ahora antes despues hasta desde entre sobre otra otro otros mismo misma cosas cosa vamos vale bueno buena estaba habia hay tambien".split(
    " ",
  ),
);
export const sig = (n: string) => n.split(" ").filter((w) => w.length >= 5 && !VACIAS.has(w));
// preguntas de frase: basta con compartir una palabra importante con una respuesta de la lista
export const POR_PALABRAS = new Set([
  "Un plan para un viernes por la noche",
  "Algo que se haga en verano",
  "Algo que se vea en una guagua",
  "Una frase típica de madre",
  "Algo que se diga para ligar",
  "Una excusa para llegar tarde",
  "Una excusa para no salir",
  "Un motivo para discutir",
  "Algo que se diga al brindar",
  "Algo que haga un amigo pesado",
  "Un plan para un domingo de resaca",
  "Algo que se haga en un viaje con colegas",
  "Un plan barato para un sábado",
  "Algo que te daría vergüenza que vieran en tu móvil",
  "Algo que se grite en un partido",
  "Algo que se haga en Nochevieja",
  "Un superpoder",
  "Un trabajo que no te gustaría tener",
  "Algo que se pierda de fiesta",
  "Algo que no puede faltar en una fiesta",
  "Un sitio donde no se pueda usar el móvil",
  "Un sitio donde siempre haya cola",
  "Un sitio donde dé miedo estar de noche",
  "Algo que se pueda abrir y cerrar",
  "Algo que se rompa fácilmente",
  "Algo que se haga en una despedida de soltero",
  "Algo que pase en una boda",
  "Algo que se haga en una fiesta de pijamas",
  "Un reto o castigo de un juego",
  "Un tema que sale en la cena de Navidad",
  "Una mentira típica",
  "Algo que te pase con resaca",
  "Algo que diga o haga un canario cuando hace frío",
  "Algo que echa de menos un canario fuera de Canarias",
  "Un problema típico con el móvil o el ordenador",
  "Algo que se pueda hacer con el móvil",
]);
// reglas: respuestas que se pueden comprobar sin lista
export const REGLAS: Mapa<(respuesta: string) => Nivel> = {
  "Una palabra de 3 letras": (a: string) => {
    const r = deacc(a);
    return /^[a-zñ]{3}$/.test(r) && /[aeiou]/.test(r) ? 3 : 0;
  },
  "Un número mayor que 100": (a: string) => {
    const d = String(a).replace(/[.\s]/g, "").replace(",", ".");
    return /^\d+(\.\d+)?$/.test(d) && +d > 100 ? 3 : 0;
  },
  "Una palabra acabada en -ción": (a: string) => (/^[a-zñ]+cion$/.test(deacc(a)) ? 4 : 0),
  "Una palabra que rime con «cohete»": (a: string) => (/^[a-zñ]+ete$/.test(deacc(a)) ? 4 : 0),
};
// condiciones de letra que también deben cumplir las respuestas de la lista
export const CONDICIONES: Mapa<Condicion> = {
  "Un nombre de chico que termine en O": (a: string) => /o$/.test(deacc(a)),
  "Un nombre de chica que empiece por A": (a: string) => /^(la )?a/.test(deacc(a)),
  "Un alimento que empiece por P": (a: string) => /^(el |la |los |las )?p/.test(deacc(a)),
  "Un animal que empiece por M": (a: string) => /^(el |la |los |las )?m/.test(deacc(a)),
  "Un país que empiece por C": (a: string) => /^c/.test(deacc(a)),
};
// devuelve {t:1-5, k:clave} si vale, {t:0} si no vale, null si la pregunta no tiene lista
/* los niveles aprenden de vuestras partidas: si algo se dice mucho, baja de nivel */
export let estadisticas = ls.get<Mapa<Estadistica>>("tunte.stats", {});
if (!estadisticas || typeof estadisticas !== "object") estadisticas = {};
export function recStat(q: string, k: string) {
  if (!LISTAS[q] || !k) return;
  const s = (estadisticas[q] ??= { t: 0, a: {} });
  s.t++;
  s.a[k] = (s.a[k] || 0) + 1;
}
export function saveStats() {
  try {
    ls.set("tunte.stats", estadisticas);
  } catch {}
}
export const qStat = (q: string) =>
  estadisticas[q] ? { t: estadisticas[q].t, a: { ...estadisticas[q].a } } : null;
export function nivelAprendido(st: Estadistica, k: string | number, h: number) {
  if (!st || st.t < 12 || !h) return h;
  const c = st.a[k] || 0,
    sh = c / st.t;
  if (sh >= 0.2) return 1;
  if (sh >= 0.1) return Math.min(h, 2);
  if (sh >= 0.05) return Math.min(h, 3);
  if (c === 0 && st.t >= 40 && h <= 2) return h + 1;
  return h;
}
export function lookup(q: string, ans: string): Encontrada | null {
  const r = lookupBase(q, ans);
  if (r && r.t && E.sala && E.sala.qst && q === E.sala.qt)
    return { ...r, t: nivelAprendido(E.sala.qst, r.k, r.t), h: r.t };
  return r;
}
export function lookupBase(q: string, ans: string): Encontrada | null {
  const m = LISTAS[q];
  if (!m) return null;
  const n = norm(ans);
  if (!n) return { t: 0, k: n };
  if (CONDICIONES[q] && !CONDICIONES[q](ans)) return { t: 0, k: n };
  if (m.has(n)) return { t: m.get(n), k: n };
  const ns = n.replace(/ /g, ""),
    dk = clavesDatos[q],
    al = alias[q],
    ak = al && (al.get(n) ?? al.get(ns));
  if (ak !== undefined && m.has(ak)) return { t: m.get(ak), k: ak };
  if (dk?.has(ns)) return { t: m.get(ns), k: ns };
  for (const [k, t] of m) {
    if (!dk?.has(k) && k.replace(/ /g, "") === ns) return { t, k };
  }
  for (const [k, t] of m) {
    if (!dk?.has(k) && k.length >= 4 && (n.startsWith(k + " ") || (n.length >= 4 && k.startsWith(n + " "))))
      return { t, k };
  }
  if (POR_PALABRAS.has(q)) {
    const w = sig(n);
    if (w.length) {
      let hit = null;
      for (const [k, t] of m) {
        const kw = sig(k);
        if (kw.some((x) => w.some((y) => y === x || (x.length >= 6 && levenshtein(x, y, 1) <= 1)))) {
          if (!hit || t < hit.t) hit = { t, k };
        }
      }
      if (hit) return hit;
    }
  }
  if (REGLAS[q] && !dk) {
    const t = REGLAS[q](ans);
    if (t) return { t, k: n };
  }
  const sp = !CONDICIONES[q] && strip(q, ans);
  if (sp) {
    const r = lookupBase(q, sp);
    if (r?.t) return r;
  }
  return { t: 0, k: n };
}
// "¿Querías decir…?": la respuesta de la lista más parecida a lo escrito
export function suggest(q: string, ans: string) {
  return corrige(q, ans)?.t ?? null;
}
export function rejectMsg(v: string, s: string, extra: string) {
  const fb = $("#fb");
  fb.className = "warn";
  fb.textContent = "";
  E.sugerencia = s ? { f: v, t: s } : null;
  if (s) {
    fb.append("«" + v + "» no aparece. ¿Querías decir ");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sug";
    b.textContent = s;
    b.onclick = () => {
      contadores.sg = 1;
      const i = $("#ans");
      i.value = s;
      i.form.requestSubmit();
    };
    fb.append(b, "? ");
    const k = document.createElement("small");
    k.textContent = "(pulsa Enter para usarla)";
    fb.append(k);
  } else fb.textContent = "«" + v + "» no aceptada. " + extra;
  $("#ans").select();
}
export const aprendidas = ls.get<Mapa<string[]>>("carrera.extra", {});
export function applyExtra(ex: Mapa<string[]>) {
  if (!ex || typeof ex !== "object") return;
  for (const q in ex) {
    if (!LISTAS[q] || !Array.isArray(ex[q])) continue;
    ex[q].slice(0, 300).forEach((x) => {
      const [a, t] = String(x).split("\t"),
        n = norm(a);
      if (n && !LISTAS[q].has(n)) {
        LISTAS[q].set(n, [3, 4, 5].includes(+t) ? +t : 3);
        NOMBRES[q].set(n, a.slice(0, 40));
      }
    });
  }
}
/* lo que aprende el anfitrión también se queda en los demás móviles */
export function keepExtra(ex: Mapa<string[]>) {
  let ch = 0;
  for (const q in ex || {}) {
    if (!Array.isArray(ex[q]) || !Object.prototype.hasOwnProperty.call(LISTAS, q)) continue;
    const L = (aprendidas[q] ??= []),
      h = new Set(L.map((x) => norm(String(x).split("\t")[0])));
    ex[q].slice(0, 300).forEach((x) => {
      const n = norm(String(x).split("\t")[0]);
      if (n && !h.has(n) && L.length < 300) {
        L.push(String(x).slice(0, 44));
        h.add(n);
        ch = 1;
      }
    });
  }
  if (ch) ls.set("carrera.extra", aprendidas);
}
export function addExtra(q: string, a: string) {
  if (!LISTAS[q]) return;
  aprendidas[q] ??= [];
  if (!aprendidas[q].includes(a)) aprendidas[q].push(a);
  ls.set("carrera.extra", aprendidas);
  applyExtra({ [q]: [a] });
  if (E.isHost && E.sala) emitState();
}
export const rejected = ls.get<{ q: string; a: string }[]>("carrera.rech", []);
export function logReject(q: string, a: string) {
  rejected.push({ q, a: String(a).slice(0, 40) });
  while (rejected.length > 300) rejected.shift();
  ls.set("carrera.rech", rejected);
}
export const METROS_SIN_LISTA = 85;
/* carrera */
export const modoRepetidas = () => E.sala.set.dup || "rep";
