import type { Mapa, OpcionesGuagua } from "../tipos";
import { redondea } from "./paisajes";

export const COLORES = [
  "#4aa9ea",
  "#ffc629",
  "#ee5a48",
  "#4dbb78",
  "#9d7bea",
  "#ff9440",
  "#f47fbd",
  "#f3f5f8",
  "#28bdb4",
  "#c08e5f",
];
/* dibujos */
export function accSvg(a: string) {
  switch (a) {
    case "cachorro":
      return `<ellipse cx="30" cy="7" rx="13" ry="2.8" fill="#1b1b1f"/><path d="M23 7 C23 -2 37 -2 37 7Z" fill="#26262c"/><rect x="23.5" y="4" width="13" height="2" fill="#c43c3c"/>`;
    case "gafas":
      return `<g transform="translate(57 17)"><rect x="-4" y="-2.5" width="4.5" height="4" rx="1.5" fill="#111"/><rect x="1.5" y="-2.5" width="4.5" height="4" rx="1.5" fill="#111"/></g>`;
    case "corona":
      return `<path d="M21 8 L22 0 L26 4 L30 -2 L34 4 L38 0 L39 8Z" fill="#f2cf74" stroke="#b8964a" stroke-width="1"/><circle cx="30" cy="3" r="1.3" fill="#f08a80"/>`;
    case "gorro":
      return `<path d="M20 9 C22 -1 33 -5 41 -2 C37 0 38 4 40 9Z" fill="#d9363e"/><rect x="19" y="7" width="23" height="3.6" rx="1.8" fill="#fff"/><circle cx="41.5" cy="-2" r="2.6" fill="#fff"/>`;
    case "cresta":
      return `<path d="M20 9 L22 -3 L25 7 L28 -5 L31 7 L34 -3 L37 7 L40 -1 L41 9Z" fill="#e83e8c"/>`;
    case "bandera":
      return `<line x1="12" y1="8" x2="12" y2="-9" stroke="#4a5872" stroke-width="1.5"/><rect x="12" y="-9" width="15" height="9" fill="#fff"/><rect x="17" y="-9" width="5" height="9" fill="#0768a9"/><rect x="22" y="-9" width="5" height="9" fill="#fdd700"/>`;
    case "pajarita":
      return `<path d="M58 26 L62 28 L58 30Z M66 26 L62 28 L66 30Z" fill="#d9363e"/><circle cx="62" cy="28" r="1.4" fill="#9b1f26"/>`;
    case "surf":
      return `<ellipse cx="30" cy="5" rx="24" ry="3.2" fill="#ffb347" stroke="#c9792a" stroke-width=".8"/><path d="M8 5 H52" stroke="#fff" stroke-width="1"/><path d="M14 8 V9 M46 8 V9" stroke="#555" stroke-width="2"/>`;
    case "palmera":
      return `<path d="M31 9 C30 4 31 0 32 -4" stroke="#8a5a2b" stroke-width="2.2" fill="none"/><path d="M32 -4 C27 -7 22 -6 19 -2 M32 -4 C36 -8 41 -7 44 -3 M32 -4 C30 -10 26 -11 23 -10 M32 -4 C34 -10 38 -11 41 -10" stroke="#3f9b4b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    default:
      return `<rect x="21" y="4.5" width="18" height="4.5" rx="1.5" fill="#2a2f3a"/><text x="30" y="8.2" font-size="3.6" text-anchor="middle" fill="#f2cf74" font-family="sans-serif" font-weight="700">TUNTE</text>`;
  }
}
export const ACC = [
  ["", "Cartel"],
  ["cachorro", "Cachorro canario"],
  ["surf", "Tabla de surf"],
  ["palmera", "Palmera"],
  ["bandera", "Bandera canaria"],
  ["gafas", "Gafas de sol"],
  ["corona", "Corona"],
  ["gorro", "Gorro navideño"],
  ["cresta", "Cresta"],
  ["pajarita", "Pajarita"],
];
/* iconos de trazo */
export const IC: Mapa<string> = {
  tv: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-4M8 22h8"/>',
  foto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  v0: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
  v1: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500a4 4 0 0 1 0 5"/>',
  v2: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500a4 4 0 0 1 0 5M19.500 7a8 8 0 0 1 0 10"/>',
  nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
};
export const ic = (k: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
export const MODEL = ["Moderna", "Coche de hora", "Dos pisos", "Furgo"];
export const DESIGN = ["Ola", "Rayas", "Lunares", "Llamas", "Pintadera", "Flores"];
/* dibujo del lateral, dentro de la franja de debajo de las ventanas */
export function designSvg(d: number, x0: number, x1: number) {
  const w = x1 - x0,
    R = (n: number, f: (x: number, i: number) => string) =>
      Array.from({ length: n }, (_, i) => f(x0 + (w * (i + 0.5)) / n, i)).join("");
  switch (d) {
    case 1:
      return `<path d="M${x0} 24.400H${x1}V26.200H${x0}Z M${x0} 27.600H${x1}V29.400H${x0}Z" fill="#fff"/><path d="M${x0} 26.200H${x1}V27.600H${x0}Z" fill="#17253f" opacity=".8"/>`;
    case 2:
      return R(8, (x, i) => `<circle cx="${redondea(x)}" cy="${i % 2 ? 25.4 : 29}" r="1.900" fill="#fff"/>`);
    case 3:
      return `<path d="M${x1} 23.400C${x1 - 12} 23.600 ${x1 - 16} 25.200 ${x1 - 24} 24.300C${x1 - 19} 26 ${x1 - 22} 26.700 ${x1 - 32} 26.200C${x1 - 24} 28 ${x1 - 26} 28.800 ${x1 - 40} 28.200C${x1 - 28} 30.800 ${x1 - 12} 31 ${x1} 30.600Z" fill="#fff"/><path d="M${x1} 25.200C${x1 - 9} 25.200 ${x1 - 12} 26.500 ${x1 - 18} 26.100C${x1 - 14} 27.700 ${x1 - 17} 28.200 ${x1 - 24} 28C${x1 - 15} 29.500 ${x1 - 8} 29.500 ${x1} 29.200Z" fill="#ff7a1a"/>`;
    case 4:
      return (
        `<path d="M${x0} 23.600H${x1}V30.800H${x0}Z" fill="#fff"/>` +
        R(
          10,
          (x: number, i: number) =>
            `<path d="M${redondea(x - 2.6)} ${i % 2 ? 24.3 : 30.1}h5.200l-2.600 ${i % 2 ? 5.8 : -5.8}z" fill="${i % 2 ? "#c4452f" : "#17253f"}"/>`,
        )
      );
    case 5:
      return R(6, (x: number, i: number) => {
        const y = i % 2 ? 25.6 : 28.6;
        return (
          [0, 72, 144, 216, 288]
            .map(
              (a) =>
                `<circle cx="${redondea(x + 1.7 * Math.cos((a * Math.PI) / 180))}" cy="${redondea(y + 1.7 * Math.sin((a * Math.PI) / 180))}" r="1.150" fill="#fff"/>`,
            )
            .join("") +
          `<circle cx="${redondea(x)}" cy="${y}" r="1" fill="#ffc629" stroke="#17253f" stroke-width=".3"/>`
        );
      });
    default:
      return `<path d="M${x0} 26.800C${x0 + 12} 22.800 ${x0 + 25} 30.600 ${x0 + w * 0.6} 26.600C${x0 + w * 0.77} 23.600 ${x0 + w * 0.88} 25 ${x1} 24.200V26.600C${x0 + w * 0.88} 27.400 ${x0 + w * 0.77} 26.400 ${x0 + w * 0.62} 29C${x0 + 25} 33 ${x0 + 12} 25.600 ${x0} 29.400Z" fill="#fff"/>`;
  }
}
export function interiorGuagua(c: string, o: OpcionesGuagua = {}) {
  const a = o.acc || "",
    m = o.m | 0,
    d = o.d | 0,
    G = "#bfe8fb",
    K = "#17253f";
  const pane = (x: number, w: number, y = 13.2, h = 8.3) =>
    `<path d="M${x} ${y}h${w}v${h}h-${w}z" fill="${G}"/><path d="M${redondea(x + w * 0.6)} ${y}h${redondea(w * 0.25)}l-${redondea(h * 0.48)} ${h}h-${redondea(w * 0.25)}z" fill="#fff" opacity=".7"/>`;
  const head = (x: number, y = 21.5) =>
    `<path d="M${x - 2.3} ${y}v-1.600a2.300 2.300 0 0 1 4.600 0v1.600z" fill="${K}" opacity=".55"/><circle cx="${x}" cy="${y - 5.2}" r="1.700" fill="${K}" opacity=".55"/>`;
  const wh = (x: number, cap = "#dfe6ee") =>
    `<path d="M${x - 6.6} 33.600a6.600 6.600 0 0 1 13.200 0z" fill="#131b2d"/><g transform="translate(${x} 33)"><g class="whr"><circle r="5.200" fill="#1b2436"/><circle r="3.100" fill="${cap}"/><path d="M0 -3V3M-3 0H3" stroke="#8b99ad" stroke-width="1.100"/><circle r="1.100" fill="#1b2436"/></g></g>`;
  const sh = `<ellipse cx="32" cy="38.200" rx="33" ry="1.900" fill="#0a1a38" opacity=".28"/>`,
    fl = o.fly
      ? `<g class="fl" fill="#fff"><circle cx="-2" cy="31" r="2.800" opacity=".75"/><circle cx="-6" cy="28" r="2" opacity=".5"/></g>`
      : "";
  const lampR = (y: number) =>
      `<rect x="1.300" y="${y}" width="1.600" height="3.600" rx=".8" fill="#ff5a4a"/>`,
    lampF = (x: number, y: number, r = 1.5) =>
      `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="#fff7c9" stroke="#0a1a38" stroke-opacity=".35" stroke-width=".5"/>`;
  if (m === 1)
    return `${sh}${fl}<g class="bdy"><path d="M9 8.500H45Q50.500 8.500 51.500 13.500L52.800 20.500H59.500Q64.600 21 64.600 26V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31V17Q1.500 8.500 9 8.500Z" fill="${c}"/>
<path d="M9 8.500H45Q50.500 8.500 51.500 13.500L52.800 20.500V22.400H1.500V17Q1.500 8.500 9 8.500Z" fill="#fff6e0"/><path d="M9 8.500H45Q48.500 8.500 50.200 10.600H4Q6 8.500 9 8.500Z" fill="#fff"/>
<path d="M1.500 21.900H64V23H1.500Z" fill="#fff"/><path d="M1.500 29.800H64.600V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31Z" fill="#0a1a38" opacity=".2"/>
${[5, 12.6, 20.2, 27.8].map((x) => `<rect x="${x}" y="12.600" width="6.400" height="8.200" rx="2.200" fill="${G}" stroke="${K}" stroke-width="1"/><path d="M${x + 3.6} 13.200h1.600l-3 7h-1.400z" fill="#fff" opacity=".75"/>`).join("")}${head(8.2, 20.3)}${head(23.4, 20.3)}
<rect x="36" y="12.200" width="7" height="19.600" rx="1.400" fill="${K}"/><rect x="37" y="13.200" width="5" height="8.200" rx=".8" fill="${G}"/><rect x="37" y="22.600" width="5" height="8" rx=".8" fill="${c}"/>
<path d="M44.800 12.600H47.600Q49.300 12.600 49.800 14.800L51 20.600H44.800Z" fill="#dff4fd" stroke="${K}" stroke-width="1"/>
<g stroke="#0a1a38" stroke-opacity=".35" stroke-width=".9"><path d="M55 24.500V29M57.200 24.500V29M59.400 24.500V29"/></g><rect x="61.500" y="31" width="5.500" height="2.200" rx="1.100" fill="#dfe6ee"/><rect x="-1" y="31" width="4.500" height="2.200" rx="1.100" fill="#dfe6ee"/>
<g transform="translate(0 .4)">${designSvg(d, 3, 35)}</g>${lampF(63.4, 25, 2.1)}${lampR(24)}${accSvg(a)}</g>${wh(13.5, "#fff6e0")}${wh(55, "#fff6e0")}`;
  if (m === 2)
    return `<g transform="translate(5 5.800) scale(.84)">${sh}${fl}<g class="bdy"><path d="M6 -4.500H56Q60.500 -4.500 61.400 0L64.600 22.500V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31V0Q1.500 -4.500 6 -4.500Z" fill="${c}"/>
<path d="M6 -4.500H56Q59 -4.500 60.300 -2.400H2.300Q3.300 -4.500 6 -4.500Z" fill="#fff" opacity=".5"/><path d="M1.500 9.600H62.700L63 11.400H1.500Z" fill="#fff" opacity=".9"/><path d="M1.500 29.800H64.600V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31Z" fill="#0a1a38" opacity=".22"/>
<path d="M5 -1H58.200Q59.700 -1 60 .6L61.400 8.600H4Z" fill="${K}"/>${[5.4, 14.2, 23, 31.8, 40.6].map((x) => pane(x, 7.8, -0.1, 7.8)).join("")}<path d="M49.800 -.1H57.600Q58.800 -.1 59.100 1.200L60.200 7.700H49.800Z" fill="#dff4fd"/>${head(18, 7.7)}${head(35.6, 7.7)}${head(45, 7.7)}
<path d="M4 12.600H61.200L63 22.700H4Z" fill="${K}"/>${pane(5.4, 8)}${pane(14.6, 8)}${pane(23.8, 8)}${pane(33, 8)}${head(28)}<path d="M43 12.800h9.600V33H43z" fill="${K}"/><path d="M43.900 13.800h3.500v17.600h-3.500zM48.300 13.800h3.500v17.600h-3.500z" fill="${G}"/><path d="M54.300 13.400H59.900L61.500 21.700H54.300Z" fill="#dff4fd"/>
${designSvg(d, 3, 42)}${lampF(63, 29.3)}${lampR(24)}<g transform="translate(0 -13)">${accSvg(a === "gafas" || a === "pajarita" ? "" : a)}</g>${a === "gafas" || a === "pajarita" ? accSvg(a) : ""}</g>${wh(15)}${wh(55.5)}</g>`;
  if (m === 3)
    return `${sh}${fl}<g class="bdy"><path d="M12 8.500H47Q54 8.500 57.500 15L61 22Q63.600 24 63.600 28V31Q63.600 34 60.600 34H6.600Q3.500 34 3.500 31V17Q3.500 8.500 12 8.500Z" fill="${c}"/>
<path d="M12 8.500H47Q54 8.500 57.500 15L61 22Q46 24.500 3.500 22.500V17Q3.500 8.500 12 8.500Z" fill="#fff"/><path d="M12 8.500H47Q51 8.500 54 11H6Q8 8.500 12 8.500Z" fill="#dfe9f4"/>
<path d="M3.500 29.800H63.600V31Q63.600 34 60.600 34H6.600Q3.500 34 3.500 31Z" fill="#0a1a38" opacity=".2"/>
${[7, 17.5, 28].map((x) => `<rect x="${x}" y="12.600" width="9" height="8" rx="2" fill="${G}" stroke="${K}" stroke-width="1"/><path d="M${x + 5} 13.200h2.300l-3.200 6.800h-2.200z" fill="#fff" opacity=".75"/>`).join("")}${head(11.5, 20)}
<path d="M39.500 12.600H46.500Q51 12.600 53.200 16.400L55.600 20.600H39.500Z" fill="#dff4fd" stroke="${K}" stroke-width="1" stroke-linejoin="round"/>${head(45, 20.1)}<path d="M38.200 12V32" stroke="#0a1a38" stroke-opacity=".28" stroke-width=".8"/><rect x="40.500" y="24" width="3.400" height="1.100" rx=".5" fill="${K}" opacity=".6"/>
<g transform="translate(0 .2)">${designSvg(d, 5, 37)}</g>${lampF(61.3, 27, 2.3)}<rect x="60" y="31" width="6" height="2.200" rx="1.100" fill="#dfe6ee"/><rect x="0" y="31" width="5" height="2.200" rx="1.100" fill="#dfe6ee"/><rect x="3.200" y="24" width="1.600" height="3.600" rx=".8" fill="#ff5a4a"/>${accSvg(a)}</g>${wh(16, "#fff")}${wh(51, "#fff")}`;
  return `${sh}${fl}
<g class="bdy"><path d="M6 8.500H55.500Q60.500 8.500 62 13L64.600 22.500V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31V13Q1.500 8.500 6 8.500Z" fill="${c}"/>
<path d="M6 8.500H55.500Q59 8.500 60.800 10.800H2.200Q3.200 8.500 6 8.500Z" fill="#fff" opacity=".5"/>
<path d="M1.500 28.800H64.600V31Q64.600 34 61.600 34H4.600Q1.500 34 1.500 31Z" fill="#0a1a38" opacity=".22"/>
${d ? designSvg(d, 3, 42) : designSvg(0, 1.5, 64.6)}
<path d="M5.500 12H57.600Q59.900 12 60.600 14L63 22.700H5.500Q4 22.700 4 21.200V13.500Q4 12 5.500 12Z" fill="${K}"/>
${pane(5.4, 8)}${pane(14.6, 8)}${pane(23.8, 8)}${pane(33, 8)}${head(11.3)}${head(29.8)}
<path d="M43 12.800h9.600V33H43z" fill="${K}"/><path d="M43.900 13.800h3.500v17.600h-3.500zM48.300 13.800h3.500v17.600h-3.500z" fill="${G}"/><path d="M43.900 24l3.500-6v5l-3.500 6zM48.300 24l3.500-6v5l-3.500 6z" fill="#fff" opacity=".65"/>
<path d="M54.300 13.200H57.500Q59 13.200 59.500 14.700L61.500 21.700H54.300Z" fill="#dff4fd"/><path d="M57.600 13.200l-2.600 8.500h2l2.300-7.500z" fill="#fff"/>
<path d="M62.200 13.500q3 .2 2.800 3.600" stroke="${K}" stroke-width="1.300" fill="none" stroke-linecap="round"/><rect x="63.700" y="16.500" width="2.200" height="3.800" rx="1" fill="${K}"/>
${lampF(63, 29.3)}${lampR(24)}
${accSvg(a)}</g>${wh(15)}${wh(55.5)}`;
}
export function dibujaGuagua(c: string, o: OpcionesGuagua = {}) {
  return `<svg class="rk ${o.fly ? "fly" : ""} ${o.dead ? "dead" : ""} ${o.pinch ? "pinch" : ""} ${o.fog ? "fog" : ""}" viewBox="-8 -12 76 54" aria-hidden="true">${interiorGuagua(c, o)}</svg>`;
}
export const motors = (n: number, max: number) => {
  if (Math.max(n, max) > 5)
    return `<span class="mot mx" aria-label="${n} ruedas"><i class="${n ? "on" : ""}"></i><em>×${n}</em></span>`;
  let h = '<span class="mot" aria-label="' + n + ' ruedas">';
  for (let i = 0; i < Math.max(n, max); i++) h += `<i class="${i < n ? "on" : ""}"></i>`;
  return h + "</span>";
};
export const POT = `<path d="M12 27C10 16 19 9 30 10C40 8 51 14 52 26C54 38 45 46 32 45C20 46 13 38 12 27Z" fill="#a8683c"/><path d="M15 25C15 16 22 12 31 12.500C41 11 48 17 48.500 25C44 33 22 35 15 25Z" fill="#cc8a55"/><path d="M20 19C23 15.500 28 14.500 32 15" stroke="#f0c090" stroke-width="2.600" stroke-linecap="round" fill="none"/><g fill="#7a4526"><ellipse cx="24" cy="26" rx="2" ry="1.300"/><ellipse cx="38" cy="21" rx="2" ry="1.300"/><ellipse cx="42" cy="33" rx="2.200" ry="1.400"/><ellipse cx="29" cy="37" rx="2" ry="1.300"/></g><g fill="#fff"><circle cx="31" cy="25" r="1"/><circle cx="19" cy="31" r="1"/><circle cx="36" cy="30" r="1"/><circle cx="45" cy="26" r="1"/></g>`;
export const meteor = `<svg class="met" viewBox="0 -8 64 56" aria-hidden="true"><path class="steam" d="M22 7C18 1 26 -1 22 -7M32 6C28 0 36 -2 32 -8M42 7C38 1 46 -1 42 -7" stroke="#e8702a" stroke-width="2.800" fill="none" stroke-linecap="round"/>${POT}</svg>`;
export const TI = [
  '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C3 9 9 3 21 3C21 15 15 21 6 19" fill="#2fa56a"/><path d="M4 21C7 14 11 10 16 8" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/></svg>',
  '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#f08a24" stroke-width="4.600" stroke-linecap="round" fill="none"><path d="M12 21V5"/><path d="M12 15H6.500V10M12 13h5.500V8"/></g></svg>',
];
