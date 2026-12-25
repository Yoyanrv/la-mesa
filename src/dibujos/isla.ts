/* Dibujos de San Borondón: materiales, terrenos, piezas, cartas y dados. Todo hecho para este juego */
export const COSAS = ["madera", "ladrillo", "lana", "trigo", "mineral"];
/* color de la carta de cada material: claro y oscuro */
export const TINTE = [
  ["#5fb06f", "#1f6b3c"],
  ["#e88b5d", "#a8432a"],
  ["#c5e88a", "#6ea53a"],
  ["#ffdc6b", "#d1930f"],
  ["#b9c3d4", "#65718a"],
];
const D = [
  '<path d="M3 15l12-7 5 2-12 8Z" fill="#c98a4b"/><path d="M3 15l5 3v3l-5-3Z" fill="#7b4a20"/><path d="M8 18l12-8v3L8 21Z" fill="#9a5f2c"/><path d="M4 9l12-6 4 2-12 7Z" fill="#d99b5a"/><path d="M4 9l4 3v3l-4-3Z" fill="#7b4a20"/><path d="M8 12l12-7v3L8 15Z" fill="#a5672f"/><ellipse cx="6" cy="12" rx="1" ry="1.700" fill="#f0cd98"/><ellipse cx="5.500" cy="18" rx="1" ry="1.700" fill="#f0cd98"/>',
  '<path d="M2 14h9v6H2zM13 14h9v6h-9zM7.500 6h9v6h-9z" fill="#b5432c"/><path d="M2 14h9v2.200H2zM13 14h9v2.200h-9zM7.500 6h9v2.200h-9z" fill="#ec8763"/>',
  '<path d="M6 17v4M10 18v3M15 18v3M18 16v5" stroke="#4a3a2a" stroke-width="1.700" stroke-linecap="round"/><path d="M5 9q1-3 4-2.500Q11 4 14 5.500q4-1 5 2.500 3 1.500 1.500 5 .5 4-4 4.500-3 2-6 .5-4 1-5-2.500-3-2.500-.5-6.500Z" fill="#fffdf4"/><path d="M8 13q2 2 4 0M13 9q2 2 4 0" stroke="#d8d2bd" stroke-width="1.200" fill="none"/><path d="M2 9q0-3 3-2.500 2.500.5 2 4-.500 3-2.500 3T2 9Z" fill="#4a3a2a"/>',
  '<path d="M12 22V8M7 22q0-7-3-11M17 22q0-7 3-11" stroke="#b57f14" stroke-width="1.500" fill="none" stroke-linecap="round"/><g fill="#f0b21f"><path d="M12 1q3 4 0 8-3-4 0-8ZM9 6q3 1 3 5-3-1-3-5ZM15 6q-3 1-3 5 3-1 3-5Z"/><path d="M3 4q3 3 1 7-3-3-1-7ZM21 4q-3 3-1 7 3-3 1-7ZM1 9q3 0 4 4-3 0-4-4ZM23 9q-3 0-4 4 3 0 4-4Z"/></g><path d="M8 16h8" stroke="#a8432a" stroke-width="2.200" stroke-linecap="round"/>',
  '<path d="M2 20l4-9 5-6 6 4 5 11Z" fill="#7b88a0"/><path d="M11 5l6 4 5 11h-8Z" fill="#56627a"/><path d="M6 11l5-6 1 8-5 3Z" fill="#b4bfd1"/><path d="M12 13l5-4 1 6-4 5Z" fill="#8f9bb2"/><path d="M4 20l3-4 4 4Z" fill="#dfe6f0"/>',
];
export const cosa = (i: number) => `<svg class="cosa" viewBox="0 0 24 24" aria-hidden="true">${D[i]}</svg>`;
/* una carta de material, boca arriba o boca abajo */
export const naipe = (i: number, extra = "") =>
  `<span class="naipe" style="--n1:${TINTE[i][0]};--n2:${TINTE[i][1]}">${cosa(i)}${extra}</span>`;
export const DORSO = `<span class="naipe dorsal"><svg class="cosa" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 5v10l-9 5-9-5V7Z" fill="none" stroke="#ffe08a" stroke-width="1.600"/><path d="M6 15l4-6 2 3 2-4 4 7Z" fill="#ffe08a"/></svg></span>`;

/* piezas sueltas de los terrenos, que se repiten con <use> */
const PIEZAS = `<g id="i-pino"><ellipse cx="0" cy=".04" rx=".13" ry=".04" fill="#0d3d22" fill-opacity=".45"/><path d="M-.02 0h.04v-.08h-.04z" fill="#5a3a1e"/><path d="M-.15-.06L0-.27.15-.06Z" fill="#175c34"/><path d="M-.12-.17L0-.36.12-.17Z" fill="#23794a"/><path d="M-.08-.28L0-.43.08-.28Z" fill="#34965d"/></g>
<g id="i-oveja"><ellipse cx="0" cy=".12" rx=".17" ry=".03" fill="#3d6a1c" fill-opacity=".45"/><path d="M-.09.02V.12M.08.02V.12" stroke="#4a3a2a" stroke-width=".035" stroke-linecap="round"/><path d="M-.16-.03q-.02-.12.08-.12.06-.07.13-.02.1-.03.12.07.04.1-.05.13-.12.05-.2.01-.08 0-.08-.07Z" fill="#fffdf4"/><circle cx="-.17" cy="-.07" r=".058" fill="#4a3a2a"/></g>
<g id="i-trigo"><path d="M-.14.1q0-.16-.03-.24M-.05.1V-.18M.04.1q0-.16.02-.26M.13.1q0-.14.04-.22" stroke="#a87414" stroke-width=".03" fill="none" stroke-linecap="round"/><g fill="#ffe89a"><ellipse cx="-.17" cy="-.18" rx=".032" ry=".075"/><ellipse cx="-.05" cy="-.22" rx=".032" ry=".08"/><ellipse cx=".06" cy="-.2" rx=".032" ry=".08"/><ellipse cx=".18" cy="-.16" rx=".032" ry=".075"/></g></g>
<g id="i-pico"><path d="M-.3.12L-.04-.32.08-.2.3.12Z" fill="#66738c"/><path d="M-.04-.32L.08-.2.3.12H.02Z" fill="#48546b"/><path d="M-.14-.15L-.04-.32.08-.2.02-.12-.04-.17-.09-.1Z" fill="#fff"/></g>
<g id="i-barro"><path d="M-.26.1Q-.2-.16 0-.17T.27.1Z" fill="#9c3f22"/><path d="M-.2-.02Q0-.1.21-.02M-.24.05Q0-.03.25.05" stroke="#e79a72" stroke-width=".03" fill="none"/></g>
<g id="i-duna"><path d="M-.3.08Q-.1-.16.06-.02.16-.1.32.08Z" fill="#d6b06a"/><path d="M-.3.08Q-.1-.16.06-.02-.02.02 0 .08Z" fill="#f4dfab"/></g>
<g id="i-palma"><path d="M0 .1Q.03-.08-.01-.2" stroke="#7b4a20" stroke-width=".045" fill="none"/><path d="M-.01-.2q-.14-.1-.2.04M-.01-.2q.14-.1.2.04M-.01-.2q-.06-.16-.17-.12M-.01-.2q.06-.16.17-.12" stroke="#2f8a57" stroke-width=".05" fill="none" stroke-linecap="round"/></g>`;
const grad = (id: string, a: string, b: string) =>
  `<radialGradient id="${id}" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const SUELO = [
  ["#4fae66", "#1d6b3d"],
  ["#e58a58", "#b04c2a"],
  ["#b9ea78", "#76b83c"],
  ["#ffd866", "#d99c1a"],
  ["#bcc6d6", "#7f8ba1"],
  ["#f8e7b8", "#dcbc78"],
];
export const CANTO = ["#124527", "#6f2b15", "#4d7d23", "#94660c", "#4c566a", "#a5854a"];
export const DEFS = `<defs>${SUELO.map(([a, b], i) => grad("suelo" + i, a, b)).join("")}${grad("mar", "#6cc0e2", "#2c83b8")}${PIEZAS}</defs>`;
/* cada dibujo suelto: cuál, dónde dentro del terreno y a qué tamaño */
export type Suelto = [id: string, x: number, y: number, s: number];
const pon = (id: string, L: number[][]): Suelto[] => L.map(([x, y, s = 1]) => [id, x, y, s]);
/* lo que hay en cada terreno, alrededor del número */
export const TERRENO: Suelto[][] = [
  pon("pino", [
    [-0.18, -0.42, 0.9],
    [0.2, -0.45, 0.95],
    [-0.52, -0.2],
    [0.52, -0.18],
    [-0.62, 0.18, 0.95],
    [0.63, 0.2, 0.95],
    [-0.4, 0.55],
    [0.42, 0.56],
    [0, 0.74, 0.95],
  ]),
  pon("barro", [
    [0, -0.6, 0.95],
    [-0.5, -0.24],
    [0.5, -0.24, 0.9],
    [-0.46, 0.46],
    [0.46, 0.46],
    [0, 0.72, 0.8],
  ]),
  pon("oveja", [
    [-0.02, -0.6, 1.1],
    [-0.52, -0.16, 1.1],
    [0.54, -0.2],
    [0.46, 0.42, 1.2],
    [-0.38, 0.5, 1.15],
  ]),
  pon("trigo", [
    [-0.22, -0.52],
    [0.22, -0.52],
    [-0.58, -0.12],
    [0.58, -0.12],
    [-0.54, 0.34],
    [0.54, 0.34],
    [-0.2, 0.62],
    [0.2, 0.62],
  ]),
  pon("pico", [
    [0, -0.52, 1.15],
    [-0.5, -0.12, 0.95],
    [0.5, -0.12, 0.95],
    [-0.42, 0.52],
    [0.42, 0.54, 1.05],
  ]),
  [
    ...pon("duna", [
      [0, -0.52, 1.2],
      [-0.46, 0, 1],
      [0.44, 0.06, 1.1],
      [-0.2, 0.52, 1.2],
    ]),
    ...pon("palma", [
      [0.46, 0.52, 1.4],
      [-0.3, -0.24, 1.1],
    ]),
  ],
];
/* el ladrón: sin cara, con capucha */
export const LADRON =
  '<g class="ladron"><ellipse cx="0" cy=".3" rx=".26" ry=".08" fill="#000" fill-opacity=".35"/><path d="M-.24.3Q-.26-.02-.1-.14L.1-.14Q.26-.02.24.3Q0 .38-.24.3Z" fill="#23262f"/><path d="M0-.14L.1-.14Q.26-.02.24.3Q.12.35 0 .35Z" fill="#12141a"/><path d="M-.17-.16Q-.2-.46 0-.5.2-.46.17-.16 0-.06-.17-.16Z" fill="#343947"/><path d="M-.1-.2Q-.12-.37 0-.38.12-.37.1-.2 0-.13-.1-.2Z" fill="#08090c"/><circle cx="-.045" cy="-.26" r=".024" fill="#ffcf3a"/><circle cx=".045" cy="-.26" r=".024" fill="#ffcf3a"/><path d="M.12.02Q.34 0 .36.18.34.3.2.28.06.26.12.02Z" fill="#a5672f"/><path d="M.16.02l.08-.06.04.08" stroke="#6b3f17" stroke-width=".035" fill="none"/></g>';
/* casa y ciudad con volumen: el color es el de cada jugador y las sombras van encima */
export const poblado = (c: string) =>
  `<ellipse cx=".03" cy=".22" rx=".3" ry=".09" fill="#000" fill-opacity=".3"/><g stroke="#17253f" stroke-width=".045" stroke-linejoin="round"><path d="M-.22.2V-.06L-.06-.26.1-.06V.2Z" fill="${c}"/><path d="M.1.2V-.06L.24-.12V.14Z" fill="${c}"/><path d="M-.06-.26L.1-.06.24-.12.09-.31Z" fill="${c}"/></g><path d="M.1.2V-.06L.24-.12V.14Z" fill="#000" fill-opacity=".28"/><path d="M-.06-.26L.1-.06.24-.12.09-.31Z" fill="#fff" fill-opacity=".35"/><path d="M-.11.2V.06h.1V.2Z" fill="#17253f" fill-opacity=".75"/>`;
export const ciudad = (c: string) =>
  `<ellipse cx=".04" cy=".26" rx=".42" ry=".11" fill="#000" fill-opacity=".3"/><g stroke="#17253f" stroke-width=".045" stroke-linejoin="round"><path d="M-.06.24V-.34L.09-.54.24-.34V.24Z" fill="${c}"/><path d="M.24.24V-.34L.36-.4V.17Z" fill="${c}"/><path d="M.09-.54L.24-.34.36-.4.21-.59Z" fill="${c}"/><path d="M-.38.24V-.02L-.22-.18-.06-.02V.24Z" fill="${c}"/><path d="M-.22-.18L-.06-.02V-.14L-.14-.22Z" fill="${c}"/></g><path d="M.24.24V-.34L.36-.4V.17Z" fill="#000" fill-opacity=".28"/><path d="M.09-.54L.24-.34.36-.4.21-.59Z" fill="#fff" fill-opacity=".35"/><g fill="#17253f" fill-opacity=".75"><path d="M-.27.24V.1h.1V.24ZM.04-.2h.1v.1h-.1ZM.04.02h.1v.1h-.1Z"/></g>`;
/* el barco de cada puerto, con lo que cambia en la vela */
export const barco = (t: number) =>
  `<ellipse cx="0" cy=".27" rx=".36" ry=".07" fill="#063b63" fill-opacity=".4"/><path d="M-.02-.4V.14" stroke="#5a3a1e" stroke-width=".05"/><path d="M.02-.4Q.36-.24.28.08H.02Z" fill="#fffaf0" stroke="#17253f" stroke-width=".025"/><path d="M-.05-.34Q-.3-.14-.26.08H-.05Z" fill="#f3e3c4" stroke="#17253f" stroke-width=".025"/><path d="M-.36.1H.36Q.3.29.16.29H-.16Q-.3.29-.36.1Z" fill="#8a5426" stroke="#17253f" stroke-width=".03"/>${
    t < 0
      ? ""
      : `<circle cx="0" cy="-.14" r=".2" fill="#fff" stroke="#17253f" stroke-width=".025"/><svg x="-.15" y="-.29" width=".3" height=".3" viewBox="0 0 24 24">${D[t]}</svg>`
  }<rect x="-.21" y=".12" width=".42" height=".21" rx=".07" fill="#17253f"/><text y=".28" text-anchor="middle" font-size=".19" font-weight="800" fill="#fff">${t < 0 ? "3:1" : "2:1"}</text>`;

const ICARTA: Record<string, string> = {
  alisio:
    '<path d="M6 21q0-6 4-7l-3-1-3 1 2-6 5-5 4 1 3 5v5q-1 3 1 7Z" fill="#fff"/><path d="M11 3l4 1 3 5v5q-1 3 1 7h-6q3-8-2-18Z" fill="#cfd5e6"/><circle cx="10.500" cy="8" r="1" fill="#17253f"/>',
  tesoro:
    '<path d="M12 2l3 6.500 7 .8-5.200 4.700 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8Z" fill="#ffe08a"/>',
  caminos:
    '<path d="M6 22L10 2h4l4 20Z" fill="#fff"/><path d="M12 4v3M12 10v4M12 17v4" stroke="#5a2f8a" stroke-width="1.800"/>',
  cosecha:
    '<path d="M3 12h18l-3 9H6Z" fill="#e0b070"/><circle cx="8" cy="9" r="3.500" fill="#ff8b7d"/><circle cx="15" cy="8.500" r="3.800" fill="#ffe08a"/><circle cx="11.500" cy="6" r="3" fill="#8fe0b0"/>',
  acaparar:
    '<path d="M2 9l5 5 5-9 5 9 5-5-2 11H4Z" fill="#ffe08a"/><circle cx="12" cy="4" r="1.800" fill="#fff"/><circle cx="2.500" cy="8" r="1.500" fill="#fff"/><circle cx="21.500" cy="8" r="1.500" fill="#fff"/>',
};
export const icarta = (t: string) =>
  `<span class="naipe sorpresa"><svg class="cosa" viewBox="0 0 24 24" aria-hidden="true">${ICARTA[t]}</svg></span>`;
/* iconos del marcador y de los botones, en una tinta */
const LINEA: Record<string, string> = {
  pista: '<path d="M4 19L20 5" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  casa: '<path d="M4 21V11l8-8 8 8v10Z" fill="currentColor"/>',
  pueblo: '<path d="M2 21v-9l5-4 4 3V6l5-4 5 4v15Z" fill="currentColor"/>',
  compra:
    '<rect x="3" y="5" width="12" height="16" rx="2" fill="currentColor" transform="rotate(-8 9 13)"/><rect x="9" y="3" width="12" height="16" rx="2" fill="currentColor" stroke="#fff" stroke-width="1.500" transform="rotate(8 15 11)"/>',
  trato:
    '<path d="M3 8h14l-4-5M21 16H7l4 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  alisio: '<path d="M5 22q0-6 5-8l-3-1-3 1 2-6 5-6 5 2 3 6v5q-1 3 1 7Z" fill="currentColor"/>',
  mano: '<rect x="5" y="2" width="14" height="20" rx="3" fill="currentColor"/>',
};
export const linea = (k: string) =>
  `<svg class="lin" viewBox="0 0 24 24" aria-hidden="true">${LINEA[k]}</svg>`;

const PUNTOS = [
  [],
  [[0, 0]],
  [
    [-1, -1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ],
  [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [0, 0],
  ],
  [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, 0],
    [1, 0],
  ],
];
export const dado = (n: number) =>
  `<svg class="dado" viewBox="-12 -12 24 24" aria-hidden="true"><rect x="-12" y="-12" width="24" height="24" rx="4.500" fill="#fffaf0"/><rect x="-11.300" y="-11.300" width="22.600" height="22.600" rx="4" fill="none" stroke="#d9c9a6" stroke-width="1.400"/><g fill="${n === 1 ? "#c3281b" : "#17253f"}">${PUNTOS[n].map(([x, y]) => `<circle cx="${x * 5.6}" cy="${y * 5.6}" r="${n === 1 ? 3.2 : 2.3}"/>`).join("")}</g></svg>`;
/* un dado de verdad, con sus seis caras; GIRO dice cómo girarlo para que quede esa arriba */
const LADO = [
  "",
  "rotateY(0deg)",
  "rotateY(90deg)",
  "rotateX(90deg)",
  "rotateX(-90deg)",
  "rotateY(-90deg)",
  "rotateY(180deg)",
];
export const GIRO = [
  [0, 0],
  [0, 0],
  [0, -90],
  [-90, 0],
  [90, 0],
  [0, 90],
  [0, 180],
];
export const cubo = (n: number) =>
  `<span class="cubo" style="transform:rotateX(${GIRO[n][0]}deg) rotateY(${GIRO[n][1]}deg)">${[1, 2, 3, 4, 5, 6].map((k) => `<i style="transform:${LADO[k]} translateZ(calc(var(--d)/2))">${dado(k)}</i>`).join("")}</span>`;
