import type { Juego } from "../tipos";
import { plaza } from "./noche";

/* El sitio donde se juega a cada cosa. Va detrás de todo y no se vuelve a dibujar en toda la partida.
   El dibujo se recorta para llenar la pantalla: en el móvil solo se ve el centro, de 340 a 860 */
const lienzo = (d: string) =>
  `<svg class="fondo" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
const grad = (id: string, L: [number, string][]) =>
  `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${L.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const palmera = (x: number, y: number, s: number, tronco: string, hoja: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0Q6-90-6-178L6-180Q20-90 9 0Z" fill="${tronco}"/><g fill="${hoja}"><path d="M0-178Q-60-222-112-150-60-186 0-172Z"/><path d="M0-178Q-46-250-112-222-46-214 0-172Z"/><path d="M0-178Q-14-254-54-268-20-226 0-172Z"/><path d="M0-178Q60-222 112-150 60-186 0-172Z"/><path d="M0-178Q46-250 112-222 46-214 0-172Z"/><path d="M0-178Q14-254 54-268 20-226 0-172Z"/><path d="M0-176Q-34-160-52-100-14-138 2-170ZM0-176Q34-160 52-100 14-138-2-170Z"/></g></g>`;
const casa = (x: number, y: number, w: number, h: number, c: string) =>
  `<g transform="translate(${x} ${y})"><path d="M0 0H${w}V${h}H0Z" fill="${c}"/><path d="M-5 1L7-15H${w - 7}L${w + 5} 1Z" fill="#c2573a"/><path d="M${w * 0.18} ${h * 0.25}h${w * 0.18}v${h * 0.26}h-${w * 0.18}ZM${w * 0.64} ${h * 0.25}h${w * 0.18}v${h * 0.26}h-${w * 0.18}Z" fill="#4d7192"/><path d="M${w * 0.41} ${h * 0.52}h${w * 0.18}V${h}h-${w * 0.18}Z" fill="#2f6b4a"/></g>`;

const chiringuito = () =>
  `${lienzo(
    `<defs>${grad("cCielo", [
      [0, "#3f3a78"],
      [0.45, "#e2676a"],
      [0.8, "#ffb35c"],
      [1, "#ffe0a0"],
    ])}${grad("cMar", [
      [0, "#e98d63"],
      [0.25, "#4a7f96"],
      [1, "#175a70"],
    ])}${grad("cArena", [
      [0, "#e8bd80"],
      [1, "#b98149"],
    ])}</defs><path d="M0 0h1200v430H0z" fill="url(#cCielo)"/><g fill="#fff" fill-opacity=".22"><ellipse cx="260" cy="190" rx="170" ry="12"/><ellipse cx="350" cy="214" rx="110" ry="8"/><ellipse cx="880" cy="150" rx="190" ry="12"/><ellipse cx="620" cy="250" rx="130" ry="8"/></g><circle cx="600" cy="398" r="78" fill="#fff0b8"/><path d="M0 420L70 372 150 392 240 330 320 380 400 418V430H0ZM1200 420L1130 380 1050 396 960 350 880 404 850 430H1200Z" fill="#5c4370"/><path d="M0 420h1200v190H0z" fill="url(#cMar)"/><g class="reflejo" fill="#ffe6a6"><path d="M530 432h140l-10 8H545ZM510 456h180l-16 7H528ZM540 480h130l-12 7H556ZM495 504h200l-20 8H520ZM548 532h110l-10 7h-90ZM520 560h160l-14 8H536Z" fill-opacity=".75"/></g><g stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"><path d="M120 470q20-8 40 0t40 0M320 520q20-8 40 0t40 0M850 480q20-8 40 0t40 0M1000 540q20-8 40 0t40 0"/></g><path d="M0 606Q200 584 420 604T830 598 1200 608V900H0Z" fill="#fff" fill-opacity=".8"/><path d="M0 620Q200 598 420 618T830 612 1200 622V900H0Z" fill="url(#cArena)"/>${palmera(120, 690, 2, "#3a2440", "#2d2142")}${palmera(1090, 700, 2.2, "#3a2440", "#2d2142")}`,
  )}<i class="toldo"></i><i class="bombillas"></i><i class="barra"></i>`;

const radio = () =>
  `${lienzo(
    `<defs>${grad("rPared", [
      [0, "#241436"],
      [1, "#3e2459"],
    ])}<pattern id="rEspuma" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 0h60v60H0z" fill="#2c1a42"/><path d="M0 0L30 30 60 0Z" fill="#3a2456"/><path d="M0 60L30 30 60 60Z" fill="#1f1130"/></pattern><radialGradient id="rLuz" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#ff9a5a" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient></defs><path d="M0 0h1200v900H0z" fill="url(#rPared)"/><path d="M0 0h1200v600H0z" fill="url(#rEspuma)" fill-opacity=".85"/><path d="M0 0h1200v900H0z" fill="url(#rLuz)"/>${[
      90, 930,
    ]
      .map(
        (x) =>
          `<g transform="translate(${x} 250)"><rect width="180" height="330" rx="14" fill="#150b20"/><rect x="8" y="8" width="164" height="314" rx="10" fill="#2a1a3a"/><g class="late"><circle cx="90" cy="216" r="70" fill="#120919"/><circle cx="90" cy="216" r="54" fill="#4b3260"/><circle cx="90" cy="216" r="20" fill="#120919"/></g><g class="late b"><circle cx="90" cy="78" r="42" fill="#120919"/><circle cx="90" cy="78" r="31" fill="#4b3260"/><circle cx="90" cy="78" r="11" fill="#120919"/></g></g>`,
      )
      .join("")}`,
  )}<i class="mesaRadio">${Array.from({ length: 28 }, (_, i) => `<b style="--i:${(i * 7) % 11}"></b>`).join("")}</i>`;

const recado = () =>
  `<i class="corcho"></i>${lienzo(
    `<g transform="translate(150 200) rotate(-24)"><path d="M0 0h230v24H0z" fill="#ffc629"/><path d="M0 8h230v8H0z" fill="#eaa91c"/><path d="M230 0l40 12-40 12Z" fill="#f2cfa0"/><path d="M256 8l14 4-14 4Z" fill="#17253f"/><path d="M-26 0H-6v24h-20q-8 0-8-12t8-12Z" fill="#e56aa6"/><path d="M-6 0H4v24H-6Z" fill="#c9d1dc"/></g><g transform="translate(900 660) rotate(18)"><path d="M0 0h230v24H0z" fill="#d63d2f"/><path d="M0 8h230v8H0z" fill="#b52c20"/><path d="M230 0l40 12-40 12Z" fill="#f2cfa0"/><path d="M256 8l14 4-14 4Z" fill="#d63d2f"/></g><g transform="translate(60 520) rotate(-8)"><path d="M0 0h170v170H0z" fill="#fff3a6"/><path d="M0 0h170v24H0z" fill="#f4df7c"/><circle cx="85" cy="86" r="34" fill="none" stroke="#17253f" stroke-width="6"/><path d="M70 80v4M100 80v4M68 98q17 16 34 0" stroke="#17253f" stroke-width="6" stroke-linecap="round" fill="none"/></g><g transform="translate(980 170) rotate(9)"><path d="M0 0h160v150H0z" fill="#bfe6f5"/><path d="M0 0h160v22H0z" fill="#9fd4e9"/><path d="M30 118L62 60l22 34 14-18 34 42Z" fill="#2f8a57"/><circle cx="112" cy="52" r="13" fill="#ffc629"/></g>`,
  )}`;

const silbo = () =>
  lienzo(
    `<defs>${grad("sCielo", [
      [0, "#58b4e0"],
      [1, "#e3f3ea"],
    ])}${grad("sCumbre", [
      [0, "#3d9a62"],
      [1, "#124a2c"],
    ])}${grad("sCosta", [
      [0, "#c98a56"],
      [1, "#6e3f26"],
    ])}${grad("sFondo", [
      [0, "#a7cfc4"],
      [1, "#2d6b63"],
    ])}</defs><path d="M0 0h1200v900H0z" fill="url(#sCielo)"/><g class="nubes" fill="#fff" fill-opacity=".85"><ellipse cx="420" cy="120" rx="110" ry="22"/><ellipse cx="470" cy="100" rx="60" ry="26"/><ellipse cx="800" cy="190" rx="120" ry="20"/><ellipse cx="760" cy="172" rx="56" ry="24"/></g><path d="M200 420L360 250 470 330 560 240 660 340 760 270 900 400 1000 360V700H200Z" fill="#8fbcc0"/><path d="M280 560L420 380 520 470 610 400 720 500 820 430 960 560V900H280Z" fill="url(#sFondo)"/><path d="M0 120L90 60 190 130 260 110 330 230 380 260 400 420 470 520 480 700 540 900H0Z" fill="url(#sCumbre)"/><path d="M190 130L260 110 330 230 380 260 400 420 470 520 480 700 540 900H400L330 640 290 420 240 300Z" fill="#0e3d24" fill-opacity=".55"/><g stroke="#8fd19f" stroke-opacity=".55" stroke-width="7" fill="none"><path d="M0 330q120-26 260 6M0 420q130-26 290 6M0 520q140-26 320 6M0 630q140-22 340 8"/></g>${casa(70, 250, 80, 56, "#fff6e4")}${casa(170, 352, 70, 50, "#ffe3b0")}<path d="M1200 210L1120 170 1040 250 960 260 900 390 830 440 810 600 740 700 680 900H1200Z" fill="url(#sCosta)"/><path d="M1040 250L960 260 900 390 830 440 810 600 740 700 680 900H820L890 680 920 520 980 380Z" fill="#4d2918" fill-opacity=".55"/><path d="M1200 640Q1060 612 960 660T780 740L720 900H1200Z" fill="#1f7fb5"/><g stroke="#fff" stroke-opacity=".65" stroke-width="6" fill="none" stroke-linecap="round"><path d="M960 720q24-10 48 0t48 0M900 800q24-10 48 0t48 0M1060 790q24-10 48 0t48 0"/></g>${casa(1040, 330, 84, 58, "#fff6e4")}${casa(960, 430, 74, 52, "#f7d3c0")}<g class="niebla" fill="#fff" fill-opacity=".35"><ellipse cx="600" cy="800" rx="230" ry="50"/><ellipse cx="520" cy="850" rx="260" ry="50"/></g>`,
  );

const romeria = () =>
  `${lienzo(
    `<defs>${grad("mCielo", [
      [0, "#3f9fd8"],
      [1, "#fbe6b8"],
    ])}${grad("mCamino", [
      [0, "#d9ad73"],
      [1, "#b57c43"],
    ])}${grad("mCampo", [
      [0, "#6fae4e"],
      [1, "#2f6f3a"],
    ])}</defs><path d="M0 0h1200v900H0z" fill="url(#mCielo)"/><circle cx="820" cy="120" r="46" fill="#ffe07a"/><g class="nubes" fill="#fff" fill-opacity=".9"><ellipse cx="330" cy="130" rx="100" ry="20"/><ellipse cx="380" cy="110" rx="54" ry="24"/><ellipse cx="960" cy="200" rx="100" ry="17"/></g><path d="M0 330L120 230 220 270 340 170 400 160 440 210 560 270 700 190 790 250 930 170 1040 240 1200 170V480H0Z" fill="#a9785f"/><path d="M340 170L400 160 440 210 470 226 400 260Z" fill="#c99a78"/><path d="M0 350Q220 290 460 336T860 320 1200 340V900H0Z" fill="url(#mCampo)"/>${casa(230, 296, 96, 62, "#fff6e4")}${casa(344, 304, 84, 54, "#ffe3b0")}${casa(770, 300, 96, 58, "#f7d3c0")}${casa(884, 292, 100, 66, "#fff6e4")}<g transform="translate(540 214)"><path d="M0 44h120v104H0z" fill="#fffaf0"/><path d="M-8 46L60 10l68 36Z" fill="#c2573a"/><path d="M44 0h32v30H44z" fill="#fffaf0"/><path d="M40 2L60-22 80 2Z" fill="#c2573a"/><path d="M52 6h16v18H52z" fill="#7b4a20"/><path d="M58-40h4v20h-4z M52-34h16v4H52z" fill="#5a3418"/><path d="M42 148v-44a18 18 0 0 1 36 0v44Z" fill="#6b3f1d"/><path d="M12 70h16v24H12zM92 70h16v24H92z" fill="#4d7192"/></g><path d="M572 360h56Q700 470 860 640T1100 900H100Q190 760 340 640T572 360Z" fill="url(#mCamino)"/><path d="M590 372h20q30 200 90 528H500q60-328 90-528Z" fill="#fff" fill-opacity=".1"/><g fill="#24572e"><circle cx="150" cy="470" r="46"/><circle cx="210" cy="490" r="34"/><circle cx="1010" cy="460" r="44"/><circle cx="1070" cy="486" r="36"/></g>${palmera(90, 700, 1.7, "#7b4a20", "#2f7a3c")}${palmera(1120, 690, 1.8, "#7b4a20", "#2f7a3c")}`,
  )}<i class="banderas"></i><i class="lluvia"></i>`;

export const ESCENARIOS: Partial<Record<Juego, (modo: string) => string>> = {
  chiringuito,
  radio,
  recado,
  silbo,
  romeria,
  tibicenas: (modo) => plaza(modo !== "dia"),
  borondon: () => '<i class="tablas"></i>',
};

/* ---- cartas ---- */
const naipe = (d: string) =>
  `<svg class="pj-r" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
/* el impostor: gafas oscuras, bigote postizo y sombrero */
export const IMPOSTOR = naipe(
  '<path d="M0 0h120v120H0z" fill="#7c1d13"/><circle cx="60" cy="58" r="46" fill="#c43c2c"/><path d="M14 120c2-26 18-36 32-38h28c14 2 30 12 32 38Z" fill="#26262c"/><path d="M46 82l14 20 14-20Z" fill="#fff"/><path d="M57 88h6l3 18-6 8-6-8Z" fill="#d63d2f"/><ellipse cx="60" cy="58" rx="25" ry="29" fill="#e2ac82"/><path d="M24 40q36-14 72 0l-4 6q-32-12-64 0Z" fill="#17131c"/><path d="M38 38q2-26 22-26t22 26q-22-8-44 0Z" fill="#26262c"/><path d="M38 33q22-8 44 0v5q-22-8-44 0Z" fill="#ffc629"/><path d="M36 52h20q0 13-10 13T36 52ZM64 52h20q0 13-10 13T64 52Z" fill="#17131c"/><path d="M54 54h12" stroke="#17131c" stroke-width="4"/><path d="M60 70q-8-6-18 3 8 7 18 1 10 6 18-1-10-9-18-3Z" fill="#3a2415"/>',
);
export const INOCENTE = naipe(
  '<path d="M0 0h120v120H0z" fill="#17734a"/><circle cx="60" cy="60" r="46" fill="#2fa56a"/><path d="M36 62l17 17 33-36" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
);
/* de quién es cada palabra de El Silbo */
export const SENAL = [
  '<svg class="sn" viewBox="0 0 48 32" aria-hidden="true"><path d="M2 30L17 6l8 11 6-8 15 21Z" fill="#fff"/><path d="M17 6l8 11-6-2-4 4-4-3Z" fill="#8fd19f"/></svg>',
  '<svg class="sn" viewBox="0 0 48 32" aria-hidden="true"><path d="M3 12q7-9 14 0t14 0 14 0M3 24q7-9 14 0t14 0 14 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
  '<svg class="sn" viewBox="0 0 48 32" aria-hidden="true"><path d="M7 28q-4-10 6-16 6-9 15-5 12 1 13 11 4 6-1 10Z" fill="#8c7f66"/><path d="M14 14q6-6 13-4" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  '<svg class="sn" viewBox="0 0 48 32" aria-hidden="true"><path d="M2 3h14l3 12-5 15H2ZM46 3H32l-3 12 5 15h12Z" fill="#fff"/><path d="M24 4v16M18 15l6 8 6-8" stroke="#ffc629" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
];
/* el reverso de las palabras y de las papeletas */
export const REVERSO_SILBO = naipe(
  '<path d="M0 0h120v120H0z" fill="#1d5a39"/><path d="M14 92l24-44 16 20 12-16 40 40Z" fill="#2f8a57"/><g fill="none" stroke="#ffc629" stroke-width="6" stroke-linecap="round"><path d="M52 34q8-10 16 0M42 24q18-20 36 0"/></g>',
);
