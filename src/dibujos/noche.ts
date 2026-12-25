import type { RolNoche } from "../tipos";
import { busto, cejas, sonrisa, OJOS } from "./personajes";

/* Los papeles de Tibicenas */
const TIBICENA =
  '<svg class="pj-r" viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0h120v120H0z" fill="#3b1420"/><circle cx="60" cy="50" r="44" fill="#a3271b"/><path d="M8 120C10 92 24 80 40 76h40c16 4 30 16 32 44Z" fill="#17131c"/><path d="M20 98l-9-7 13 0M26 88l-6-9 13 4M94 98l15-7-14 0M94 88l6-9-13 4" fill="#17131c"/><path d="M31 47L24 6l24 21h24L96 6l-7 41c5 16-3 27-12 32l-6 17q-11 9-22 0l-6-17C34 74 26 63 31 47Z" fill="#241d2b"/><path d="M34 38L29 17l13 13ZM86 38l5-21-13 13Z" fill="#5d2733"/><path d="M50 62h20l5 20-6 13q-9 7-18 0l-6-13Z" fill="#372c40"/><path d="M53 67h14q-1 8-7 9-6-1-7-9Z" fill="#0c090f"/><path d="M48 86q12 9 24 0" stroke="#0c090f" stroke-width="2.500" fill="none"/><path d="M51 88l3 8 3-7ZM63 89l3 7 3-8Z" fill="#fff"/><path d="M37 49l18 6q-3 9-10 8t-8-14ZM83 49l-18 6q3 9 10 8t8-14Z" fill="#ffcf3a"/><path d="M47 54l1 7M73 54l-1 7" stroke="#8d1410" stroke-width="3" stroke-linecap="round"/></svg>';
export const PAPEL_NOCHE: Record<RolNoche, string> = {
  tibicena: TIBICENA,
  zahori: busto({
    f: "#d8cdee",
    p: "#e3b591",
    r: "#4b3a7a",
    detras: '<path d="M27 96C20 40 38 18 60 18S100 40 93 96Z" fill="#6a52a6"/>',
    ropa: '<path d="M46 87q14 15 28 0" stroke="#ffc629" stroke-width="4" fill="none"/><path d="M60 98l5 8-5 8-5-8Z" fill="#8fd6e8"/>',
    ojos: OJOS + cejas("#4a2f1d"),
    boca: sonrisa(),
    encima:
      '<path d="M33 60C31 32 44 24 60 24S89 32 87 60C83 44 74 38 60 38S37 44 33 60Z" fill="#7f66be"/><path d="M60 26l3 5-3 5-3-5Z" fill="#ffc629"/>',
  }),
  santiguadora: busto({
    f: "#cfeceb",
    p: "#eec3a0",
    r: "#24504f",
    detras: '<path d="M31 64C27 30 45 21 60 21S93 30 89 64Z" fill="#dfe3ea"/>',
    ropa: '<path d="M26 98L60 118 94 98 78 87H42Z" fill="#f3efe4"/><path d="M48 118C44 104 40 98 30 92M42 106l-9 1M38 99l1-8" stroke="#2f8a57" stroke-width="4" stroke-linecap="round" fill="none"/>',
    ojos: `${OJOS}${cejas("#a8adb8")}`,
    boca: `${sonrisa("#a14a3c")}<path d="M43 68q-2 3-1 6M77 68q2 3 1 6" stroke="#c98f6d" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
    encima:
      '<path d="M34 52C34 30 46 25 60 25S86 30 86 52C79 41 71 37 60 37S41 41 34 52Z" fill="#26262c"/><path d="M34 50c-5 16-4 28 2 38l5-6c-5-9-6-18-4-32ZM86 50c5 16 4 28-2 38l-5-6c5-9 6-18 4-32Z" fill="#26262c"/>',
  }),
  cabrero: busto({
    f: "#e6dcb6",
    p: "#c98a5c",
    r: "#f1ead6",
    ropa: '<path d="M13 120C14 98 30 88 46 87L60 104 74 87c16 1 32 11 33 33Z" fill="#8a5a33"/><path d="M98 120V62q0-12-10-10" stroke="#5a3a1e" stroke-width="5" fill="none" stroke-linecap="round"/>',
    ojos: OJOS + cejas("#3b2a1c"),
    boca: `<path d="M38 64c2 16 11 24 22 24s20-8 22-24c-5 5-9 4-13 2-5-3-13-3-18 0-4 2-8 3-13-2Z" fill="#6e6a66"/>${sonrisa("#f0d8c4")}`,
    encima:
      '<path d="M37 36C37 16 83 16 83 36Z" fill="#6d5a45"/><path d="M37 30h46v6H37z" fill="#3a2d21"/><ellipse cx="60" cy="37" rx="35" ry="5.500" fill="#5b4a38"/>',
  }),
  yerbera: busto({
    f: "#cfe8b5",
    p: "#d9a06f",
    r: "#3d5f2a",
    detras: '<path d="M26 100C18 44 36 16 60 16S102 44 94 100Z" fill="#5d8a3c"/>',
    ropa: '<path d="M46 87q14 15 28 0" stroke="#e7d9a8" stroke-width="4" fill="none"/><path d="M84 120V94M84 104q-10-2-11-11 10 0 11 11ZM84 98q9-3 10-12-9 1-10 12ZM84 112q10-1 13-9-10-1-13 9Z" stroke="#1f3d12" stroke-width="2.500" fill="#8fd05a" stroke-linecap="round"/>',
    ojos: `${OJOS}${cejas("#3b2a1c", -2)}`,
    boca: `${sonrisa("#8c3b2c")}<circle cx="73" cy="66" r="1.600" fill="#5a3620"/>`,
    encima:
      '<path d="M32 62C28 30 42 20 60 20S92 30 88 62C84 44 75 36 60 36S36 44 32 62Z" fill="#79ab4e"/><path d="M36 58q4-14 12-18-2 8-6 10-3 4-6 8ZM84 58q-4-14-12-18 2 8 6 10 3 4 6 8Z" fill="#2b1c12"/>',
  }),
  guanarteme: busto({
    f: "#f3d6a0",
    p: "#c08457",
    r: "#8f5a2c",
    detras: '<path d="M28 92C20 40 40 20 60 20S100 40 92 92Z" fill="#3a2415"/>',
    ropa: '<path d="M14 120C16 98 30 90 44 87L60 112 76 87C90 90 104 98 106 120Z" fill="#b57a3f"/><path d="M44 87L60 112 76 87" stroke="#5a3216" stroke-width="3" fill="none"/><path d="M48 94q12 14 24 0" stroke="#f1e4c4" stroke-width="3.500" stroke-dasharray=".1 6" stroke-linecap="round" fill="none"/>',
    ojos: OJOS + cejas("#2b1a0e", 1),
    boca: `<path d="M38 62c1 20 11 27 22 27s21-7 22-27c-4 5-8 4-12 2-6-3-14-3-20 0-4 2-8 3-12-2Z" fill="#3a2415"/>${sonrisa("#e2a58a")}`,
    encima:
      '<path d="M33 50C32 28 46 21 60 21S88 28 87 50C80 40 72 36 60 36S40 40 33 50Z" fill="#4a2e1a"/><path d="M33 47Q60 31 87 47L86 40Q60 24 34 40Z" fill="#c43c2c"/><path d="M42 40l4-3 3 4 4-4 4 3 3-4 3 4 4-3 4 4 3-4 4 3" stroke="#ffe08a" stroke-width="2" fill="none"/>',
  }),
  comadre: busto({
    f: "#ffd9b8",
    p: "#eab58c",
    r: "#c2447a",
    detras: '<path d="M30 74C24 34 42 20 60 20S96 34 90 74Z" fill="#7a3b22"/>',
    ropa: '<path d="M34 96q26 22 52 0" stroke="#fff" stroke-width="4" stroke-dasharray=".1 7" stroke-linecap="round" fill="none"/>',
    ojos: OJOS + cejas("#6a3018", -2),
    boca: '<path d="M50 68h20q-2 10-10 10t-10-10Z" fill="#7d2b22"/><path d="M52 68h16v3.500H52z" fill="#fff"/>',
    encima:
      '<path d="M34 52C32 28 46 22 60 24 76 20 90 30 86 52 80 42 74 38 66 37 56 44 42 40 34 52Z" fill="#8f4a2c"/><path d="M36 34q24-16 48 0l-3 6q-21-13-42 0Z" fill="#ffc629"/><circle cx="34" cy="70" r="4" fill="none" stroke="#e0b23c" stroke-width="2"/><circle cx="86" cy="70" r="4" fill="none" stroke="#e0b23c" stroke-width="2"/>',
  }),
  vecino: busto({
    f: "#d9ecc6",
    p: "#e7b48c",
    r: "#f7f5ee",
    ropa: '<path d="M14 120C15 98 28 90 44 87L50 120ZM106 120C105 98 92 90 76 87L70 120Z" fill="#0768a9"/>',
    ojos: OJOS + cejas("#5a3620"),
    boca: sonrisa(),
    encima:
      '<path d="M34 50C32 27 48 21 62 22 80 21 88 32 86 50 83 43 80 40 78 36 66 40 52 40 42 36 38 40 36 44 34 50Z" fill="#5a3620"/>',
  }),
};
export const LUNA =
  '<svg class="pj-r" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h120v120H0z" fill="#1b2140"/><circle cx="60" cy="46" r="26" fill="#f7e9b8"/><circle cx="52" cy="40" r="5" fill="#e3d194"/><circle cx="68" cy="52" r="7" fill="#e3d194"/><path d="M-10 120V96l24-18 18 10 20-22 6-13 5 9 9 1-6 9 14 20 22-14 28 20v22Z" fill="#0b0f22"/><g fill="#fff"><circle cx="18" cy="20" r="2"/><circle cx="102" cy="26" r="2.500"/><circle cx="94" cy="62" r="1.600"/><circle cx="22" cy="52" r="1.600"/></g></svg>';
export const NOMBRE_NOCHE: Record<RolNoche, string> = {
  tibicena: "Tibicena",
  zahori: "El Zahorí",
  santiguadora: "La Santiguadora",
  cabrero: "El Cabrero",
  yerbera: "La Yerbera",
  guanarteme: "El Guanarteme",
  comadre: "Comadre",
  vecino: "Vecino",
};

/* la plaza del pueblo: casas canarias alrededor, de día o de noche con las ventanas encendidas */
const casita = (x: number, y: number, w: number, h: number, c: string, noche: boolean, techo = true) => {
  const v = noche ? "#ffd257" : "#5b7fa3";
  return `<g transform="translate(${x} ${y})"><path d="M0 0H${w}V${h}H0Z" fill="${c}"/>${techo ? `<path d="M-5 0L6-16H${w - 6}L${w + 5} 0Z" fill="${noche ? "#5a2a2a" : "#c2573a"}"/>` : `<path d="M-2-5H${w + 2}V0H-2Z" fill="${noche ? "#2b355c" : "#e9e2d0"}"/>`}<path d="M${w * 0.16} ${h * 0.2}h${w * 0.2}v${h * 0.24}h-${w * 0.2}ZM${w * 0.64} ${h * 0.2}h${w * 0.2}v${h * 0.24}h-${w * 0.2}Z" fill="${v}" stroke="${noche ? "#2a1d14" : "#6b4a2b"}" stroke-width="3"/><path d="M${w * 0.4} ${h}V${h * 0.55}h${w * 0.2}V${h}Z" fill="${noche ? "#2a1d14" : "#3f7a5a"}"/></g>`;
};
export function plaza(noche: boolean): string {
  const p = noche ? ["#26305c", "#2d3868", "#232c55"] : ["#fff6e4", "#ffe3b0", "#f7d3c0"];
  return `<svg class="fondo" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="cieloP" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${noche ? "#0a1030" : "#4aa8dd"}"/><stop offset=".6" stop-color="${noche ? "#2a2f63" : "#bfe4ee"}"/></linearGradient><radialGradient id="sueloP" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="${noche ? "#5a5470" : "#ecd3a0"}"/><stop offset="1" stop-color="${noche ? "#1d1f3c" : "#b98f56"}"/></radialGradient><radialGradient id="lumbre"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs><path d="M0 0H1200V900H0Z" fill="url(#cieloP)"/>${
    noche
      ? `<circle cx="850" cy="92" r="52" fill="#f7e9b8"/><circle cx="834" cy="80" r="10" fill="#e3d194"/><circle cx="868" cy="108" r="14" fill="#e3d194"/><g fill="#fff">${[
          [60, 60],
          [170, 120],
          [290, 40],
          [380, 105],
          [520, 50],
          [640, 130],
          [720, 40],
          [980, 60],
          [1090, 130],
          [1150, 40],
          [450, 160],
          [230, 175],
        ]
          .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1.6 + (i % 3)}"/>`)
          .join("")}</g>`
      : '<circle cx="850" cy="96" r="50" fill="#ffd34d"/><g fill="#fff" fill-opacity=".85"><ellipse cx="300" cy="90" rx="90" ry="20"/><ellipse cx="350" cy="74" rx="50" ry="22"/><ellipse cx="1040" cy="150" rx="80" ry="17"/></g>'
  }<path d="M0 260L120 190 210 230 330 130 390 120 430 175 560 215 700 150 780 200 930 140 1010 190 1200 120V420H0Z" fill="${noche ? "#1a2148" : "#7d6a83"}"/><path d="M0 310Q200 240 420 290T820 270T1200 290V460H0Z" fill="${noche ? "#152a38" : "#4f8a54"}"/>${casita(20, 285, 130, 95, p[0], noche)}${casita(170, 262, 104, 112, p[1], noche, false)}${casita(292, 288, 120, 82, p[2], noche)}${casita(430, 270, 96, 94, p[0], noche, false)}<g transform="translate(548 190)"><path d="M0 60H104V176H0Z" fill="${p[0]}"/><path d="M30 0H74V60H30Z" fill="${p[1]}"/><path d="M24 0L52-34 80 0Z" fill="${noche ? "#5a2a2a" : "#c2573a"}"/><path d="M42 18a10 10 0 0 1 20 0v22H42Z" fill="${noche ? "#ffd257" : "#5b4630"}"/><path d="M36 176V122a16 16 0 0 1 32 0v54Z" fill="${noche ? "#2a1d14" : "#6b4a2b"}"/><path d="M52-34v-20M44-46h16" stroke="${noche ? "#c9cfe8" : "#5b4630"}" stroke-width="4"/></g>${casita(676, 272, 110, 94, p[2], noche)}${casita(806, 262, 100, 108, p[0], noche, false)}${casita(926, 286, 124, 86, p[1], noche)}${casita(1070, 268, 110, 108, p[0], noche, false)}<path d="M0 372Q600 340 1200 372V900H0Z" fill="${noche ? "#23254a" : "#c9a66c"}"/><ellipse cx="600" cy="640" rx="560" ry="280" fill="url(#sueloP)"/><g fill="none" stroke="${noche ? "#8a86a8" : "#a37c45"}" stroke-opacity=".35" stroke-width="4"><ellipse cx="600" cy="640" rx="470" ry="232"/><ellipse cx="600" cy="640" rx="340" ry="168"/><ellipse cx="600" cy="640" rx="200" ry="98"/></g>${noche ? '<circle cx="600" cy="640" r="330" fill="url(#lumbre)"/>' : ""}</svg>`;
}
/* la hoguera de la noche */
export const HOGUERA =
  '<svg class="hoguera" viewBox="0 0 80 80" aria-hidden="true"><path d="M14 70l52-12M14 58l52 12" stroke="#5a3418" stroke-width="9" stroke-linecap="round"/><path class="ll" d="M40 6q22 20 20 38T40 64 20 46Q19 34 30 26q-1 8 4 10 8-12 6-30Z" fill="#ff7a2f"/><path class="ll b" d="M41 28q12 11 11 21T40 62 29 50q0-7 6-11 0 5 3 6 4-7 3-17Z" fill="#ffd34d"/></svg>';
export const HUELLA =
  '<svg class="huella" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5.500" ry="4.500"/><ellipse cx="5" cy="10" rx="2.200" ry="3"/><ellipse cx="19" cy="10" rx="2.200" ry="3"/><ellipse cx="9.500" cy="5.500" rx="2.200" ry="3.200"/><ellipse cx="14.500" cy="5.500" rx="2.200" ry="3.200"/></svg>';
