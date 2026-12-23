import type { Mapa, Sala } from "../tipos";
import { COLORES, POT, interiorGuagua } from "./guaguas";
import { $ } from "../util";
import { aleatorio, camelG, clouds, goatG, palmG, redondea } from "./paisajes";
import { LX, ROADY, layers } from "../rutas/fondo";
import { E, aspectoDe, colorOf, jugador } from "../estado";
import { curSk } from "../vistas/vestidor";

/* dibujos de sorpresas y premios */
/* pictogramas de las señales, en negro sobre el rombo amarillo */
export const PIC: Mapa<string> = {
  chorizo: '<path d="M15 12v9M19 12v9M23 12v9M15 21q4 4 8 0M19 24v14M32 12q-5 6-4 14h4zM32 12v26"/>',
  curva: '<path d="M18 38V30Q18 25 24 25T30 20V12M24 17l6-6 6 6"/>',
  taller:
    '<path d="M32 11a7.500 7.500 0 0 0-9 10L13 31a3.500 3.500 0 0 0 5 5l10-10a7.500 7.500 0 0 0 10-9l-5 4-4-1-1-4z"/>',
  pino: '<path d="M10 15q14 9 28 0M14 17l3 8 4-6M22 20l3 8 3-8M30 18l5 7 1-9M14 36h20"/>',
  llena:
    '<circle cx="16" cy="16" r="3.500"/><circle cx="32" cy="16" r="3.500"/><circle cx="24" cy="14" r="4"/><path d="M10 35v-8q0-5 5-5M38 35v-8q0-5-5-5M17 37v-9q0-6 7-6t7 6v9"/>',
  brisa: '<path d="M10 19h18q5 0 5-4t-4-4-4 3M10 25h25q4 0 4 4t-4 4-4-3M10 31h13q4 0 4 4t-4 3"/>',
  cola: '<rect x="17" y="8" width="14" height="32" rx="5"/><circle cx="24" cy="15" r="2.500"/><circle cx="24" cy="24" r="2.500"/><circle cx="24" cy="33" r="2.500"/>',
  calima: '<path d="M10 17q5-4 9 0t9 0 10 0M10 24q5-4 9 0t9 0 10 0M10 31q5-4 9 0t9 0 10 0"/>',
};
export const sg = (id: string) =>
  `<svg class="sg" viewBox="-3 -3 54 54" aria-hidden="true"><rect x="6" y="6" width="36" height="36" rx="5" transform="rotate(45 24 24)" fill="#ffc629" stroke="#17253f" stroke-width="2.600"/><g transform="translate(24 24) scale(.74) translate(-24 -25)" fill="none" stroke="#17253f" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round">${PIC[id] || ""}</g></svg>`;
/* medallas de los premios: cada una con su color */
export const PREMIOS: Mapa<string[]> = {
  rey: [
    "#ffc629",
    '<path d="M9 37L20 20L26 28L31 22L39 37Z" fill="#a8604a"/><path d="M20 20L26 28L22 37H9Z" fill="#6e3f55"/><path d="M14 14l1-8 5 4 4-6 4 6 5-4 1 8z" fill="#fff" stroke="#17253f" stroke-width="2" stroke-linejoin="round"/>',
  ],
  normal: [
    "#c6d3e3",
    '<circle cx="24" cy="25" r="13" fill="#fff" stroke="#17253f" stroke-width="2.400"/><circle cx="19.500" cy="22" r="1.900" fill="#17253f"/><circle cx="28.500" cy="22" r="1.900" fill="#17253f"/><path d="M18.500 30H29.500" stroke="#17253f" stroke-width="2.600" stroke-linecap="round"/>',
  ],
  dicc: [
    "#86d3f7",
    '<path d="M8 13q8-3 14 1l-2 6 3 5-3 5 2 6q-6-4-14-1z" fill="#fff" stroke="#17253f" stroke-width="2.200" stroke-linejoin="round"/><path d="M40 12q-8-3-13 1l2 6-3 5 3 5-1 6q5-3 12 0z" fill="#fff" stroke="#17253f" stroke-width="2.200" stroke-linejoin="round" transform="rotate(7 33 24)"/><path d="M11.500 19h6M11.500 24h7M32 19.500h6M31 24.500h6" stroke="#0b62ad" stroke-width="2" stroke-linecap="round"/>',
  ],
  blanco: [
    "#dfe6ee",
    '<path d="M15 31a7 7 0 0 1-1-14 9 9 0 0 1 17-3 7.500 7.500 0 0 1 3 17z" fill="#fff" stroke="#17253f" stroke-width="2.400" stroke-linejoin="round"/><circle cx="17" cy="36" r="2.400" fill="#fff" stroke="#17253f" stroke-width="1.800"/><circle cx="12.500" cy="41" r="1.500" fill="#fff" stroke="#17253f" stroke-width="1.500"/><path d="M18 23h.1M24 23h.1M30 23h.1" stroke="#17253f" stroke-width="3.400" stroke-linecap="round"/>',
  ],
  papa: [
    "#ffb072",
    '<g transform="translate(8 8) scale(.52)">' +
      POT +
      '</g><path d="M33 9l1.500 5M40 14l-4 3M42 23h-5" stroke="#d63d2f" stroke-width="2.800" stroke-linecap="round"/><path d="M14 40q10 4 20 0" stroke="#17253f" stroke-opacity=".35" stroke-width="2.600" stroke-linecap="round" fill="none"/>',
  ],
  rapido: [
    "#93e0a6",
    '<path d="M27 7L13 27h9l-3 15 16-21h-9z" fill="#ffc629" stroke="#17253f" stroke-width="2.400" stroke-linejoin="round"/>',
  ],
  metra: [
    "#f4a9cf",
    '<path d="M9 12h22a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H18l-6 5v-5H9z" fill="#fff" stroke="#17253f" stroke-width="2.200" stroke-linejoin="round"/><path d="M37 20h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3v5l-6-5H21" fill="none" stroke="#17253f" stroke-width="2.200" stroke-linejoin="round"/><path d="M14 17h14M14 21.500h9" stroke="#0b62ad" stroke-width="2.200" stroke-linecap="round"/>',
  ],
  noche: [
    "#2b3f86",
    '<path d="M24 8l4.600 10 11 1.200-8.200 7.300 2.400 10.800L24 31.800l-9.800 5.500 2.400-10.800-8.200-7.300 11-1.200z" fill="#ffc629" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/><circle cx="10" cy="11" r="1.400" fill="#fff"/><circle cx="39" cy="10" r="1.800" fill="#fff"/><circle cx="41" cy="37" r="1.300" fill="#fff"/>',
  ],
};
export const awI = (k: string, ex = "") => {
  const a = PREMIOS[k] || PREMIOS.noche;
  return `<svg class="awi" ${ex} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23.500" fill="${a[0]}"/><path d="M24 .5A23.500 23.500 0 0 1 24 47.500A26 26 0 0 0 24 .5Z" fill="#0a1a38" opacity=".08"/><g transform="translate(24 24) scale(.88) translate(-24 -24)">${a[1]}</g></svg>`;
};

/* cosas que salen por la carretera */
export const carG = (x: number, y: number, k: number, c: string, i = 0) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="crawl" style="animation-delay:-${i * 0.5}s"><ellipse cx="22" cy="1" rx="24" ry="2" fill="#0a1a38" opacity=".3"/><path d="M0 -4V-11Q0 -14 4 -15L9 -16L14 -24Q15 -25.500 18 -25.500H28Q31 -25.500 33 -23L38 -16Q44 -15 44 -10V-4Q44 -2.500 42 -2.500H2Q0 -2.500 0 -4Z" fill="${c}"/><path d="M12 -16L16.500 -22.500H22V-16ZM24 -22.500H28.500Q30 -22.500 31 -21L34 -16H24Z" fill="#bfe8fb"/><path d="M0 -8.500H44" stroke="#fff" stroke-width="1.300" opacity=".55"/><rect x="-.6" y="-12" width="2.600" height="3.600" rx="1" fill="#ff4a3a" class="brk"/><rect x="42" y="-12" width="2.400" height="3.200" rx="1" fill="#fff3b0"/><circle cx="10" cy="-3.500" r="4.600" fill="#17253f"/><circle cx="10" cy="-3.500" r="2" fill="#dfe6ee"/><circle cx="34" cy="-3.500" r="4.600" fill="#17253f"/><circle cx="34" cy="-3.500" r="2" fill="#dfe6ee"/></g></g>`;
export const manG = (
  x: number,
  y: number,
  k: number,
  c: string,
  i = 0,
  p = ["#e8b48c", "#c98a62", "#8a5a3b"][i % 3],
) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g class="hop" style="animation-delay:-${(i * 0.37).toFixed(2)}s"><path d="M-3 0V-11M3 0V-11" stroke="#22304f" stroke-width="4" stroke-linecap="round"/><path d="M-6 -11V-20Q-6 -25 0 -25T6 -20V-11Z" fill="${c}"/><path d="M-6 -20L-9 ${i % 2 ? -29 : -13}M6 -20L9 ${i % 3 ? -13 : -29}" stroke="${p}" stroke-width="3" stroke-linecap="round"/><circle cy="-30.500" r="5" fill="${p}"/><path d="M-5 -31A5 5 0 0 1 5 -31Q0 -34 -5 -31Z" fill="${["#3a241b", "#17253f", "#6b3f22"][(i * 2) % 3]}"/></g></g>`;
export const crowdG = (x: number, y: number, k: number, n: number) =>
  Array.from({ length: n }, (_, i) =>
    manG(
      x + i * 17 * k,
      y - (i % 2) * 5 * k,
      k,
      ["#d63d2f", "#ffc629", "#0b62ad", "#4dbb78", "#f47fbd", "#fff"][i % 6],
      i,
    ),
  ).join("");
export const FOOD: Mapa<string[]> = {
  tunte: ["Chorizo", "#d63d2f"],
  agaete: ["Queso", "#ffc629"],
  teide: ["Carne fiesta", "#d63d2f"],
  timanfaya: ["Malvasía", "#8d2838"],
  cofete: ["Queso", "#ffc629"],
  muchachos: ["Rapaduras", "#c08e5f"],
};
export const stallG = (x: number, y: number, k: number) => {
  const f = FOOD[E.ruta.id] || FOOD.tunte;
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="42" cy="1" rx="50" ry="3" fill="#0a1a38" opacity=".25"/><path d="M4 0V-58M80 0V-58" stroke="#7a4d30" stroke-width="4"/><rect x="0" y="-26" width="84" height="26" fill="#b9713f"/><path d="M0 -26H84V-21H0Z" fill="#dca06a"/><g fill="${f[1]}">${[12, 26, 40, 54, 68].map((q) => `<ellipse cx="${q}" cy="-29" rx="6" ry="3.600"/>`).join("")}</g>${manG(42, -24, 0.95, "#fff", 1)}<path d="M-6 -58L4 -74H80L90 -58Z" fill="#fff"/>${[0, 2, 4].map((i) => `<path d="M${-6 + i * 19.2} -58L${4 + i * 15.2} -74h15.200L${13.2 + i * 19.2} -58Z" fill="#d63d2f"/>`).join("")}${[0, 1, 2, 3, 4].map((i) => `<path d="M${-6 + i * 19.2} -58a9.600 7 0 0 0 19.200 0z" fill="${i % 2 ? "#fff" : "#d63d2f"}"/>`).join("")}<rect x="16" y="-17" width="52" height="13" rx="2" fill="#fff6e0"/><text x="42" y="-7.300" font-size="${f[0].length > 9 ? 7.6 : 9}" text-anchor="middle" font-weight="800" fill="#17253f" font-family="Bricolage Grotesque Variable,sans-serif">${f[0]}</text></g>`;
};
export const garG = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-58L58 -74L116 -58V0Z" fill="#fff"/><path d="M0 0V-58L58 -74V0Z" fill="#dfe9f4"/><path d="M-5 -55L58 -76L121 -55V-61L58 -82L-5 -61Z" fill="#d63d2f"/><rect x="14" y="-42" width="88" height="42" fill="#17253f"/><path d="M14 -42h88v7h-88z" fill="#8b99ad"/><rect x="28" y="-59" width="60" height="13" rx="2" fill="#0b62ad"/><text x="58" y="-49" font-size="10.500" text-anchor="middle" font-weight="800" fill="#fff" font-family="Bricolage Grotesque Variable,sans-serif">TALLER</text>${manG(24, 0, 0.95, "#0b62ad", 2)}<g transform="translate(86 -4)"><circle r="7" fill="#1b2436"/><circle r="3.500" fill="#dfe6ee"/></g><g transform="translate(97 -3)"><circle r="5.500" fill="#1b2436"/><circle r="2.500" fill="#dfe6ee"/></g></g>`;
export const bunting = (x0: number, x1: number, y: number, dip: number, n: number) => {
  const C = ["#fff", "#0b62ad", "#ffc629", "#d63d2f"];
  let s = `<path d="M${x0} ${y}Q${(x0 + x1) / 2} ${y + dip * 2} ${x1} ${y}" stroke="#17253f" stroke-width="1.600" fill="none"/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      x = x0 + (x1 - x0) * t,
      yy = y + 4 * dip * t * (1 - t),
      w = ((x1 - x0) / n) * 0.34;
    s += `<path class="flg" style="animation-delay:-${(i % 5) * 0.3}s" d="M${redondea(x - w)} ${redondea(yy)}H${redondea(x + w)}L${redondea(x)} ${redondea(yy + w * 2.3)}Z" fill="${C[i % 4]}"/>`;
  }
  return s;
};
export const windG = (n: number, w: number, h: number, s: number) => {
  const r = aleatorio(s);
  return Array.from({ length: n }, (_, i) => {
    const y = r() * h,
      l = 60 + r() * 130;
    return `<path class="wnd" style="animation-delay:-${(r() * 3).toFixed(2)}s;animation-duration:${(1.5 + r() * 1.3).toFixed(2)}s" d="M${redondea(-l)} ${redondea(y)}h${redondea(l * 0.8)}${i % 3 ? "" : `q14 0 14 -9t-9 -7`}" stroke="#fff" stroke-width="${redondea(2 + r() * 2)}" fill="none" stroke-linecap="round" opacity="${redondea(0.4 + r() * 0.5)}"/>`;
  }).join("");
};
/* la guagua del cuento: la de quien le toca o la tuya */
export const evBus = (x: number, y: number, w: number, id: string, cls = "", sh = "") => {
  const o =
    id && E.sala?.pl?.[id]
      ? { c: colorOf(id), ...aspectoDe(id) }
      : { c: COLORES[curSk().c], acc: curSk().a, m: curSk().m, d: curSk().d };
  return `<g transform="translate(${x} ${y})"><g class="${cls}"><svg class="${sh}" x="${redondea(-w / 2)}" y="${redondea(((-w * 54) / 76) * 0.915)}" width="${w}" height="${redondea((w * 54) / 76)}" viewBox="-8 -12 76 54" overflow="visible">${interiorGuagua(o.c, { ...o, fly: sh === "fly" })}</svg></g></g>`;
};
export function evScene(ev: Sala["evt"]) {
  const id = ev.id,
    who = ev.who?.[0] || (jugador(E.myPeer) && !jugador(E.myPeer).out ? E.myPeer : E.sala.ord[0]),
    two = ev.who?.[1],
    R = E.ruta.id,
    B = (x: number, w: number, c?: string, s?: string) => evBus(x, 186, w, who, c, s);
  let b = "",
    sky = "",
    top = "";
  const hill = `<path d="M0 118Q70 84 140 108T290 92T440 112T600 88V170H0Z" fill="var(--h1)"/><path d="M0 142Q120 118 250 138T480 130T600 138V170H0Z" fill="var(--h2)"/>`,
    road = `<path d="M0 162H600V210H0Z" fill="#474e66"/><path d="M0 162H600V166H0Z" fill="#fff" opacity=".6"/><path class="dash2" d="M-60 196H660" stroke="#fff" stroke-width="3.500" stroke-dasharray="34 26" opacity=".8"/>`;
  switch (id) {
    case "chorizo":
      b =
        stallG(330, 170, 1.25) +
        manG(312, 170, 1.1, "#0b62ad", 3) +
        B(190, 150) +
        (two ? evBus(70, 186, 110, two) : "");
      break;
    case "curva":
      return `<svg class="evs" viewBox="0 0 600 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="600" height="210" fill="var(--h2)"/><path d="M0 0H600V34Q420 60 300 30T0 46Z" fill="var(--sk2)"/><path d="M0 46Q160 20 300 30T600 34V120Q300 90 0 140Z" fill="var(--h1)"/><path d="M-20 176C180 176 250 190 300 150C360 98 170 104 240 66C290 38 420 92 470 60C500 40 560 40 640 40" stroke="#fff" stroke-width="58" fill="none" opacity=".25"/><path id="crv" d="M-20 176C180 176 250 190 300 150C360 98 170 104 240 66C290 38 420 92 470 60C500 40 560 40 640 40" stroke="#474e66" stroke-width="48" fill="none"/><path d="M-20 176C180 176 250 190 300 150C360 98 170 104 240 66C290 38 420 92 470 60C500 40 560 40 640 40" stroke="#fff" stroke-width="3" stroke-dasharray="16 14" fill="none" opacity=".8"/>${evBus(300, 160, 128, who, "dizzy", "fly")}<g class="spi" stroke="#ffc629" stroke-width="4" fill="none" stroke-linecap="round"><path d="M352 50a7 7 0 1 1-7-7 13 13 0 1 1-13 13"/><path d="M262 44a5 5 0 1 1-5-5 9 9 0 1 1-9 9"/></g></svg>`;
    case "taller":
      b =
        garG(330, 170, 1.25) +
        B(200, 150) +
        (two ? evBus(76, 186, 110, two) : "") +
        `<g class="spk" stroke="#ffc629" stroke-width="3" stroke-linecap="round"><path d="M268 150l10-8M272 160h13M268 170l10 6"/></g>`;
      break;
    case "pino":
      top = bunting(-10, 300, 8, 17, 11) + bunting(300, 610, 8, 17, 11);
      b = crowdG(330, 170, 1.25, 10) + B(190, 150);
      sky = [
        [90, 62, "#ffc629"],
        [300, 48, "#ff6f5e"],
        [500, 66, "#fff"],
      ]
        .map(
          ([x, y, c], i) =>
            `<g class="fwk" style="animation-delay:-${i * 0.6}s" transform="translate(${x} ${y})"><g stroke="${c}" stroke-width="3.200" stroke-linecap="round">${Array.from(
              { length: 12 },
              (_, q) => {
                const a = (q * Math.PI) / 6;
                return `<path d="M${redondea(Math.cos(a) * 9)} ${redondea(Math.sin(a) * 9)}L${redondea(Math.cos(a) * 25)} ${redondea(Math.sin(a) * 25)}"/>`;
              },
            ).join("")}</g></g>`,
        )
        .join("");
      break;
    case "llena":
      b =
        `<g transform="translate(498 170)"><path d="M0 0V-88" stroke="#17253f" stroke-width="4"/><rect x="-19" y="-106" width="38" height="24" rx="4" fill="#0b62ad"/><text y="-89.500" font-size="13" font-weight="800" fill="#fff" text-anchor="middle" font-family="Bricolage Grotesque Variable,sans-serif">BUS</text></g>` +
        crowdG(292, 170, 1.25, 10) +
        B(176, 160, "stuf");
      break;
    case "brisa":
      sky = windG(9, 600, 130, 4);
      b =
        palmG(80, 170, 0.62, 0) +
        palmG(520, 170, 0.7, 2) +
        B(290, 160, "wdy", "fly") +
        `<g class="wover">${windG(7, 600, 190, 9)}</g>`;
      break;
    case "cola":
      if (R === "timanfaya")
        b = [0, 1, 2, 3, 4].map((i) => camelG(300 + i * 62, 176 + (i % 2) * 4, 0.95)).join("") + B(170, 150);
      else if (R === "cofete")
        b =
          [0, 1, 2, 3, 4, 5]
            .map((i) => goatG(320 + i * 42, 178 + (i % 2) * 8, 1.3, i % 2 ? "#fff" : "#4a2f22"))
            .join("") + B(180, 150);
      else
        b =
          [
            ["#d63d2f", 300],
            ["#fff", 372],
            ["#ffc629", 444],
            ["#4dbb78", 516],
            ["#9d7bea", 588],
          ]
            .map(([c, x], i) => carG(+x, 188, 1.45, String(c), i))
            .join("") +
          B(200, 150) +
          carG(30, 188, 1.45, "#28bdb4", 3) +
          (R === "muchachos" ? `<g class="fogm">${clouds(-80, 700, 128, 90, 7, "#fff", 0.9)}</g>` : "");
      break;
    case "calima":
      b = B(300, 160, "", "fly") + palmG(500, 170, 0.6, 1);
      top = `<rect width="600" height="210" fill="#e39a45" opacity=".48"/><g class="dust">${Array.from({ length: 4 }, (_, i) => `<path d="M-200 ${36 + i * 44}q60 -24 120 0t120 0 120 0 120 0 120 0 120 0 120 0 120 0" stroke="#ffd9a0" stroke-width="${22 - i * 3}" fill="none" opacity=".34" stroke-linecap="round" style="animation-delay:-${i * 1.7}s"/>`).join("")}</g>`;
      break;
  }
  return `<svg class="evs" viewBox="0 0 600 210" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="455" cy="62" r="24" fill="#fffbe6" opacity=".9"/>${sky}${hill}${road}${b}${top}</svg>`;
}
/* la misma sorpresa, en la carretera del paisaje mientras dura la pregunta */
export function roadFx(el: HTMLInputElement) {
  const id = E.sala && ["evt", "q", "rev", "res", "cr", "crr"].includes(E.sala.ph) ? E.sala.mod || "" : "",
    key = id + E.ruta.id;
  if (el.dataset.fx === key) return;
  el.dataset.fx = key;
  el.className = "";
  el.style.removeProperty("--u");
  const R = E.ruta.id,
    x0 = ROADY ? LX - 360 : 0,
    w = ROADY ? 720 : 1600;
  let h = "";
  if (id === "cola")
    h =
      R === "timanfaya"
        ? Array.from({ length: 8 }, (_, i) =>
            camelG(x0 + (w * (i + 0.5)) / 8, 858 + (i % 2) * 14, 1.35),
          ).join("")
        : R === "cofete"
          ? Array.from({ length: 14 }, (_, i) =>
              goatG(x0 + (w * (i + 0.5)) / 14, 852 + (i % 3) * 12, 1.7, i % 2 ? "#fff" : "#4a2f22"),
            ).join("")
          : [
              "#d63d2f",
              "#fff",
              "#ffc629",
              "#4dbb78",
              "#9d7bea",
              "#28bdb4",
              "#ff9440",
              "#4aa9ea",
              "#f47fbd",
              "#fff",
              "#d63d2f",
              "#ffc629",
            ]
              .map((c, i) => carG(x0 + 10 + i * 134, 872, 2.5, c, i))
              .join("");
  if (id === "chorizo") h = stallG(x0 + w * 0.77, 822, 1.7) + crowdG(x0 + w * 0.62, 822, 1.5, 5);
  if (id === "taller") h = garG(x0 + w * 0.76, 822, 1.7);
  if (id === "llena") h = crowdG(x0 + w * 0.06, 822, 1.7, ROADY ? 9 : 34);
  if (id === "pino") h = crowdG(x0 + w * 0.05, 822, 1.6, ROADY ? 10 : 36);
  if (h) layers(h, el);
  else el.textContent = "";
}
export function skyFx() {
  const id =
      E.sala && E.view === "room" && ["evt", "q", "rev", "res", "cr", "crr"].includes(E.sala.ph)
        ? E.sala.mod || ""
        : "",
    b = document.body;
  if ((b.dataset.fxm || "") === id + E.ruta.id) return;
  b.dataset.fxm = id ? id + E.ruta.id : "";
  b.dataset.ev = id === "cola" && E.ruta.id === "muchachos" ? "niebla" : id;
  const fxl = $("#fxl");
  fxl.innerHTML =
    id === "brisa"
      ? '<div class="fxs"></div>'
      : id === "pino"
        ? '<div class="fxs bt"></div>'
        : id === "calima" || b.dataset.ev === "niebla"
          ? "<canvas></canvas><canvas></canvas><canvas></canvas>"
          : "";
  const bx = fxl.querySelector<HTMLElement>(".fxs");
  if (bx) {
    const k = innerWidth / 1200;
    if (id === "brisa") {
      bx.style.transform = `scale(${k},${innerHeight / 800})`;
      layers(windG(26, 1200, 800, 3), bx);
    } else {
      bx.style.transform = `scale(${Math.max(k, 0.62)})`;
      layers(bunting(-20, 400, 4, 26, 12) + bunting(400, 800, 4, 26, 12) + bunting(800, 1220, 4, 26, 12), bx);
    }
  }
  fxl.querySelectorAll<HTMLCanvasElement>("canvas").forEach(dustC);
}
/* polvo y niebla: manchas suaves en un lienzo pequeño, estirado al tamaño de la pantalla */
export function dustC(c: HTMLCanvasElement) {
  c.width = 220;
  c.height = 60;
  const x = c.getContext("2d");
  for (const [px, py, rx, ry, a] of [
    [0.2, 0.5, 0.22, 0.42, 0.75],
    [0.52, 0.46, 0.26, 0.36, 0.6],
    [0.82, 0.56, 0.2, 0.4, 0.7],
  ]) {
    x.save();
    x.translate(px * 220, py * 60);
    x.scale(rx * 220, ry * 60);
    const q = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, `rgba(255,228,180,${a})`);
    q.addColorStop(1, "rgba(255,228,180,0)");
    x.fillStyle = q;
    x.fillRect(-1, -1, 2, 2);
    x.restore();
  }
}
