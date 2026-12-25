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
  vecino: "Vecino",
};
