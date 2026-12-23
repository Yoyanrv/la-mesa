import type { Mapa, OpcionesCarretera, OpcionesLadera, Parada, XY } from "../tipos";
/* rutas y paisajes ----------
   Cada paisaje se dibuja por capas (cielo, sol, montes lejanos, mar de nubes, roque, laderas, carretera).
   Las crestas salen de un generador con semilla fija, así que siempre quedan igual. */
export const aleatorio = (s: number) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const redondea = (n: number) => (+n).toFixed(1).replace(/\.0$/, "");
export const punto = (a: XY[]) =>
  a.map((p, i) => (i ? "L" : "M") + redondea(p[0]) + " " + redondea(p[1])).join("");
export let gid = 0;
export const degradado = (st: Parada[], x1: number, y1: number, x2: number, y2: number) => {
  const id = "g" + ++gid;
  return [
    id,
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`,
  ];
};
export const degradadoRadial = (st: Parada[], x: number, y: number, r: number) => {
  const id = "g" + ++gid;
  return [
    id,
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join("")}</radialGradient>`,
  ];
};
/* cresta quebrada que pasa por los puntos dados */
export function ridge(ctrl: XY[], seed: number, rough = 0.16, step = 7) {
  const r = aleatorio(seed);
  let p = ctrl.map((c) => c.slice());
  for (let k = 0; k < 7; k++) {
    const q = [p[0]];
    let ch = false;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        d = b[0] - a[0];
      if (d > step) {
        ch = true;
        q.push([(a[0] + b[0]) / 2 + (r() - 0.5) * d * 0.2, (a[1] + b[1]) / 2 + (r() - 0.5) * d * rough]);
      }
      q.push(b);
    }
    p = q;
    if (!ch) break;
  }
  return p;
}
export const yAt = (p: XY[], x: number) => {
  for (let i = 1; i < p.length; i++)
    if (p[i][0] >= x) {
      const a = p[i - 1],
        b = p[i],
        t = (x - a[0]) / (b[0] - a[0] || 1);
      return a[1] + (b[1] - a[1]) * t;
    }
  return p[p.length - 1][1];
};
/* ladera: relleno con bruma abajo, barrancos en sombra y aristas con luz. dir=1: la luz viene de la derecha */
export function slope(p: XY[], base: number, o: OpcionesLadera) {
  const r = aleatorio(o.seed || 1),
    dir = o.dir || 1,
    top = Math.min(...p.map((q: XY) => q[1])),
    x0 = p[0][0],
    x1 = p[p.length - 1][0];
  const [id, def] = degradado(o.fill, 0, top, 0, base);
  let s = `<path d="${punto(p)}L${redondea(x1)} ${base}L${redondea(x0)} ${base}Z" fill="url(#${id})"/>`,
    sh = "",
    li = "";
  const n = o.n ?? Math.round((x1 - x0) / 46);
  // vértices: los picos de la cresta y espolones más abajo
  const V = [];
  for (let i = 2; i < p.length - 2; i++)
    if (
      p[i][1] < p[i - 1][1] &&
      p[i][1] <= p[i + 1][1] &&
      p[i][1] < p[i - 2][1] + 1 &&
      p[i][1] < p[i + 2][1] + 1
    )
      V.push([p[i][0], p[i][1], 1.25]);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + r())) / n,
      y = yAt(p, x);
    V.push([x, y + (base - y) * (0.08 + r() * 0.5), 0.55 + r() * 0.6]);
  }
  for (const [vx, vy, k] of V) {
    const H = (base - vy) * (0.45 + r() * 0.5) * Math.min(1, k),
      w = H * (0.28 + r() * 0.34) * k * (o.wide || 1);
    if (H < 14) continue;
    const L = [[vx, vy]],
      R = [[vx, vy]],
      m = 5;
    for (let j = 1; j <= m; j++) {
      const t = j / m;
      const pw = t < 0.6 ? t / 0.6 : 1 - ((t - 0.6) / 0.4) * 0.82;
      L.push([
        vx - dir * w * (pw * (0.8 + r() * 0.4) + (j === m ? 0.0 : 0)),
        vy + H * t * (j === m ? 1 : 0.88 + r() * 0.1),
      ]);
      R.push([vx + dir * w * 0.16 * Math.sin(t * 5 + vx) + (r() - 0.5) * w * 0.14, vy + H * t]);
    }
    // no salirse por encima de la cresta
    const cl = (q: XY) => [q[0], Math.max(q[1], yAt(p, q[0]) + 0.5)];
    sh += punto(L.map(cl)) + punto(R.map(cl).reverse()).replace("M", "L") + "Z";
    if (r() < 0.75) {
      const l2 = [[vx, vy]];
      for (let j = 1; j <= 3; j++) {
        const t = j / 3;
        l2.push([vx + dir * w * 0.42 * t * (0.7 + r() * 0.6), vy + H * 0.62 * t]);
      }
      li += punto(l2.map(cl)) + punto(R.slice(0, 4).map(cl).reverse()).replace("M", "L") + "Z";
    }
  }
  const [g2, d2] = degradado(
      [
        [0, o.shade, o.sa ?? 0.5],
        [0.75, o.shade, (o.sa ?? 0.5) * 0.45],
        [1, o.shade, 0],
      ],
      0,
      top,
      0,
      base,
    ),
    [g3, d3] = degradado(
      [
        [0, o.light, o.la ?? 0.4],
        [0.7, o.light, (o.la ?? 0.4) * 0.3],
        [1, o.light, 0],
      ],
      0,
      top,
      0,
      base,
    );
  return `<defs>${def}${d2}${d3}</defs>${s}<path d="${sh}" fill="url(#${g2})"/><path d="${li}" fill="url(#${g3})"/>`;
}
/* nubes: muchas elipses en un solo trazado, para que no se noten los solapes */
export const elipse = (x: number, y: number, a: number, b: number) =>
  `M${redondea(x - a)} ${redondea(y)}a${redondea(a)} ${redondea(b)} 0 1 0 ${redondea(2 * a)} 0a${redondea(a)} ${redondea(b)} 0 1 0 ${redondea(-2 * a)} 0Z`;
export function clouds(
  x0: number,
  x1: number,
  y: number,
  h: number,
  seed: number,
  c = "#fff",
  a = 0.95,
  cls = "",
  c2 = c,
) {
  const r = aleatorio(seed);
  let d = "",
    hi = "",
    x = x0;
  const amp = (k: number) => 0.55 + 0.45 * Math.sin(k * 0.006 + seed) * Math.cos(k * 0.0023 + seed * 2);
  while (x < x1) {
    const R = (14 + r() * 26) * (0.75 + amp(x) * 0.7),
      yy = y + h * 0.22 - amp(x) * h * 0.34 + (r() - 0.5) * h * 0.16;
    d += elipse(x, yy + R * 0.35, R * 1.5, R);
    hi += elipse(x - R * 0.2, yy + R * 0.18, R * 1.05, R * 0.62);
    if (r() < 0.5) d += elipse(x + R * 0.9, yy - R * 0.12, R * 0.8, R * 0.66);
    x += R * (0.9 + r() * 0.7);
  }
  const [g, df] = degradado(
      [
        [0, c, a],
        [0.4, c2, a],
        [1, c2, 0],
      ],
      0,
      y - h * 0.4,
      0,
      y + h,
    ),
    [g2, d2] = degradado(
      [
        [0, "#fff", 0.75 * a],
        [1, "#fff", 0],
      ],
      0,
      y - h * 0.5,
      0,
      y + h * 0.55,
    );
  return `<defs>${df}${d2}</defs><g class="${cls}"><path d="${d}M${x0} ${redondea(y + h * 0.2)}H${redondea(x1)}V${y + h}H${x0}Z" fill="url(#${g})"/><path d="${hi}" fill="url(#${g2})"/></g>`;
}
/* nube suelta: base plana y varios bultos, con jirones a los lados */
export function puff(x: number, y: number, w: number, seed: number, c = "#fff", a = 0.9, c2 = c) {
  const r = aleatorio(seed),
    n = 9;
  let d = "",
    hi = "";
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      k = Math.sin(t * Math.PI),
      R = w * (0.035 + k * k * 0.075 * (0.7 + r() * 0.6)),
      cx = x + w * t + (r() - 0.5) * w * 0.04;
    d += elipse(cx, y - R * 0.72, R * 1.75, R);
    hi += elipse(cx - R * 0.3, y - R * 1.02, R * 1.1, R * 0.6);
  }
  d +=
    elipse(x + w * 0.5, y - w * 0.012, w * 0.6, w * 0.022) +
    elipse(x + w * 0.18, y + w * 0.03, w * 0.3, w * 0.011) +
    elipse(x + w * 0.86, y + w * 0.022, w * 0.26, w * 0.009);
  const [g, df] = degradado(
      [
        [0, c, a],
        [1, c2, a * 0.55],
      ],
      0,
      y - w * 0.2,
      0,
      y + w * 0.04,
    ),
    [g2, d2] = degradado(
      [
        [0, "#fff", 0.7 * a],
        [1, "#fff", 0],
      ],
      0,
      y - w * 0.21,
      0,
      y - w * 0.03,
    );
  return `<defs>${df}${d2}</defs><g class="puff"><path d="${d}" fill="url(#${g})"/><path d="${hi}" fill="url(#${g2})"/></g>`;
}
export const starG = (n: number, h: number, seed: number, cls = "") => {
  const r = aleatorio(seed);
  return `<g class="stars ${cls}" fill="#fff">${Array.from({ length: n }, () => `<circle cx="${(r() * 1600) | 0}" cy="${(r() * h) | 0}" r="${(0.5 + r() * r() * 1.7).toFixed(1)}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`).join("")}</g>`;
};
export const skyG = (st: Parada[], to = 700) => {
  const [g, d] = degradado(st, 0, 0, 0, to);
  return `<defs>${d}</defs><rect y="-900" width="1600" height="3400" fill="${st[0][1]}"/><rect width="1600" height="900" fill="url(#${g})"/>`;
};
export const sunG = (x: number, y: number, r: number, c: string, halo: string, hr = 5.5) => {
  const [g, d] = degradadoRadial(
    [
      [0, halo, 0.95],
      [0.18, halo, 0.6],
      [0.5, halo, 0.2],
      [1, halo, 0],
    ],
    x,
    y,
    r * hr,
  );
  return `<defs>${d}</defs><g class="sunw"><circle class="sun" cx="${x}" cy="${y}" r="${r * hr}" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/></g>`;
};
export const gullsG = (y = 300, c = "#1c2b45") =>
  `<g class="gulls" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M0 ${y} q9 -9 17 1 q8 -10 17 -1"/><path d="M44 ${y + 30} q6 -7 12 1 q6 -8 12 -1"/><path d="M-34 ${y + 45} q5 -6 10 1 q5 -7 10 -1"/></g>`;
export const seaG = (
  y: number,
  b: number,
  st: (string | number)[][],
  glx: number,
  glc: string,
  seed: number,
) => {
  const [g, d] = degradado(st, 0, y, 0, b),
    r = aleatorio(seed);
  let s = "";
  for (let i = 0; i < 46; i++) {
    const t = r(),
      yy = y + 4 + (b - y) * t * t * 0.95,
      w = (14 + r() * 46) * (0.35 + t * 1.3);
    s += `M${redondea(glx + (r() - 0.5) * (60 + t * 230) - w / 2)} ${redondea(yy)}h${redondea(w)}`;
  }
  let q = "";
  for (let i = 0; i < 60; i++) {
    const t = r(),
      yy = y + 6 + (b - y) * t * 0.95,
      w = (16 + r() * 60) * (0.3 + t);
    q += `M${redondea(r() * 1600)} ${redondea(yy)}h${redondea(w)}`;
  }
  return `<defs>${d}</defs><rect y="${y}" width="1600" height="${b - y}" fill="url(#${g})"/><path class="glint" d="${q}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".22"/><path class="glint g2" d="${s}" stroke="${glc}" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
};
export const boatG = (x: number, y: number, k: number, sail = "#fff", hull = "#e2473a") =>
  `<g class="boat"><g transform="translate(${x} ${y}) scale(${k})"><g class="bob"><path d="M-32 0 H32 L23 11 H-22Z" fill="${hull}"/><path d="M-30 2 H30.500" stroke="#fff" stroke-width="2"/><path d="M0 -2 V-56" stroke="#5b3b22" stroke-width="2.200"/><path d="M2 -55 Q32 -34 36 -7 L2 -5Z" fill="${sail}"/><path d="M-2 -48 Q-18 -26 -22 -6 L-2 -5Z" fill="${sail}" opacity=".78"/></g></g></g>`;
/* palmera canaria: tronco ancho y copa redonda y llena */
export const palmG = (
  x: number,
  y: number,
  k: number,
  i = 0,
  c = ["#1e6b45", "#2f9159", "#57b86b"],
  t = ["#6b4a30", "#8d6743"],
) => {
  const r = aleatorio(77 + i);
  let a = "",
    b = "",
    d = "";
  for (let j = 0; j < 13; j++) {
    const an = -Math.PI * (1.17 - (j / 12) * 1.34),
      L = 74 + r() * 16,
      ex = Math.cos(an) * L,
      ey = Math.sin(an) * L * 0.72 + 26 * Math.abs(Math.cos(an)) + 8,
      mx = Math.cos(an) * L * 0.55,
      my = Math.sin(an) * L * 0.98 - 6,
      nx = -Math.sin(an) * 7,
      ny = Math.cos(an) * 7;
    const s = `M0 0Q${redondea(mx + nx)} ${redondea(my + ny)} ${redondea(ex)} ${redondea(ey)}Q${redondea(mx - nx)} ${redondea(my - ny)} 0 0Z`;
    if (j % 3 === 0) a += s;
    else if (j % 3 === 1) b += s;
    else d += s;
  }
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="sway" style="animation-delay:-${i * 1.3}s"><path d="M-8 2 C-6 -50 -5 -95 -6 -138 H7 C7 -95 9 -50 11 2Z" fill="${t[0]}"/><path d="M3 2 C5 -50 3 -95 1 -138 H7 C7 -95 9 -50 11 2Z" fill="${t[1]}"/><path d="M-7 -20h16M-7 -44h15M-6 -68h14M-6 -92h13M-6 -114h13" stroke="${t[0]}" stroke-width="2.500" opacity=".6"/><g transform="translate(1 -142)"><path d="${a}" fill="${c[0]}"/><path d="${b}" fill="${c[1]}"/><path d="${d}" fill="${c[2]}"/><circle r="9" cy="2" fill="${t[1]}"/><path d="M-9 6 q-4 14 -1 20 M8 6 q5 12 2 19" stroke="#e79a2f" stroke-width="5" stroke-linecap="round" fill="none"/></g></g></g>`;
};
export const pineG = (x: number, y: number, k: number, c = ["#17473a", "#2f7a55"], i = 0) => {
  const r = aleatorio(31 + i);
  let a = "",
    b = "",
    br = "";
  for (let j = 0; j < 9; j++) {
    const t = j / 8,
      yy = -204 + t * 138,
      w = 9 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * 40;
    for (const sd of [-1, 1]) {
      const l = w * (0.7 + r() * 0.45),
        py = yy + (r() - 0.5) * 9;
      a += elipse(sd * l * 0.55, py, l * 0.62, 10 + r() * 4);
      b += elipse(sd * l * 0.55 + 3, py - 4, l * 0.46, 5 + r() * 2);
      br += `M0 ${redondea(py + 14)}L${redondea(sd * l * 0.6)} ${redondea(py + 3)}`;
    }
  }
  a += elipse(0, -214, 10, 13);
  b += elipse(2, -217, 6, 8);
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="sway sl" style="animation-delay:-${i * 1.7}s"><path d="M-6 2L-3 -200H3L7 2Z" fill="#5a3527"/><path d="M1 2L1 -200H3L7 2Z" fill="#84523a"/><path d="${br}" stroke="#5a3527" stroke-width="3"/><path d="${a}" fill="${c[0]}"/><path d="${b}" fill="${c[1]}"/></g></g>`;
};
/* pinar a lo lejos: una hilera de copas pequeñas sobre una cresta */
export const forest = (p: XY[], seed: number, c: string, h = 22, dens = 9) => {
  const r = aleatorio(seed);
  let d = "";
  for (let x = p[0][0]; x < p[p.length - 1][0]; x += dens * (0.5 + r())) {
    const y = yAt(p, x) + 3,
      k = h * (0.6 + r() * 0.7),
      w = k * 0.27;
    d +=
      elipse(x, y - k * 0.55, w * 1.25, k * 0.42) +
      `M${redondea(x - 1)} ${redondea(y + 4)}V${redondea(y - k * 0.5)}h2V${redondea(y + 4)}Z`;
  }
  return `<path d="${d}" fill="${c}"/><path d="${punto(p.map((q: number[]) => [q[0], q[1] - 4]))}${punto(p.map((q: number[]) => [q[0], q[1] + 7]).reverse()).replace("M", "L")}Z" fill="${c}"/>`;
};
export const houseG = (x: number, y: number, k: number, door = "#0b6fb8", roof = "") =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-30H44V0Z" fill="#fff"/><path d="M0 0V-30H12V0Z" fill="#c9d8e8"/><path d="M28 -30V-45H44V-30Z" fill="#f3f7fb"/>${roof ? `<path d="M-3 -29L7 -41H37L47 -29Z" fill="${roof}"/><path d="M-3 -29L7 -41H15L9 -29Z" fill="#000" opacity=".16"/>` : ""}<rect x="17" y="-18" width="8" height="18" rx="1" fill="${door}"/><rect x="31" y="-21" width="8" height="8" rx="1" fill="${door}"/></g>`;
export const camelG = (x: number, y: number, k: number, c = "#2a1414") =>
  `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><path d="M-22 -30C-22 -40 -14 -42 -10 -50C-6 -56 2 -56 5 -48C8 -41 14 -42 18 -40C24 -42 25 -52 27 -59L34 -63L43 -59L42 -56L35 -54C35 -42 30 -32 21 -28L19 -24L20 0H16L14 -23H8L7 0H3L4 -24H-9L-8 0H-12L-14 -23L-17 0H-21L-19 -24C-22 -25 -22 -28 -22 -30Z"/><path d="M-10 -51C-6 -57 2 -57 5 -49L1 -44H-8Z" fill="#e2473a"/></g>`;
export const goatG = (x: number, y: number, k: number, c = "#4a2f22") =>
  `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><path d="M-14 -20C-10 -24 4 -23 9 -23L16 -32L24 -28L21 -24L16 -22L12 -13L11 0H8.500L8 -11H3L4 0H1.500L-1 -11H-7L-6 0H-8.500L-10 -11L-12 0H-14.500L-14 -13L-17 -19Z"/><path d="M18 -31Q14 -40 7 -40" stroke="${c}" stroke-width="2.200" fill="none" stroke-linecap="round"/></g>`;
export const domeG = (x: number, y: number, k: number, c = ["#8fa3cf", "#e9f0ff"]) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-23 2V-20H23V2Z" fill="${c[0]}"/><path d="M4 2V-20H23V2Z" fill="${c[1]}" opacity=".8"/><path d="M-25 -20A25 25 0 0 1 25 -20Z" fill="${c[0]}"/><path d="M-4 -45A25 25 0 0 1 25 -20H6Q9 -35 -4 -45Z" fill="${c[1]}"/><path d="M-6 -45H1V-22H-6Z" fill="#16214a"/><rect x="-26" y="-21" width="52" height="3" rx="1.500" fill="${c[1]}"/></g>`;
export const sailG = (x: number, y: number, c: string, i: number) =>
  `<g class="surf" style="animation-delay:-${i * 9}s"><g transform="translate(${x} ${y})"><path d="M0 0L2 -56Q30 -34 24 -2Z" fill="${c}"/><path d="M1 -26L27 -22" stroke="#fff" stroke-width="2" opacity=".7"/><rect x="-10" y="0" width="38" height="3.500" rx="1.700" fill="#fff"/></g></g>`;
/* cardón y tunera, para el borde de la carretera */
export const cardonG = (x: number, y: number, k: number, c = ["#2c6b4c", "#4c9a63"]) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g stroke-linecap="round" fill="none" stroke-width="9"><path stroke="${c[0]}" d="M-6 0V-46M10 0V-60M-22 0Q-24 -22 -24 -36M26 0Q30 -20 30 -40M-40 0Q-44 -10 -43 -20"/><path stroke="${c[1]}" stroke-width="3" d="M-4 0V-46M12 0V-60M-21 0Q-22 -22 -22 -36M28 0Q32 -20 32 -40M-39 0Q-42 -10 -41 -20"/></g></g>`;
export const tuneraG = (x: number, y: number, k: number, c = ["#3d8a4e", "#63b05f"]) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><g fill="${c[0]}"><ellipse cx="0" cy="-15" rx="12" ry="17"/><ellipse cx="-16" cy="-34" rx="10" ry="14" transform="rotate(-24 -16 -34)"/><ellipse cx="13" cy="-40" rx="11" ry="15" transform="rotate(18 13 -40)"/><ellipse cx="24" cy="-14" rx="10" ry="13" transform="rotate(30 24 -14)"/></g><g fill="${c[1]}"><ellipse cx="3" cy="-16" rx="7" ry="13"/><ellipse cx="16" cy="-41" rx="6" ry="11" transform="rotate(18 16 -41)"/><ellipse cx="-14" cy="-35" rx="5" ry="10" transform="rotate(-24 -14 -35)"/></g><g fill="#e2473a"><circle cx="17" cy="-56" r="3.500"/><circle cx="8" cy="-54" r="3"/><circle cx="-23" cy="-47" r="3"/><circle cx="33" cy="-24" r="3"/></g></g>`;
/* carretera con su quitamiedos de piedra; #lbus es el hueco de tu guagua en la portada */
export function roadG(o: OpcionesCarretera) {
  const r = aleatorio(o.seed || 5),
    W = 1600;
  let st = "";
  for (let x = -10; x < W; x += 86) {
    st += `<path d="M${x} 822v-17q0 -4 4 -4h46q4 0 4 4v17Z" fill="${o.wall[0]}"/><path d="M${x + 38} 822v-21h12q4 0 4 4v17Z" fill="${o.wall[1]}"/>`;
  }
  let sp = "";
  for (let i = 0; i < 70; i++)
    sp += `M${redondea(r() * W)} ${redondea(832 + r() * 58)}h${redondea(3 + r() * 9)}`;
  const [g, d] = degradado(
    [
      [0, o.road[0]],
      [1, o.road[1]],
    ],
    0,
    820,
    0,
    900,
  );
  return `<defs>${d}</defs><path d="M0 806H1600V826H0Z" fill="${o.dirt}"/>${o.back || ""}<g class="wall">${st}</g><path d="M0 820H1600V900H0Z" fill="url(#${g})"/><path d="M0 820H1600V824H0Z" fill="#fff" opacity=".55"/><path d="${sp}" stroke="#fff" stroke-width="1.500" opacity=".1"/><path class="dash" d="M-160 858H1760" stroke="#fff" stroke-width="5" stroke-dasharray="70 90" opacity=".9"/><g id="lbus"></g><path d="M0 894H1600V2500H0Z" fill="${o.front}"/><path d="M0 890H1600V897H0Z" fill="${o.edge}"/><g class="near">${o.near || ""}</g>`;
}
export const svgL = (b: string) =>
  `<svg class="land" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${b}</svg>`;
/* bloque de roca con caras de luz y sombra */
export const rock = (pts: XY[], c: string, sh: XY[][], li: string[]) =>
  `<path d="${punto(pts)}Z" fill="${c}"/>${sh.map((s) => `<path d="${punto(s)}Z" fill="${li[0]}"/>`).join("")}`;
export const LANDS: Mapa<() => string> = {
  /* Gran Canaria: el Roque Nublo al atardecer, con el Teide al fondo sobre el mar de nubes */
  tunte: () => {
    gid = 0;
    const D = 1;
    const far = ridge(
      [
        [980, 640],
        [1100, 592],
        [1180, 560],
        [1262, 508],
        [1290, 486],
        [1312, 484],
        [1340, 512],
        [1420, 560],
        [1510, 596],
        [1640, 640],
      ],
      4,
      0.07,
      9,
    );
    const m1 = ridge(
      [
        [-20, 560],
        [120, 520],
        [260, 548],
        [380, 500],
        [520, 556],
        [660, 530],
        [760, 560],
        [900, 590],
        [1060, 610],
        [1200, 640],
        [1620, 650],
      ],
      21,
      0.24,
    );
    const m2 = ridge(
      [
        [420, 700],
        [560, 610],
        [640, 585],
        [720, 545],
        [800, 520],
        [838, 498],
        [880, 492],
        [930, 488],
        [1000, 486],
        [1050, 490],
        [1080, 516],
        [1150, 560],
        [1230, 585],
        [1330, 640],
        [1480, 700],
      ],
      9,
      0.16,
    );
    const m3 = ridge(
      [
        [-20, 640],
        [90, 600],
        [210, 640],
        [330, 668],
        [470, 650],
        [610, 690],
        [760, 700],
        [930, 720],
        [1120, 700],
        [1260, 672],
        [1370, 640],
        [1480, 600],
        [1620, 560],
      ],
      33,
      0.2,
    );
    const m4 = ridge(
      [
        [-20, 740],
        [160, 720],
        [340, 748],
        [520, 762],
        [700, 750],
        [900, 770],
        [1100, 760],
        [1300, 738],
        [1460, 726],
        [1620, 700],
      ],
      12,
      0.12,
    );
    return svgL(
      skyG([
        [0, "#0c3f78"],
        [0.3, "#2f7fb3"],
        [0.55, "#9fcdc4"],
        [0.76, "#ffe3a3"],
        [0.9, "#ffbd66"],
        [1, "#ff9d57"],
      ]) +
        sunG(1180, 512, 46, "#fffbe6", "#ffd66b", 7) +
        puff(150, 190, 300, 3, "#fff", 0.55, "#ffe9c0") +
        puff(1180, 150, 340, 8, "#fff", 0.6, "#ffdf9f") +
        puff(620, 300, 210, 14, "#fff", 0.45, "#ffe9c0") +
        puff(1330, 300, 190, 5, "#fff", 0.5, "#ffd99a") +
        slope(far, 660, {
          seed: 3,
          dir: -1,
          fill: [
            [0, "#6d7fae"],
            [1, "#e9b795"],
          ],
          shade: "#4a5d96",
          light: "#ffd9a0",
          sa: 0.35,
          la: 0.35,
          n: 10,
        }) +
        clouds(860, 1660, 612, 70, 6, "#fff", 0.98, "cl1", "#ffdcae") +
        slope(m1, 720, {
          seed: 7,
          dir: D,
          fill: [
            [0, "#4f7fa6"],
            [1, "#e8c39c"],
          ],
          shade: "#2c5a8c",
          light: "#ffe1ac",
          sa: 0.45,
          la: 0.4,
        }) +
        clouds(-60, 760, 640, 90, 17, "#fff", 0.9, "cl2", "#ffe2ba") +
        slope(m2, 760, {
          seed: 5,
          dir: D,
          fill: [
            [0, "#a8604a"],
            [0.45, "#9a6a55"],
            [1, "#c99a78"],
          ],
          shade: "#5a3450",
          light: "#ffc27d",
          sa: 0.62,
          la: 0.55,
          wide: 1.15,
        }) +
        // Roque Nublo, el Fraile y la Rana
        `<path d="M896 494L890 462L897 424L893 392L904 356L918 336L946 322L978 326L1004 340L1022 338L1032 356L1029 392L1036 428L1031 462L1040 494Z" fill="#cf7d52"/>
 <path d="M896 494L890 462L897 424L893 392L904 356L918 336L946 322L938 362L946 398L930 440L938 494Z" fill="#6e3f55"/><path d="M938 362L946 322L978 326L966 372L972 420L956 494H938L930 440L946 398Z" fill="#a8604a"/>
 <path d="M1004 340L1022 338L1032 356L1029 392L1036 428L1031 462L1040 494H1010L1004 446L1014 404L1000 372Z" fill="#ffb877"/>
 <path d="M966 372L960 410M978 326L984 372L976 430L984 488M1014 404L1002 398M890 462L912 456M897 424L922 414M1031 462L1012 470M984 372L1000 372" stroke="#4b2a44" stroke-width="2.500" opacity=".45" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M800 530L796 502L804 478L816 466L828 478L834 500L842 520Z" fill="#cf7d52"/><path d="M800 530L796 502L804 478L816 466L814 500L820 526Z" fill="#6e3f55"/>` +
        clouds(300, 1500, 716, 60, 23, "#ffe9cc", 0.55, "cl1", "#ffcf9a") +
        slope(m3, 800, {
          seed: 15,
          dir: D,
          fill: [
            [0, "#2f6d5c"],
            [1, "#5f9a6d"],
          ],
          shade: "#123f4a",
          light: "#f7d27c",
          sa: 0.6,
          la: 0.35,
        }) +
        forest(m3, 3, "#1c5048", 24, 8) +
        slope(m4, 826, {
          seed: 19,
          dir: D,
          fill: [
            [0, "#2f7f52"],
            [1, "#7db45a"],
          ],
          shade: "#134a44",
          light: "#ffe07a",
          sa: 0.5,
          la: 0.35,
        }) +
        [
          [1180, 762, 0.62, "#e2573f"],
          [1212, 770, 0.8, ""],
          [1252, 764, 0.7, "#e2573f"],
          [1290, 772, 0.85, "#e2573f"],
          [1332, 762, 0.62, ""],
          [560, 782, 0.6, "#e2573f"],
          [592, 786, 0.75, ""],
        ]
          .map(([x, y, k, puerta]) => houseG(+x, +y, +k, "#0b6fb8", String(puerta)))
          .join("") +
        pineG(40, 812, 0.95, undefined, 0) +
        pineG(118, 808, 0.72, undefined, 1) +
        pineG(1500, 808, 0.85, undefined, 2) +
        pineG(1572, 812, 1.05, undefined, 3) +
        gullsG(250) +
        roadG({
          wall: ["#e9e4dc", "#bcb4b0"],
          road: ["#4a5068", "#343a52"],
          dirt: "#c98f55",
          front: "#2f6d4c",
          edge: "#e0b06a",
          near:
            cardonG(90, 930, 1.3) +
            tuneraG(690, 926, 1.1) +
            cardonG(1290, 934, 1.2) +
            tuneraG(1520, 930, 1.35),
        }),
    );
  },

  /* Gran Canaria: Puerto de las Nieves, el Dedo de Dios y los acantilados */
  agaete: () => {
    gid = 0;
    const c0 = ridge(
      [
        [640, 600],
        [700, 560],
        [800, 520],
        [900, 500],
        [1000, 470],
        [1100, 480],
        [1240, 440],
        [1620, 400],
      ],
      41,
      0.14,
    );
    const c1 = ridge(
      [
        [860, 640],
        [905, 560],
        [985, 470],
        [1060, 430],
        [1120, 380],
        [1210, 360],
        [1300, 320],
        [1430, 300],
        [1620, 250],
      ],
      8,
      0.18,
    );
    const c2 = ridge(
      [
        [1080, 760],
        [1110, 650],
        [1160, 560],
        [1230, 500],
        [1290, 440],
        [1380, 410],
        [1470, 350],
        [1620, 310],
      ],
      14,
      0.2,
    );
    const t = ridge(
      [
        [90, 604],
        [210, 570],
        [262, 540],
        [290, 536],
        [350, 566],
        [470, 604],
      ],
      2,
      0.07,
    );
    const g = ridge(
      [
        [-20, 770],
        [120, 752],
        [300, 764],
        [520, 776],
        [760, 790],
        [980, 796],
        [1200, 790],
        [1620, 772],
      ],
      5,
      0.05,
    );
    return svgL(
      skyG(
        [
          [0, "#0b6cc4"],
          [0.45, "#4db1ec"],
          [0.8, "#c2ecfb"],
          [1, "#fff6dc"],
        ],
        620,
      ) +
        sunG(560, 150, 44, "#fffdf0", "#fff2b0", 5) +
        puff(90, 240, 320, 4, "#fff", 0.95, "#dff3ff") +
        puff(760, 170, 260, 9, "#fff", 0.95, "#dff3ff") +
        puff(1160, 130, 360, 12, "#fff", 0.95, "#dff3ff") +
        puff(420, 330, 170, 7, "#fff", 0.8, "#e9f7ff") +
        slope(t, 612, {
          seed: 4,
          fill: [
            [0, "#7fa9d6"],
            [1, "#d3e9f5"],
          ],
          shade: "#5c88c0",
          light: "#fff",
          sa: 0.35,
          la: 0.3,
          n: 6,
        }) +
        seaG(
          604,
          800,
          [
            [0, "#4fc3dd"],
            [0.4, "#1597c9"],
            [1, "#0a68a8"],
          ],
          560,
          "#fffbe0",
          4,
        ) +
        slope(c0, 626, {
          seed: 9,
          dir: -1,
          fill: [
            [0, "#7f9fb8"],
            [1, "#c7dde2"],
          ],
          shade: "#4d7298",
          light: "#fff2cf",
          sa: 0.45,
          la: 0.4,
        }) +
        slope(c1, 680, {
          seed: 6,
          dir: -1,
          fill: [
            [0, "#5f8f6a"],
            [0.35, "#a8794f"],
            [1, "#c99c72"],
          ],
          shade: "#4a4058",
          light: "#ffd99a",
          sa: 0.6,
          la: 0.55,
          wide: 0.8,
          n: 22,
        }) +
        `<path class="glint" d="M856 682Q900 676 950 682T1040 681" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/>` +
        boatG(700, 664, 0.8, "#fff", "#e2473a") +
        // Dedo de Dios
        `<path d="M948 716L956 668L964 640L960 604L968 566L963 528L972 492L980 486L986 506L984 548L994 584L990 622L1004 652L1016 690L1022 716Z" fill="#a5714c"/><path d="M948 716L956 668L964 640L960 604L968 566L963 528L972 492L976 540L974 590L980 640L974 716Z" fill="#5b4058"/><path d="M980 486L986 506L984 548L994 584L990 622L1004 652L1016 690L1022 716H1000L986 650L984 590L978 540Z" fill="#dca06a"/><ellipse class="glint" cx="985" cy="717" rx="70" ry="5" fill="#fff" opacity=".8"/>` +
        slope(c2, 800, {
          seed: 12,
          dir: -1,
          fill: [
            [0, "#4d8a54"],
            [0.3, "#9a6c46"],
            [1, "#8a5a3f"],
          ],
          shade: "#3b2c48",
          light: "#ffcf8a",
          sa: 0.65,
          la: 0.55,
          wide: 0.75,
          n: 18,
        }) +
        boatG(420, 740, 1.25, "#ffc629", "#0b6fb8") +
        slope(g, 826, {
          seed: 2,
          fill: [
            [0, "#d8c49a"],
            [1, "#b98f5f"],
          ],
          shade: "#7a5a48",
          light: "#fff",
          sa: 0.25,
          la: 0.3,
        }) +
        [
          [40, 790, 1.25, ""],
          [100, 786, 1, "#e2573f"],
          [152, 792, 1.35, ""],
          [222, 788, 1.05, ""],
          [276, 794, 1.3, "#e2573f"],
          [340, 790, 0.95, ""],
          [1130, 802, 1.1, ""],
          [1186, 798, 1.35, "#e2573f"],
          [1256, 804, 1.05, ""],
          [1312, 800, 1.25, ""],
        ]
          .map(([x, y, k, puerta]) => houseG(+x, +y, +k, "#0b6fb8", String(puerta)))
          .join("") +
        palmG(16, 812, 0.95, 0) +
        palmG(420, 810, 0.75, 1) +
        palmG(1420, 808, 0.9, 2) +
        palmG(1545, 812, 1.1, 3) +
        gullsG(240) +
        roadG({
          wall: ["#fff", "#cfdbe6"],
          road: ["#5a6780", "#434f69"],
          dirt: "#d8b27a",
          front: "#e7c98d",
          edge: "#fff3d3",
          near: tuneraG(80, 928, 1.3) + cardonG(730, 934, 1.1) + tuneraG(1330, 928, 1.2),
        }),
    );
  },

  /* Tenerife: el Teide nevado al amanecer desde Las Cañadas */
  teide: () => {
    gid = 0;
    const T = ridge(
      [
        [300, 690],
        [440, 640],
        [560, 596],
        [640, 548],
        [690, 500],
        [730, 482],
        [778, 488],
        [826, 452],
        [874, 398],
        [918, 344],
        [946, 312],
        [966, 292],
        [1004, 286],
        [1024, 306],
        [1064, 352],
        [1120, 414],
        [1190, 474],
        [1290, 540],
        [1400, 596],
        [1510, 642],
        [1660, 690],
      ],
      16,
      0.09,
    );
    const b1 = ridge(
      [
        [-20, 600],
        [140, 560],
        [300, 610],
        [460, 640],
        [640, 660],
        [1240, 660],
        [1400, 600],
        [1520, 560],
        [1620, 580],
      ],
      24,
      0.2,
    );
    const b2 = ridge(
      [
        [-20, 730],
        [200, 716],
        [420, 740],
        [700, 752],
        [960, 744],
        [1200, 752],
        [1420, 730],
        [1620, 716],
      ],
      6,
      0.08,
    );
    const snow = T.filter((p) => p[0] > 868 && p[0] < 1108),
      lo: XY[] = [],
      r = aleatorio(8);
    for (let i = snow.length - 1; i >= 0; i -= 1) {
      const [x, y] = snow[i],
        m = 1 - Math.abs(x - 986) / 124;
      lo.push([x, y + Math.max(2, m * 96 * (i % 2 ? 0.5 + r() * 0.5 : 0.95 + r() * 0.35))]);
    }
    return svgL(
      skyG([
        [0, "#23377f"],
        [0.35, "#6a6fc0"],
        [0.62, "#f3a0a8"],
        [0.82, "#ffcf9c"],
        [1, "#fff0c9"],
      ]) +
        starG(50, 240, 9) +
        sunG(560, 600, 50, "#fffbe8", "#ffe29a", 7) +
        puff(120, 260, 340, 2, "#ffe3df", 0.7, "#ffc7b8") +
        puff(1200, 200, 320, 5, "#ffe3df", 0.6, "#ffc7b8") +
        puff(640, 180, 180, 15, "#ffe3df", 0.5, "#ffc7b8") +
        slope(b1, 740, {
          seed: 5,
          dir: -1,
          fill: [
            [0, "#8d7fb8"],
            [1, "#ffd3b0"],
          ],
          shade: "#5e589c",
          light: "#ffe2b8",
          sa: 0.45,
          la: 0.4,
        }) +
        slope(T, 760, {
          seed: 13,
          dir: -1,
          fill: [
            [0, "#6d5a86"],
            [0.45, "#a56d68"],
            [1, "#eeb287"],
          ],
          shade: "#43376c",
          light: "#ffcf9a",
          sa: 0.6,
          la: 0.55,
          wide: 0.95,
          n: 26,
        }) +
        `<path d="${punto(snow)}${punto(lo).replace("M", "L")}Z" fill="#fff"/><path d="${punto(snow.filter((p) => p[0] >= 985))}${punto(lo.filter((p) => p[0] >= 985)).replace("M", "L")}Z" fill="#a9b4e6" opacity=".85"/>` +
        clouds(-60, 1660, 700, 86, 31, "#fff", 0.98, "cl1", "#ffd9c4") +
        clouds(-60, 1660, 738, 70, 12, "#fff", 0.95, "cl2", "#ffe6d2") +
        slope(b2, 826, {
          seed: 8,
          dir: -1,
          fill: [
            [0, "#c97f4e"],
            [1, "#e3a765"],
          ],
          shade: "#6b3d4d",
          light: "#ffe0a0",
          sa: 0.45,
          la: 0.5,
        }) +
        // Roque Cinchado
        `<path d="M1196 790L1206 742L1200 706L1178 676L1184 634L1206 600L1236 592L1262 612L1270 650L1256 690L1240 716L1246 752L1262 790Z" fill="#b9714c"/><path d="M1262 612L1270 650L1256 690L1240 716L1246 752L1262 790H1232L1226 740L1236 690L1240 640L1236 592Z" fill="#6a3c56"/><path d="M1184 640L1240 652M1190 672L1246 684M1204 706L1238 712" stroke="#ffd79a" stroke-width="5" opacity=".6" fill="none" stroke-linecap="round"/><path d="M1280 792L1286 752L1304 730L1322 748L1332 792Z" fill="#a5623f"/><path d="M1304 730L1322 748L1332 792H1308Z" fill="#6a3c56"/>` +
        `<g fill="#fff6e0">${Array.from({ length: 16 }, (_, i) => {
          const x = aleatorio(i + 50)() * 1500 + 50,
            y = 790 + aleatorio(i + 90)() * 14;
          return `<ellipse cx="${redondea(x)}" cy="${redondea(y)}" rx="${redondea(9 + aleatorio(i)() * 12)}" ry="7"/>`;
        }).join("")}</g>` +
        `<g fill="#e2473a">${[150, 470, 820, 1440].map((x, i) => `<path d="M${x} 806L${x + 5} ${742 - i * 4}L${x + 10} 806Z"/>`).join("")}</g>` +
        pineG(44, 812, 0.95, ["#234a4e", "#3a6f62"], 0) +
        pineG(1545, 812, 1.05, ["#234a4e", "#3a6f62"], 2) +
        roadG({
          wall: ["#f0d9c0", "#c59f8f"],
          road: ["#5b4f6e", "#433a58"],
          dirt: "#d99a5c",
          front: "#c97f4e",
          edge: "#ffd79a",
          near: `<g fill="#fff0cf">${[120, 400, 760, 1120, 1480].map((x, i) => `<ellipse cx="${x}" cy="${914 + (i % 2) * 8}" rx="${30 + (i % 3) * 8}" ry="16"/>`).join("")}</g>`,
        }),
    );
  },

  /* Lanzarote: Timanfaya encendido, camellos y los hoyos de La Geria */
  timanfaya: () => {
    gid = 0;
    const cone = (
      x: number,
      b: number,
      w: number,
      h: number,
      seed: number,
      fill: (string | number)[][],
      sh: string,
      li: string,
      n?: number,
    ) => {
      const p = ridge(
        [
          [x - w, b],
          [x - w * 0.62, b - h * 0.3],
          [x - w * 0.36, b - h * 0.68],
          [x - w * 0.17, b - h],
          [x - w * 0.05, b - h * 0.93],
          [x + w * 0.08, b - h * 0.95],
          [x + w * 0.2, b - h * 1.02],
          [x + w * 0.4, b - h * 0.64],
          [x + w * 0.66, b - h * 0.28],
          [x + w, b],
        ],
        seed,
        0.05,
        9,
      );
      return (
        slope(p, b, { seed, dir: 1, fill, shade: sh, light: li, sa: 0.55, la: 0.6, wide: 0.7, n: n || 14 }) +
        `<path d="M${x - w * 0.17} ${b - h}Q${x} ${b - h * 0.86} ${x + w * 0.2} ${b - h * 1.02}Q${x + w * 0.02} ${b - h * 0.95} ${x - w * 0.17} ${b - h}Z" fill="${sh}" opacity=".7"/>`
      );
    };
    const l1 = ridge(
        [
          [-20, 700],
          [200, 690],
          [420, 704],
          [700, 692],
          [980, 706],
          [1260, 690],
          [1620, 700],
        ],
        3,
        0.05,
      ),
      l2 = ridge(
        [
          [-20, 764],
          [260, 750],
          [560, 766],
          [900, 756],
          [1240, 768],
          [1620, 752],
        ],
        7,
        0.05,
      );
    const pit = (x: number, y: number, k: number) =>
      `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="40" ry="13" fill="#0f0a12"/><path d="M-46 1A46 17 0 0 1 46 1" fill="none" stroke="#6d4a52" stroke-width="8" stroke-dasharray="11 3"/><path d="M-20 0Q-16 -20 0 -16Q18 -22 20 0Q0 8 -20 0Z" fill="#4c9a45"/><path d="M0 -14Q18 -20 20 0Q8 4 2 2Z" fill="#8ccf57"/></g>`;
    return svgL(
      skyG(
        [
          [0, "#7d1f3d"],
          [0.3, "#cf3f35"],
          [0.6, "#ff8038"],
          [0.85, "#ffc45c"],
          [1, "#fff0b0"],
        ],
        690,
      ) +
        sunG(1180, 440, 74, "#fff6cf", "#ffe07a", 5) +
        puff(140, 210, 330, 6, "#ffd08a", 0.55, "#ff8a50") +
        puff(620, 150, 240, 11, "#ffd08a", 0.45, "#ff8a50") +
        puff(1250, 190, 300, 3, "#ffd99a", 0.55, "#ff9a55") +
        puff(500, 330, 190, 21, "#ffe0a5", 0.5, "#ffab60") +
        cone(
          1330,
          680,
          360,
          170,
          9,
          [
            [0, "#e0693f"],
            [1, "#ffb867"],
          ],
          "#a63a3f",
          "#ffe09a",
        ) +
        cone(
          360,
          690,
          420,
          210,
          4,
          [
            [0, "#c9493a"],
            [1, "#ff9d58"],
          ],
          "#8a2740",
          "#ffd68a",
        ) +
        cone(
          700,
          700,
          260,
          130,
          14,
          [
            [0, "#a83440"],
            [1, "#e9774a"],
          ],
          "#6d1f3c",
          "#ffb86b",
        ) +
        cone(
          1000,
          712,
          330,
          290,
          5,
          [
            [0, "#8d2838"],
            [0.6, "#b9443a"],
            [1, "#e0683f"],
          ],
          "#4a1533",
          "#ff9a55",
          22,
        ) +
        cone(
          1500,
          712,
          260,
          150,
          8,
          [
            [0, "#7a2238"],
            [1, "#c4503d"],
          ],
          "#451532",
          "#ff9a55",
        ) +
        slope(l1, 770, {
          seed: 5,
          fill: [
            [0, "#5a1f35"],
            [1, "#7a2f3a"],
          ],
          shade: "#2a0f24",
          light: "#ff8a4e",
          sa: 0.6,
          la: 0.4,
          n: 34,
        }) +
        `<g class="caravan">${camelG(620, 722, 0.95)}${camelG(694, 724, 0.9)}${camelG(766, 722, 0.95)}${camelG(836, 724, 0.88)}</g>` +
        slope(l2, 826, {
          seed: 9,
          fill: [
            [0, "#2b1526"],
            [1, "#3a1c2c"],
          ],
          shade: "#12081a",
          light: "#b9443a",
          sa: 0.6,
          la: 0.35,
          n: 30,
        }) +
        [
          [60, 790, 0.8],
          [190, 782, 0.7],
          [300, 796, 0.85],
          [440, 784, 0.72],
          [560, 798, 0.86],
          [700, 786, 0.72],
          [820, 798, 0.84],
          [950, 786, 0.72],
          [1420, 790, 0.8],
          [1540, 782, 0.74],
        ]
          .map(([x, y, k]) => pit(x, y, k))
          .join("") +
        houseG(1130, 802, 1.35, "#2f8f4e") +
        houseG(1200, 806, 1.05, "#2f8f4e") +
        houseG(1256, 800, 1.25, "#2f8f4e") +
        palmG(1345, 812, 0.8, 1) +
        roadG({
          wall: ["#4a2a3a", "#2e1828"],
          road: ["#3a2a40", "#281c32"],
          dirt: "#5a2433",
          front: "#24121f",
          edge: "#8a3a3a",
          near: pit(130, 922, 1.4) + pit(520, 930, 1.5) + pit(900, 920, 1.4) + pit(1300, 930, 1.5),
        }),
    );
  },

  /* Fuerteventura: el macizo de Jandía sobre la playa de Cofete */
  cofete: () => {
    gid = 0;
    const j = ridge(
      [
        [-20, 610],
        [120, 560],
        [260, 520],
        [380, 470],
        [500, 480],
        [620, 420],
        [720, 440],
        [820, 360],
        [900, 320],
        [960, 290],
        [1010, 300],
        [1080, 370],
        [1180, 400],
        [1290, 470],
        [1420, 540],
        [1620, 600],
      ],
      27,
      0.17,
    );
    const f = ridge(
      [
        [-20, 560],
        [300, 540],
        [600, 560],
        [1100, 520],
        [1400, 470],
        [1620, 440],
      ],
      11,
      0.18,
    );
    return svgL(
      skyG(
        [
          [0, "#0a5f86"],
          [0.4, "#35a7b8"],
          [0.75, "#b9e6cf"],
          [1, "#fff1c4"],
        ],
        640,
      ) +
        sunG(1290, 330, 54, "#fffdf0", "#fff0b0", 6) +
        puff(100, 220, 360, 3, "#fff", 0.85, "#d9f5ee") +
        puff(560, 150, 300, 8, "#fff", 0.85, "#d9f5ee") +
        puff(1050, 180, 240, 13, "#fff", 0.8, "#e9fbf0") +
        puff(1360, 150, 300, 17, "#fff", 0.75, "#e9fbf0") +
        slope(f, 660, {
          seed: 3,
          fill: [
            [0, "#7fb3b0"],
            [1, "#d8ecd0"],
          ],
          shade: "#4f8f98",
          light: "#fff6d0",
          sa: 0.35,
          la: 0.35,
        }) +
        slope(j, 690, {
          seed: 22,
          dir: 1,
          fill: [
            [0, "#a9613f"],
            [0.5, "#c98352"],
            [1, "#edc083"],
          ],
          shade: "#5b3348",
          light: "#ffdf9c",
          sa: 0.62,
          la: 0.55,
          wide: 0.85,
          n: 36,
        }) +
        puff(780, 372, 250, 9, "#fff", 0.85, "#fff3d6") +
        puff(1010, 410, 190, 4, "#fff", 0.7, "#fff3d6") +
        houseG(620, 672, 0.55) +
        seaG(
          684,
          800,
          [
            [0, "#3fd0cc"],
            [0.45, "#17a5b8"],
            [1, "#0c7f9c"],
          ],
          1290,
          "#fffbe0",
          6,
        ) +
        `<g class="foam" fill="none" stroke="#fff" stroke-linecap="round"><path d="M-40 704Q200 690 420 700T900 696T1400 704T1660 698" stroke-width="4" opacity=".75"/><path d="M-40 728Q240 712 520 726T1040 720T1660 730" stroke-width="6" opacity=".85"/></g>` +
        sailG(520, 722, "#ffc629", 0) +
        sailG(860, 716, "#e2473a", 1) +
        sailG(1200, 724, "#fff", 2) +
        `<path d="M0 756C300 734 640 742 940 736C1240 732 1440 742 1600 752V830H0Z" fill="#f7dfa2"/><path class="foam" d="M-40 757C300 733 640 743 940 737C1240 732 1440 743 1660 753" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M0 776C260 756 520 790 800 772C1080 756 1300 786 1600 768V830H0Z" fill="#efc77c"/><path d="M520 830C640 776 760 760 880 768C1000 776 1040 806 1130 830Z" fill="#fff0c0"/><path d="M880 768C1000 776 1040 806 1130 830H930C940 806 916 780 880 768Z" fill="#d9a35c"/>` +
        goatG(1290, 800, 1.15) +
        goatG(1336, 806, 0.95, "#fff") +
        goatG(1370, 800, 1.05) +
        goatG(690, 800, 0.9, "#fff") +
        palmG(60, 812, 0.95, 0) +
        palmG(1530, 812, 0.85, 2) +
        gullsG(230) +
        roadG({
          wall: ["#fff3d6", "#d9b88a"],
          road: ["#c99a66", "#a97a50"],
          dirt: "#efc77c",
          front: "#e8bd74",
          edge: "#fff0c0",
          near:
            cardonG(190, 934, 1.2, ["#4f8a5c", "#7fb46a"]) +
            tuneraG(820, 928, 1.1) +
            cardonG(1440, 934, 1.2, ["#4f8a5c", "#7fb46a"]),
        }),
    );
  },

  /* La Palma: los telescopios del Roque de los Muchachos, de noche */
  muchachos: () => {
    gid = 0;
    const a = ridge(
      [
        [-20, 560],
        [160, 520],
        [320, 560],
        [480, 540],
        [620, 590],
        [1100, 600],
        [1300, 560],
        [1460, 520],
        [1620, 540],
      ],
      18,
      0.2,
    );
    const m = ridge(
      [
        [300, 740],
        [440, 650],
        [560, 590],
        [660, 560],
        [760, 520],
        [860, 500],
        [930, 470],
        [1000, 452],
        [1060, 470],
        [1130, 480],
        [1230, 500],
        [1330, 540],
        [1450, 600],
        [1640, 680],
      ],
      25,
      0.13,
    );
    const n = ridge(
      [
        [-20, 730],
        [200, 740],
        [460, 764],
        [760, 780],
        [1100, 770],
        [1400, 740],
        [1620, 720],
      ],
      8,
      0.1,
    );
    const r = aleatorio(5);
    let mw = "";
    for (let i = 0; i < 430; i++) {
      const t = r(),
        o = (r() + r() + r() - 1.5) * 130;
      mw += `<circle cx="${redondea(120 + t * 1460 + o * 0.45)}" cy="${redondea(560 - t * 560 + o)}" r="${(0.4 + r() * r() * 1.5).toFixed(1)}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    }
    const [g1, d1] = degradadoRadial(
        [
          [0, "#9fb4ff", 0.42],
          [0.5, "#6d7fe0", 0.18],
          [1, "#6d7fe0", 0],
        ],
        0,
        0,
        1,
      ),
      [g2, d2] = degradadoRadial(
        [
          [0, "#ffd9e6", 0.5],
          [0.6, "#c58fe0", 0.14],
          [1, "#c58fe0", 0],
        ],
        0,
        0,
        1,
      );
    return svgL(
      skyG([
        [0, "#050a26"],
        [0.4, "#0f2159"],
        [0.75, "#2c4a96"],
        [1, "#7f9fd6"],
      ]) +
        `<defs>${d1}${d2}</defs><g transform="translate(860 270) rotate(-21)"><g transform="scale(900 150)"><circle r="1" fill="url(#${g1})"/></g><g transform="translate(60 0) scale(460 62)"><circle r="1" fill="url(#${g2})"/></g></g><g fill="#fff">${mw}</g>` +
        starG(120, 560, 3, "tw") +
        starG(26, 460, 8, "tw2") +
        `<path class="shoot" d="M0 0L110 36" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>` +
        slope(a, 720, {
          seed: 4,
          fill: [
            [0, "#2b4488"],
            [1, "#8aa6dc"],
          ],
          shade: "#142a66",
          light: "#bcd0ff",
          sa: 0.5,
          la: 0.3,
        }) +
        clouds(-60, 1660, 668, 90, 14, "#dfe8ff", 0.95, "cl1", "#8fa8de") +
        slope(m, 790, {
          seed: 19,
          dir: -1,
          fill: [
            [0, "#2a3468"],
            [1, "#4a5c9c"],
          ],
          shade: "#0f1740",
          light: "#9fb6f4",
          sa: 0.65,
          la: 0.4,
          wide: 1.1,
        }) +
        `<path d="M962 466L972 424L984 410L992 432L1002 400L1016 392L1026 424L1040 414L1050 440L1058 474Z" fill="#3b4680"/><path d="M984 410L992 432L996 464L978 466L976 430ZM1016 392L1026 424L1030 462L1010 460L1008 420Z" fill="#8fa3e6" opacity=".55"/>` +
        domeG(790, 522, 0.85) +
        domeG(866, 508, 0.6) +
        domeG(1128, 490, 0.7) +
        domeG(1210, 508, 1.7) +
        domeG(1306, 540, 0.75) +
        domeG(700, 560, 0.6) +
        `<path class="laser" d="M1204 432L1130 0H1138Z" fill="#ffd76a" opacity=".5"/>` +
        clouds(-60, 1660, 744, 80, 41, "#eaf0ff", 0.9, "cl2", "#9db3e6") +
        slope(n, 826, {
          seed: 6,
          dir: -1,
          fill: [
            [0, "#17234f"],
            [1, "#24346e"],
          ],
          shade: "#080d28",
          light: "#6f8ae0",
          sa: 0.6,
          la: 0.3,
        }) +
        forest(n, 5, "#0d163c", 34, 10) +
        pineG(50, 812, 1, ["#0a1233", "#1c2c63"], 0) +
        pineG(136, 808, 0.75, ["#0a1233", "#1c2c63"], 1) +
        pineG(1480, 808, 0.85, ["#0a1233", "#1c2c63"], 2) +
        pineG(1560, 812, 1.05, ["#0a1233", "#1c2c63"], 3) +
        roadG({
          wall: ["#8fa3d6", "#5d70ac"],
          road: ["#26305e", "#182048"],
          dirt: "#2c3a72",
          front: "#0f1840",
          edge: "#4a5c9c",
          near:
            cardonG(120, 934, 1.2, ["#16285a", "#33508f"]) +
            cardonG(760, 936, 1.1, ["#16285a", "#33508f"]) +
            cardonG(1400, 934, 1.3, ["#16285a", "#33508f"]),
        }),
    );
  },
};
