import type { Pagina, Trazo } from "../tipos";
import { ALTO, ANCHO, GROSORES } from "../juegos/recado";

/* El papel de El Recado: se dibuja con el dedo o el ratón y se guarda como trazos, no como imagen */
export const TINTAS = [
  "#17253f",
  "#ffffff",
  "#d63d2f",
  "#f08a24",
  "#ffc629",
  "#2fa56a",
  "#28a4d8",
  "#6b4bbf",
  "#e56aa6",
  "#8a5528",
];
const NOMBRES = [
  "negro",
  "blanco, para borrar",
  "rojo",
  "naranja",
  "amarillo",
  "verde",
  "azul",
  "morado",
  "rosa",
  "marrón",
];
const RELLENO = GROSORES.length;
const TOPE = 13000;
export function trazoD(p: number[]) {
  let d = `M${p[0]} ${p[1]}`;
  if (p.length < 5) return d + `L${(p[2] ?? p[0]) + 0.1} ${p[3] ?? p[1]}`;
  // curvas por los puntos medios: el trazo sale suave con pocos puntos
  for (let i = 2; i < p.length - 2; i += 2)
    d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}
const unTrazo = (t: Trazo) =>
  t.g === RELLENO
    ? `<path d="M0 0H${ANCHO}V${ALTO}H0z" fill="${TINTAS[t.c]}"/>`
    : `<path d="${trazoD(t.p)}" stroke="${TINTAS[t.c]}" stroke-width="${GROSORES[t.g]}"/>`;
const marco = (dentro: string, attr = "") =>
  `<svg class="papel" viewBox="0 0 ${ANCHO} ${ALTO}" ${attr}><g fill="none" stroke-linecap="round" stroke-linejoin="round">${dentro}</g></svg>`;
export const dibujo = (L: Trazo[]) => marco(L.map(unTrazo).join(""), 'role="img" aria-label="Dibujo"');

let caja: HTMLDivElement = null;
let clave = "";
let trazos: Trazo[] = [];
let tinta = 0;
let grosor = 1;
let vivo: Trazo | null = null;
export const loDibujado = (k: string) => (clave === k ? trazos : []);

function pinta() {
  caja.querySelector("svg g").innerHTML = trazos.map(unTrazo).join("");
  caja.querySelectorAll<HTMLButtonElement>("[data-des]").forEach((b) => (b.disabled = !trazos.length));
}
function marca() {
  caja
    .querySelectorAll<HTMLElement>("[data-tin]")
    .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.tin === tinta)));
  caja
    .querySelectorAll<HTMLElement>("[data-gro]")
    .forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.gro === grosor)));
  caja.style.setProperty("--t", TINTAS[tinta]);
}
function monta() {
  caja = document.createElement("div");
  caja.className = "lienzo";
  caja.innerHTML = `${marco("")}<div class="tintas" role="group" aria-label="Color">${TINTAS.map((c, i) => `<button type="button" data-tin="${i}" style="--c:${c}" aria-label="${NOMBRES[i]}"></button>`).join("")}</div><div class="utiles"><div role="group" aria-label="Grosor">${GROSORES.map((g, i) => `<button type="button" data-gro="${i}" aria-label="Trazo ${["fino", "medio", "gordo"][i]}"><i style="--g:${6 + i * 7}px"></i></button>`).join("")}</div><button type="button" data-hoja aria-label="Pintar toda la hoja">Fondo</button><button type="button" data-des="1">Deshacer</button><button type="button" data-des="todo">Borrar</button></div>`;
  const svg = caja.querySelector("svg"),
    punto = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect(),
        l = (v: number, m: number) => Math.max(0, Math.min(m, Math.round(v)));
      return [
        l(((e.clientX - r.left) / r.width) * ANCHO, ANCHO),
        l(((e.clientY - r.top) / r.height) * ALTO, ALTO),
      ];
    };
  let quien = -1,
    linea: SVGPathElement = null;
  svg.addEventListener("pointerdown", (e) => {
    if (vivo || (e.pointerType === "mouse" && e.button)) return;
    if (trazos.reduce((n, t) => n + t.p.length, 0) > TOPE) return;
    e.preventDefault();
    quien = e.pointerId;
    vivo = { c: tinta, g: grosor, p: punto(e) };
    trazos.push(vivo);
    pinta();
    linea = svg.querySelector("g").lastElementChild as SVGPathElement;
  });
  addEventListener("pointermove", (e) => {
    if (!vivo || e.pointerId !== quien) return;
    for (const x of e.getCoalescedEvents?.() || [e]) {
      const [a, b] = punto(x),
        n = vivo.p.length;
      if (n < 3900 && Math.hypot(a - vivo.p[n - 2], b - vivo.p[n - 1]) >= 5) vivo.p.push(a, b);
    }
    linea?.setAttribute("d", trazoD(vivo.p));
  });
  const fin = (e: PointerEvent) => {
    if (e.pointerId === quien) {
      vivo = null;
      quien = -1;
    }
  };
  addEventListener("pointerup", fin);
  addEventListener("pointercancel", fin);
  caja.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.tin) tinta = +b.dataset.tin;
    if (b.dataset.gro) grosor = +b.dataset.gro;
    if (b.dataset.des === "1") trazos.pop();
    if (b.dataset.des === "todo") trazos = [];
    if ("hoja" in b.dataset) trazos.push({ c: tinta, g: RELLENO, p: [] });
    pinta();
    marca();
  });
}
/* el lienzo es siempre el mismo elemento: un repintado de la pantalla no corta el trazo */
export function colocaLienzo(k: string) {
  const h = document.querySelector("#lienzo");
  if (!h) return;
  if (!caja) monta();
  if (clave !== k) {
    clave = k;
    trazos = [];
    vivo = null;
    tinta = 0;
    grosor = 1;
    pinta();
  }
  marca();
  h.replaceWith(caja);
}

/* todas las páginas de un recado en una sola imagen, para guardarla o mandarla */
export async function imagenRecado(pags: (Pagina | null)[], nombre: (id: string) => string): Promise<Blob> {
  const W = 1000,
    M = 40,
    A = W - 2 * M,
    fuente = '"Bricolage Grotesque Variable", system-ui, sans-serif',
    c = document.createElement("canvas"),
    x = c.getContext("2d");
  await document.fonts.load(`700 46px ${fuente}`);
  const lineas = (t: string) => {
    x.font = `700 46px ${fuente}`;
    const L: string[] = [];
    for (const w of t.split(" ")) {
      const u = L.length ? L[L.length - 1] + " " + w : w;
      if (L.length && x.measureText(u).width <= A - 60) L[L.length - 1] = u;
      else L.push(w);
    }
    return L;
  };
  const alto = (p: Pagina | null) =>
    54 + (p?.k === "d" ? (A * ALTO) / ANCHO : 50 + lineas(p ? String(p.v) : "En blanco").length * 56) + 34;
  const H = pags.reduce((n, p) => n + alto(p), M * 2);
  c.width = W;
  c.height = H;
  x.fillStyle = "#ffd95a";
  x.fillRect(0, 0, W, H);
  let y = M;
  for (const p of pags) {
    x.fillStyle = "#17253f";
    x.font = `600 30px ${fuente}`;
    x.fillText(p ? `${nombre(p.id)} ${p.k === "d" ? "dibuja" : "escribe"}` : "Se quedó en blanco", M, y + 34);
    y += 54;
    const h = alto(p) - 88;
    x.fillStyle = "#fff";
    x.fillRect(M, y, A, h);
    if (p?.k === "d") {
      x.save();
      x.beginPath();
      x.rect(M, y, A, h);
      x.clip();
      x.translate(M, y);
      x.scale(A / ANCHO, A / ANCHO);
      x.lineCap = x.lineJoin = "round";
      for (const t of p.v as Trazo[]) {
        if (t.g === RELLENO) {
          x.fillStyle = TINTAS[t.c];
          x.fillRect(0, 0, ANCHO, ALTO);
        } else {
          x.strokeStyle = TINTAS[t.c];
          x.lineWidth = GROSORES[t.g];
          x.stroke(new Path2D(trazoD(t.p)));
        }
      }
      x.restore();
    } else {
      x.fillStyle = "#17253f";
      lineas(p ? String(p.v) : "En blanco").forEach((l, i) => x.fillText(l, M + 30, y + 64 + i * 56));
    }
    y += h + 34;
  }
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
