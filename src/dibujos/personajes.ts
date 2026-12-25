import type { Mapa, Rol } from "../tipos";

/* Los personajes de La Romería: bustos planos sobre un mismo cuerpo */
export interface Cara {
  /* fondo, piel y ropa */
  f: string;
  p: string;
  r: string;
  detras?: string;
  ropa?: string;
  ojos?: string;
  boca?: string;
  encima?: string;
}
export const OJOS =
  '<circle cx="50.500" cy="56" r="2.700" fill="#23180f"/><circle cx="69.500" cy="56" r="2.700" fill="#23180f"/>';
export const cejas = (c: string, a = 0) =>
  `<path d="M45 ${49 + a}q5.500-3.500 11 0M64 ${49}q5.500-3.500 11 ${a}" stroke="${c}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`;
export const sonrisa = (c = "#8c3b2c") =>
  `<path d="M51 68q9 8 18 0" stroke="${c}" stroke-width="2.800" fill="none" stroke-linecap="round"/>`;
/* cachorro canario: el sombrero de fieltro negro */
const cachorro = (t = "") =>
  `<g ${t}><path d="M38 33C38 14 82 14 82 33Z" fill="#26262c"/><path d="M52 18q8 5 16 0" stroke="#111116" stroke-width="2.500" fill="none"/><path d="M38 30h44v5H38z" fill="#c43c3c"/><ellipse cx="60" cy="36" rx="35" ry="5.500" fill="#1b1b1f"/></g>`;

const CARAS: Record<Rol, Cara> = {
  abuela: {
    f: "#bfe3d0",
    p: "#eec3a0",
    r: "#2f3a5a",
    detras:
      '<circle cx="60" cy="19" r="12" fill="#e9ebf0"/><path d="M31 62C27 30 45 22 60 22S93 30 89 62Z" fill="#dfe3ea"/>',
    ropa: '<path d="M30 97L60 120 90 97 78 88H42Z" fill="#f3efe4"/><path d="M36 95l24 21 24-21" stroke="#c9a24a" stroke-width="2.500" fill="none"/>',
    ojos: `<g fill="#fff" fill-opacity=".55" stroke="#7a5a2e" stroke-width="2.200"><circle cx="50" cy="56" r="8.500"/><circle cx="70" cy="56" r="8.500"/></g><path d="M58.500 55h3" stroke="#7a5a2e" stroke-width="2.200"/>${OJOS}`,
    boca: `${sonrisa("#a14a3c")}<path d="M43 68q-2 3-1 6M77 68q2 3 1 6" stroke="#c98f6d" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
    encima:
      '<path d="M35 50C36 32 48 29 60 34 72 29 84 32 85 50 79 40 70 38 60 39 50 38 41 40 35 50Z" fill="#eef0f4"/><circle cx="34.500" cy="69" r="2.800" fill="#e0b23c"/><circle cx="85.500" cy="69" r="2.800" fill="#e0b23c"/>',
  },
  suegra: {
    f: "#f2c9cf",
    p: "#f0c8a8",
    r: "#7b1f3a",
    detras:
      '<circle cx="60" cy="18" r="13" fill="#7a2c1d"/><path d="M31 62C27 30 45 22 60 22S93 30 89 62Z" fill="#8c3523"/>',
    ropa: '<path d="M40 90q20 20 40 0" stroke="#fff" stroke-width="4" stroke-dasharray=".1 6" stroke-linecap="round" fill="none"/>',
    ojos: `<g fill="#fff" fill-opacity=".5" stroke="#1d1d28" stroke-width="2.400"><path d="M40 50l6-1h12l-1 10q-7 5-14 0Z"/><path d="M80 50l-6-1H62l1 10q7 5 14 0Z"/></g>${OJOS}${cejas("#5d2115", -4)}`,
    boca: '<path d="M51 69q5-4 9-1 4-3 9 1-9 9-18 0Z" fill="#c3203a"/>',
    encima:
      '<path d="M35 50C36 30 50 28 60 33 72 28 84 32 85 50 80 41 70 37 61 39 50 37 41 40 35 50Z" fill="#a4442e"/><circle cx="34.500" cy="70" r="3.200" fill="#c3203a"/><circle cx="85.500" cy="70" r="3.200" fill="#c3203a"/>',
  },
  nieto: {
    f: "#cfe6f7",
    p: "#e7b48c",
    r: "#ffc629",
    detras: '<path d="M33 56C29 28 46 22 60 22S91 28 87 56Z" fill="#5a3620"/>',
    ropa: '<path d="M20 104h80M17 113h86" stroke="#0768a9" stroke-width="5"/>',
    ojos: `${OJOS}${cejas("#5a3620")}<g fill="#c98457"><circle cx="45" cy="64" r="1.200"/><circle cx="49" cy="66" r="1.200"/><circle cx="71" cy="66" r="1.200"/><circle cx="75" cy="64" r="1.200"/></g>`,
    boca: '<path d="M50 68h20q-2 9-10 9t-10-9Z" fill="#7d2b22"/><path d="M52 68h16v3H52z" fill="#fff"/>',
    encima:
      '<path d="M34 50C33 28 48 22 62 24 78 22 88 34 86 50 82 42 78 39 74 38 70 43 60 43 56 37 52 43 40 41 34 50Z" fill="#6e452a"/><path d="M58 25q-2-9 6-11-2 6 3 10Z" fill="#6e452a"/>',
  },
  vecino: {
    f: "#d9ecc6",
    p: "#d99f75",
    r: "#f7f5ee",
    ropa: '<path d="M14 120C15 98 28 90 44 87L50 120ZM106 120C105 98 92 90 76 87L70 120Z" fill="#a83232"/><circle cx="60" cy="102" r="1.800" fill="#8a8a8a"/><circle cx="60" cy="112" r="1.800" fill="#8a8a8a"/>',
    ojos: `${OJOS}${cejas("#3b2a1c")}`,
    boca: '<path d="M46 70c4-6 10-6 14-3 4-3 10-3 14 3-5 1-10 2-14-1-4 3-9 2-14 1Z" fill="#3b2a1c"/>',
    encima: cachorro(),
  },
  chivato: {
    f: "#d8cdee",
    p: "#e3b591",
    r: "#4a4038",
    ropa: '<path d="M34 92l14-14 12 14-10 20ZM86 92L72 78 60 92l10 20Z" fill="#6b5c4f"/>',
    ojos: `<g fill="#fff"><ellipse cx="50.500" cy="56" rx="6" ry="4.200"/><ellipse cx="69.500" cy="56" rx="6" ry="4.200"/></g><circle cx="54" cy="56" r="2.800" fill="#23180f"/><circle cx="73" cy="56" r="2.800" fill="#23180f"/><path d="M44 50l12 2M64 52l12-3" stroke="#2b2119" stroke-width="2.800" stroke-linecap="round"/>`,
    boca: '<path d="M52 71q9 3 16-4" stroke="#8c3b2c" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="M84 92c-9-1-12-8-13-15l-1-9c0-4 5-4 5.500 0l1 7 9 2c6 2 7 12 1 15Z" fill="#e3b591" stroke="#c18f69" stroke-width="1.500"/>',
    encima:
      '<path d="M40 34C41 15 52 20 60 20S79 15 80 34Z" fill="#6d5a45"/><path d="M40 28h40v6H40z" fill="#3a2d21"/><ellipse cx="60" cy="35" rx="32" ry="5" fill="#5b4a38"/>',
  },
  cunado: {
    f: "#ffe0b8",
    p: "#dda074",
    r: "#e8532f",
    ropa: '<path d="M44 87l16 14 16-14 6 4-14 18-8-8-8 8-14-18Z" fill="#fff"/><path d="M60 101v19" stroke="#b83d1f" stroke-width="2.500"/>',
    ojos: '<path d="M39 51h42v3l-2 8q-8 5-15 0l-2-6h-4l-2 6q-7 5-15 0l-2-8Z" fill="#15151b"/><path d="M45 54l7 6M67 54l7 6" stroke="#5a5a68" stroke-width="2" stroke-linecap="round"/>',
    boca: '<path d="M50 68q12 9 20-2" stroke="#7d2b22" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M69 67l13-5" stroke="#e9cf9a" stroke-width="2.200" stroke-linecap="round"/><path d="M53 77q7 7 14 0l-2 6q-5 3-10 0Z" fill="#33231a"/>',
    encima:
      '<path d="M35 50C32 26 48 20 62 21 80 20 88 32 85 50 82 42 80 38 76 35 64 40 46 38 40 36 37 40 36 44 35 50Z" fill="#33231a"/><path d="M46 28l4 6M56 26l3 7M67 26l2 7" stroke="#5a4030" stroke-width="2" stroke-linecap="round"/>',
  },
  despistado: {
    f: "#cfeceb",
    p: "#efc6a4",
    r: "#5f8f3e",
    detras: '<path d="M33 60C30 32 46 24 60 24S90 32 87 60Z" fill="#c98b3a"/>',
    ropa: '<path d="M47 87l13 12 13-12" stroke="#43692a" stroke-width="5" fill="none"/><path d="M34 104h12v9H34z" fill="#ffc629"/>',
    ojos: '<g fill="#fff" stroke="#caa07c" stroke-width="1.200"><circle cx="50" cy="56" r="7"/><circle cx="70" cy="56" r="7"/></g><circle cx="47.500" cy="54" r="2.600" fill="#23180f"/><circle cx="72" cy="58.500" r="2.600" fill="#23180f"/><path d="M43 45q6-4 12-1M65 42q6-3 12 2" stroke="#8d5e22" stroke-width="2.600" fill="none" stroke-linecap="round"/>',
    boca: '<ellipse cx="60" cy="73" rx="4.500" ry="5" fill="#7d2b22"/>',
    encima: cachorro('transform="rotate(-17 60 34) translate(-5 -2)"'),
  },
  liante: {
    f: "#f3c1b4",
    p: "#d49a72",
    r: "#2d2d38",
    ropa: '<path d="M16 108h88M15 116h90" stroke="#e9e9ee" stroke-width="4"/>',
    ojos: `${OJOS}<path d="M44 48l12 5M76 48l-12 5" stroke="#241a13" stroke-width="3.200" stroke-linecap="round"/>`,
    boca: '<path d="M34 64q26 8 52 0l-4 14q-22 20-44 0Z" fill="#c43c3c"/><g fill="#fff"><circle cx="46" cy="73" r="2"/><circle cx="60" cy="76" r="2"/><circle cx="74" cy="73" r="2"/><circle cx="53" cy="83" r="2"/><circle cx="67" cy="83" r="2"/></g>',
    encima:
      '<path d="M35 42C33 20 50 16 60 16S87 20 85 42Z" fill="#3a3a48"/><path d="M34 36h52v8H34z" fill="#51515f"/>',
  },
};
export function busto(c: Cara) {
  return `<svg class="pj-r" viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0h120v120H0z" fill="${c.f}"/><circle cx="60" cy="66" r="50" fill="#fff" fill-opacity=".35"/>${c.detras || ""}<path d="M13 120C14 96 32 87 60 87S106 96 107 120Z" fill="${c.r}"/><path d="M50 74h20v13q-10 9-20 0Z" fill="${c.p}"/><path d="M50 80q10 6 20 0v4q-10 6-20 0Z" fill="#000" fill-opacity=".1"/>${c.ropa || ""}<circle cx="34.500" cy="58" r="5" fill="${c.p}"/><circle cx="85.500" cy="58" r="5" fill="${c.p}"/><path d="M35 52C35 34 46 29 60 29S85 34 85 52 76 85 60 85 35 70 35 52Z" fill="${c.p}"/>${c.ojos}<path d="M60 58l-2.500 6h4" stroke="#000" stroke-opacity=".22" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${c.boca}${c.encima || ""}</svg>`;
}
export const personaje = (rol: Rol) => busto(CARAS[rol]);

/* ---- las caras de los jugadores ----
   Gente corriente: ninguna se parece a un papel, para que la cara elegida no dé pistas */
const RAYAS = '<path d="M18 106h84M15 115h90" stroke="#fff" stroke-opacity=".75" stroke-width="4"/>';
const CUELLO = '<path d="M46 87q14 14 28 0" stroke="#fff" stroke-width="4.500" fill="none"/>';
const RISA =
  '<path d="M49 67h22q-2 10-11 10t-11-10Z" fill="#7d2b22"/><path d="M51 67h18v3.500H51z" fill="#fff"/>';
const GENTE: Omit<Cara, "f" | "r">[] = [
  {
    p: "#eab98f",
    ropa: CUELLO,
    ojos: OJOS + cejas("#3b2a1c"),
    boca: sonrisa(),
    encima:
      '<path d="M34 50C32 27 48 21 62 22 80 21 88 32 86 50 83 43 80 40 78 36 66 40 52 40 42 36 38 40 36 44 34 50Z" fill="#3b2a1c"/>',
  },
  {
    p: "#f0c8a8",
    detras: '<path d="M30 92C26 40 38 22 60 22S94 40 90 92Z" fill="#1f1a22"/>',
    ropa: CUELLO,
    ojos: OJOS + cejas("#1f1a22"),
    boca: RISA,
    encima:
      '<path d="M34 54C34 32 46 27 62 27 78 27 86 34 86 54 80 44 70 36 58 35 52 44 42 46 34 54Z" fill="#2c2630"/>',
  },
  {
    p: "#a9693f",
    detras:
      '<g fill="#2a1a12"><circle cx="38" cy="36" r="16"/><circle cx="60" cy="26" r="18"/><circle cx="82" cy="36" r="16"/><circle cx="32" cy="54" r="12"/><circle cx="88" cy="54" r="12"/></g>',
    ropa: RAYAS,
    ojos: OJOS + cejas("#2a1a12"),
    boca: RISA,
    encima: '<path d="M36 46C38 32 48 30 60 30S82 32 84 46C74 38 46 38 36 46Z" fill="#2a1a12"/>',
  },
  {
    p: "#f3cfb2",
    detras: '<path d="M31 74C27 36 42 22 60 22S93 36 89 74q-10 4-14-4H45q-4 8-14 4Z" fill="#e3b04b"/>',
    ropa: CUELLO,
    ojos: OJOS + cejas("#a67a26"),
    boca: sonrisa(),
    encima: '<path d="M35 52C35 32 48 28 60 28S85 32 85 52Q82 42 76 42H44Q38 42 35 52Z" fill="#f0c264"/>',
  },
  {
    p: "#d99f75",
    ropa: RAYAS,
    ojos: OJOS + cejas("#4a2f1d"),
    boca: `<path d="M36 60c2 20 12 28 24 28s22-8 24-28c-4 6-10 6-14 4-6-3-14-3-20 0-4 2-10 2-14-4Z" fill="#4a2f1d"/>${sonrisa("#f3d9c6")}`,
  },
  {
    p: "#f4d0b6",
    detras:
      '<path d="M80 34c18-6 24 14 16 34-6-6-14-8-18-14Z" fill="#c4512d"/><circle cx="82" cy="37" r="5" fill="#0768a9"/>',
    ropa: CUELLO,
    ojos: `${OJOS}${cejas("#a4442e")}<g fill="#d08a62"><circle cx="46" cy="64" r="1.200"/><circle cx="50" cy="66" r="1.200"/><circle cx="70" cy="66" r="1.200"/><circle cx="74" cy="64" r="1.200"/></g>`,
    boca: RISA,
    encima: '<path d="M35 50C34 30 48 25 61 25S87 31 85 50C78 40 72 36 60 36S42 40 35 50Z" fill="#d9633b"/>',
  },
  {
    p: "#c98a5c",
    ropa: RAYAS,
    ojos: OJOS + cejas("#2a1a12"),
    boca: sonrisa(),
    encima:
      '<path d="M35 44C33 20 50 17 60 17S87 20 85 44Z" fill="#0768a9"/><path d="M35 38h50v7H35z" fill="#ffc629"/><path d="M57 14h6v5h-6z" fill="#ffc629"/>',
  },
  {
    p: "#e7b48c",
    detras: '<path d="M32 70C28 36 42 24 60 24S92 36 88 70Z" fill="#5a3620"/>',
    ropa: CUELLO,
    ojos: OJOS + cejas("#5a3620"),
    boca: RISA,
    encima:
      '<path d="M34 48C33 26 47 20 60 20S87 26 86 48C76 38 44 38 34 48Z" fill="#28bdb4"/><g fill="#fff"><circle cx="46" cy="33" r="2.200"/><circle cx="60" cy="28" r="2.200"/><circle cx="74" cy="33" r="2.200"/></g><path d="M84 44l13 4-4 8-10-5Z" fill="#28bdb4"/>',
  },
  {
    p: "#eec3a0",
    ropa: CUELLO,
    ojos: `${OJOS}<path d="M45 48q5-3 11 0M64 48q6-3 11 0" stroke="#9aa1ad" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    boca: '<path d="M47 70q6-6 13-3 7-3 13 3-7 3-13 0-6 3-13 0Z" fill="#b9bfc9"/>',
    encima:
      '<path d="M34 58C30 44 33 36 40 32c-3 8-3 14-4 26ZM86 58C90 44 87 36 80 32c3 8 3 14 4 26Z" fill="#b9bfc9"/>',
  },
  {
    p: "#f0c8a8",
    detras: '<path d="M31 78C27 36 42 22 60 22S93 36 89 78q-8 0-12-8H43q-4 8-12 8Z" fill="#c2459a"/>',
    ropa: RAYAS,
    ojos: OJOS + cejas("#7d2a63"),
    boca: sonrisa(),
    encima:
      '<path d="M35 50C35 31 47 27 60 27S85 31 85 50C76 46 74 38 72 36 62 42 46 42 35 50Z" fill="#d95fb0"/><path d="M32 56C28 14 92 14 88 56" stroke="#26262c" stroke-width="5" fill="none"/><rect x="26" y="50" width="11" height="19" rx="5" fill="#26262c"/><rect x="83" y="50" width="11" height="19" rx="5" fill="#26262c"/>',
  },
];
export const N_CARAS = GENTE.length;
const oscuro = (c: string) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(c.slice(i, i + 2), 16) * 0.62)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/* color: el de cada jugador, que no se repite en la sala */
export const persona = (color: string, cara: number) =>
  busto({ ...GENTE[cara % N_CARAS], f: color, r: oscuro(color) });

/* reverso de la carta: igual para todos, para que nadie saque nada de verla boca abajo */
export const REVERSO = `<svg class="pj-r" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h120v120H0z" fill="#0b4a86"/><g fill="none" stroke="#ffc629" stroke-width="3"><path d="M60 12L108 60 60 108 12 60Z"/><path d="M60 28L92 60 60 92 28 60Z"/></g><g fill="#fff"><path d="M60 42l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/><circle cx="16" cy="16" r="5"/><circle cx="104" cy="16" r="5"/><circle cx="16" cy="104" r="5"/><circle cx="104" cy="104" r="5"/></g></svg>`;

/* un icono por encargo */
const IE = [
  // carreta con flores
  '<path d="M6 22h32l-3 11H10Z" fill="#a5672f"/><path d="M38 24h8" stroke="#7b4a20" stroke-width="3" stroke-linecap="round"/><path d="M8 21C10 7 34 7 36 21Z" fill="#f7f2e2"/><g fill="#e8532f"><circle cx="10" cy="20" r="3"/><circle cx="22" cy="12" r="3"/><circle cx="34" cy="20" r="3"/></g><g fill="#ffc629"><circle cx="15" cy="14.500" r="2.600"/><circle cx="29" cy="14.500" r="2.600"/></g><g fill="#7b4a20"><circle cx="15" cy="37" r="7"/><circle cx="31" cy="37" r="7"/></g><g fill="#e4bd84"><circle cx="15" cy="37" r="3"/><circle cx="31" cy="37" r="3"/></g>',
  // leña y fuego
  '<path d="M24 5c2 8 11 11 9 20-1 6-6 8-9 8s-9-3-9-9c0-4 3-6 4-9 2 1 2 3 2 4 3-4 4-8 3-14Z" fill="#f08a24"/><path d="M24 18c1 4 5 5 4 10-1 3-3 4-4 4s-4-1-4-4 3-5 4-10Z" fill="#ffd84d"/><g stroke-linecap="round" stroke-width="7"><path d="M9 41l28-7" stroke="#8a5528"/><path d="M39 41L11 34" stroke="#a5672f"/></g>',
  // mortero con mojo
  '<path d="M31 21L41 5" stroke="#c98f4e" stroke-width="5" stroke-linecap="round"/><path d="M7 21h34c0 11-6 17-11 19v4H18v-4C13 38 7 32 7 21Z" fill="#b9b2a4"/><ellipse cx="24" cy="21" rx="17" ry="4.500" fill="#d63d2f"/><path d="M12 28c1 4 4 7 7 9" stroke="#d8d2c5" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="18" cy="20.500" r="1.400" fill="#ffc629"/><circle cx="28" cy="22" r="1.400" fill="#ffc629"/>',
  // timple
  '<g transform="rotate(40 24 24)"><path d="M21.500 1h5v24h-5z" fill="#6b3f1d"/><path d="M19.500-3h9v7h-9z" fill="#4c2b12"/><path d="M24 20c6 0 6 5 6 8s4 5 4 11-5 9-10 9-10-3-10-9 4-8 4-11 0-8 6-8Z" fill="#d9923f"/><circle cx="24" cy="32" r="3.600" fill="#4c2b12"/><path d="M19 42h10" stroke="#4c2b12" stroke-width="2.500"/><path d="M22.500 0v42M24 0v42M25.500 0v42" stroke="#fff" stroke-width=".6"/></g>',
  // el roque sobre el pueblo
  '<path d="M2 42L15 26l4-19 8-3 6 5 2 17 11 16Z" fill="#b5603c"/><path d="M27 4l6 5 2 17 11 16H27l3-16Z" fill="#e89a5a"/><path d="M8 32h11v10H8zM21 35h9v7h-9z" fill="#fff"/><path d="M6.500 32l7-5 7 5ZM19.500 35l6-4 6 4Z" fill="#d63d2f"/>',
];
export const iconoEncargo = (i: number) =>
  `<svg class="ie" viewBox="0 0 48 48" aria-hidden="true">${IE[i]}</svg>`;
export const ICONO_ROMERIA = `<svg class="mi" viewBox="0 0 48 48" aria-hidden="true">${IE[0]}</svg>`;
/* la vara de mando: quien la lleva elige al grupo */
export const VARA = `<svg class="vara" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20L16 8" stroke="#7b4a20" stroke-width="3" stroke-linecap="round"/><circle cx="17.500" cy="6.500" r="4" fill="#e0b23c"/><path d="M11 13c4 0 5 2 8 3M11 13c1 3 0 5 1 8" stroke="#d63d2f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

export const NOMBRE_ROL: Record<Rol, string> = {
  abuela: "La Abuela",
  nieto: "El Nieto",
  vecino: "Vecino del pueblo",
  chivato: "El Chivato",
  suegra: "La Suegra",
  cunado: "El Cuñado",
  despistado: "El Despistado",
  liante: "Liante",
};
/* qué hace cada uno, dicho a quien le toca */
export const TU_ROL: Record<Rol, string> = {
  abuela:
    "Sabes quiénes son los liantes. Guía al pueblo sin que se note: si el Chivato te descubre al final, perdéis.",
  nieto: "Sabes quién puede ser la Abuela. Protégela, pero ojo: la Suegra se hace pasar por ella.",
  vecino: "No sabes nada de nadie. Escucha, sospecha y vota para que los encargos salgan bien.",
  chivato: "Si el pueblo cumple tres encargos, te queda una bala: señala a la Abuela y ganáis los liantes.",
  suegra: "Te haces pasar por la Abuela: el Nieto te ve igual que a ella. Confúndelo.",
  cunado: "La Abuela no sabe que eres liante. Aprovéchalo y gánate su confianza.",
  despistado: "Eres liante, pero no sabes quiénes son los demás, ni ellos saben de ti.",
  liante: "Cuélate en los encargos y sabotéalos sin que te pillen.",
};
export const RESUMEN_ROL: Mapa<string> = {
  abuela: "sabe quiénes son los liantes",
  nieto: "sabe quién puede ser la Abuela",
  vecino: "no sabe nada",
  chivato: "al final puede señalar a la Abuela",
  suegra: "se hace pasar por la Abuela",
  cunado: "la Abuela no lo descubre",
  despistado: "no conoce a los suyos, ni ellos a él",
  liante: "sabotea los encargos",
};

/* la carreta de la portada, tirada por un buey */
export const CARRETA = `<g><g class="bdy"><path d="M2 20h47l-3 14H7Z" fill="#a5672f"/><path d="M4 25h44" stroke="#7b4a20" stroke-width="1.500"/><path d="M5 19C7-9 45-9 47 19Z" fill="#fbf5e3"/><path d="M15 19C15 3 18-2 20-2M26 19V-2M37 19C37 3 34-2 32-2" stroke="#e0d3ae" stroke-width="1.200" fill="none"/><g fill="#d63d2f"><circle cx="6" cy="17" r="3"/><circle cx="16" cy="19" r="3"/><circle cx="26" cy="17" r="3"/><circle cx="36" cy="19" r="3"/><circle cx="46" cy="17" r="3"/></g><g fill="#ffc629"><circle cx="11" cy="18.500" r="2.600"/><circle cx="21" cy="18.500" r="2.600"/><circle cx="31" cy="18.500" r="2.600"/><circle cx="41" cy="18.500" r="2.600"/></g><path d="M48 28l32-4" stroke="#7b4a20" stroke-width="2.500"/></g><path d="M66 24v18M72 26v16M90 26v16M96 24v18" stroke="#8a5a33" stroke-width="5"/><path d="M60 16c8-5 30-6 40-2 5 3 4 13-1 16-10 3-30 3-37 0-5-3-6-11-2-14Z" fill="#b9793f"/><path d="M60 17c-4 3-5 9-4 17" stroke="#8a5a33" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M78 12c6 6 6 14 1 19h8c4-6 3-14-1-19Z" fill="#f1e2c6"/><path d="M96 10l13-2c6 1 8 8 6 13-2 4-9 4-13 1l-8-5Z" fill="#b9793f"/><path d="M109 14c5 0 8 3 7 7-2 3-7 3-9 0Z" fill="#f1e2c6"/><circle cx="106" cy="13" r="1.300" fill="#23180f"/><path d="M100 9c-3-4-2-8 1-10M106 8c1-4 4-7 8-6" stroke="#f1e2c6" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M92 8c4 4 4 16 0 20" stroke="#d63d2f" stroke-width="3" fill="none"/><circle cx="92" cy="29" r="2.600" fill="#ffc629"/></g><g class="whr"><circle cx="25" cy="36" r="10" fill="#7b4a20"/><circle cx="25" cy="36" r="7.500" fill="#d9a866"/><path d="M25 28v16M17 36h16M19.300 30.300l11.400 11.400M30.700 30.300L19.300 41.700" stroke="#7b4a20" stroke-width="1.800"/><circle cx="25" cy="36" r="2.200" fill="#7b4a20"/></g>`;
