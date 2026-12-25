/* Dibujos de San Borondón: lo que se recoge, los terrenos y las piezas */
export const COSAS = ["madera", "barro", "queso", "papas", "piedra"];
const D = [
  // madera
  '<path d="M4 9l13-4 4 3-13 5Z" fill="#c98a4b"/><path d="M4 9l4 4v7l-4-4Z" fill="#7b4a20"/><path d="M8 13l13-5v6L8 20Z" fill="#a5672f"/><ellipse cx="6" cy="14.500" rx="1.300" ry="2.300" fill="#e4bd84"/>',
  // barro
  '<path d="M2 14h9v6H2zM13 14h9v6h-9zM7.500 6h9v6h-9z" fill="#c9553a"/><path d="M2 14h9v2H2zM13 14h9v2h-9zM7.500 6h9v2h-9z" fill="#e57d5e"/>',
  // queso
  '<path d="M2 14L17 6q5 2 5 8Z" fill="#ffe08a"/><path d="M2 14h20v6H2z" fill="#f3b93a"/><circle cx="8" cy="17" r="1.500" fill="#c98a1c"/><circle cx="15" cy="17.500" r="1.900" fill="#c98a1c"/><circle cx="15" cy="11" r="1.300" fill="#e0a52c"/>',
  // papas
  '<ellipse cx="9" cy="14" rx="7" ry="5.500" fill="#b9803f" transform="rotate(-18 9 14)"/><ellipse cx="16" cy="15.500" rx="6" ry="4.800" fill="#d9a560" transform="rotate(14 16 15.500)"/><g fill="#7b4f1f"><circle cx="7" cy="13" r=".9"/><circle cx="10" cy="11" r=".9"/><circle cx="15" cy="14.500" r=".9"/><circle cx="18" cy="16.500" r=".9"/></g>',
  // piedra
  '<path d="M3 19l2-9 6-5 7 3 4 11Z" fill="#8a94a8"/><path d="M11 5l7 3 4 11h-9Z" fill="#657087"/><path d="M5 10l6-5 1 7-4 3Z" fill="#aab3c4"/>',
];
export const cosa = (i: number) => `<svg class="cosa" viewBox="0 0 24 24" aria-hidden="true">${D[i]}</svg>`;
/* fondo y dibujo de cada terreno, en un hexágono de radio 1 */
export const TERRENO = [
  // monteverde
  [
    "#2f8a57",
    '<g fill="#1b6239"><circle cx="-.42" cy="-.42" r=".21"/><circle cx=".42" cy="-.42" r=".21"/><circle cx="0" cy="-.6" r=".23"/></g><g fill="#247547"><circle cx="-.2" cy="-.45" r=".19"/><circle cx=".22" cy="-.47" r=".19"/></g>',
  ],
  // barranco
  [
    "#cf6a45",
    '<path d="M-.6-.3q.2-.28.4 0t.4 0 .4 0" fill="none" stroke="#9c4527" stroke-width=".09" stroke-linecap="round"/><path d="M-.45-.55q.2-.24.4 0t.45 0" fill="none" stroke="#e99a78" stroke-width=".08" stroke-linecap="round"/>',
  ],
  // pastos, con su cabra
  [
    "#9ccb5a",
    '<g fill="#fff"><rect x="-.28" y="-.62" width=".46" height=".22" rx=".1"/><path d="M.12-.66l.2-.08.1.1-.06.1-.18.02Z"/></g><path d="M-.2-.42v.16M.08-.42v.16M.2-.74l-.06-.13M.27-.75l.02-.13" stroke="#5a4a38" stroke-width=".05" stroke-linecap="round"/>',
  ],
  // huertas de papas
  [
    "#e2b04a",
    '<g fill="none" stroke="#a87524" stroke-width=".07" stroke-linecap="round"><path d="M-.52-.3h1.040M-.45-.48h.9M-.3-.66h.6"/></g><g fill="#3f7a35"><circle cx="-.3" cy="-.33" r=".07"/><circle cx="0" cy="-.33" r=".07"/><circle cx=".3" cy="-.33" r=".07"/><circle cx="-.15" cy="-.51" r=".07"/><circle cx=".17" cy="-.51" r=".07"/></g>',
  ],
  // riscos
  [
    "#9aa5b8",
    '<path d="M-.6-.24l.32-.46.16.18.2-.3.46.58Z" fill="#657087"/><path d="M-.28-.7l.16.18-.1.14-.16-.02ZM.08-.82l.19.24-.14.1-.18-.05Z" fill="#fff"/>',
  ],
  // el volcán
  [
    "#4a3f4c",
    '<path d="M-.62-.02l.4-.6h.44l.4.6Z" fill="#2c242e"/><path d="M-.22-.62h.44L.1-.36 0-.5l-.1.22Z" fill="#ff6a35"/><path d="M-.08-.7q-.14-.12.02-.2M.1-.7q.14-.12 0-.2" stroke="#c9bfca" stroke-width=".06" fill="none" stroke-linecap="round"/>',
  ],
];
/* la calima: una nube de polvo del Sáhara */
export const CALIMA =
  '<g class="calima"><ellipse cx="0" cy=".28" rx=".62" ry=".3" fill="#d9a45c" stroke="#8a5a1e" stroke-width=".05"/><circle cx="-.26" cy=".1" r=".26" fill="#e6b872"/><circle cx=".14" cy="0" r=".32" fill="#e6b872"/><circle cx=".38" cy=".2" r=".2" fill="#e6b872"/><path d="M-.42.3h.5M-.1.42h.5M.2.24h.24" stroke="#8a5a1e" stroke-width=".06" stroke-linecap="round"/></g>';
export const CASA = "M-.23.22V-.06L0-.27.23-.06V.22Z";
export const PUEBLO = "M-.36.25V-.06l.2-.17.2.17v.02h.06V-.42l.12-.13.12.13v.67Z";
export const ICARTA: Record<string, string> = {
  alisio:
    '<path d="M3 9h11q4 0 4-3t-3-3-3 2M3 13h15q3 0 3 3t-3 3-3-2M3 17h7" stroke="#0f5c8c" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  tesoro:
    '<path d="M3 11h18v9H3z" fill="#a5672f"/><path d="M3 11q0-6 5-6h8q5 0 5 6Z" fill="#c98a4b"/><path d="M10 10h4v5h-4z" fill="#ffc629"/>',
  caminos:
    '<path d="M7 21L10 3h4l3 18Z" fill="#8a94a8"/><path d="M12 5v3M12 11v3M12 17v3" stroke="#fff" stroke-width="1.800"/>',
  cosecha:
    '<path d="M3 11h18l-3 9H6Z" fill="#c98a4b"/><circle cx="8" cy="9" r="3.500" fill="#d63d2f"/><circle cx="15" cy="8.500" r="3.800" fill="#ffc629"/><circle cx="11.500" cy="6" r="3" fill="#2fa56a"/>',
  acaparar:
    '<path d="M6 9q-4 11 6 11T18 9Z" fill="#e4bd84"/><path d="M8 4h8l-2 5h-4Z" fill="#c98a4b"/><path d="M7.500 9h9" stroke="#7b4a20" stroke-width="2"/><path d="M12 12v5M9.500 14.500h5" stroke="#7b4a20" stroke-width="1.800" stroke-linecap="round"/>',
};
export const icarta = (t: string) =>
  `<svg class="cosa" viewBox="0 0 24 24" aria-hidden="true">${ICARTA[t]}</svg>`;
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
  `<svg class="dado" viewBox="-12 -12 24 24" aria-hidden="true"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#fff" stroke="#17253f" stroke-width="1.500"/><g fill="#17253f">${PUNTOS[n].map(([x, y]) => `<circle cx="${x * 5.5}" cy="${y * 5.5}" r="2.100"/>`).join("")}</g></svg>`;
