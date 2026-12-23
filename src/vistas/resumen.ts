import type { Id } from "../tipos";
import { ic } from "../dibujos/guaguas";
import { $ } from "../util";
import { LANDS } from "../dibujos/paisajes";
import { awI } from "../dibujos/escenas";
import { DEST } from "../rutas/rutas";
import { E, guaguaDe, pname } from "../estado";
import { EQUIPOS, teamSums, teamsOn } from "../reglas/partida";
import { calculaPremios } from "./resultados";

/* resumen final en imagen */
export const MODEN = { carrera: "Carrera", crono: "Contrarreloj", patata: "Papa caliente" };
export function busImg(id: Id, w: number) {
  return new Promise<HTMLImageElement | null>((res) => {
    const svg = guaguaDe(id, { fly: false }).replace(
      '<svg class="',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w +
        '" height="' +
        Math.round((w * 54) / 76) +
        '" class="',
    );
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}
export function wrapT(
  c: CanvasRenderingContext2D,
  t: string,
  x: number,
  y: number,
  mw: number,
  lh: number,
  max = 3,
) {
  const w = String(t).split(" ");
  let l = "",
    n = 0;
  for (const p of w) {
    const tt = l ? l + " " + p : p;
    if (c.measureText(tt).width > mw && l) {
      c.fillText(l, x, y);
      y += lh;
      l = p;
      if (++n >= max - 1) {
        const rest = w.slice(w.indexOf(p)).join(" ");
        let r = rest;
        while (c.measureText(r + "…").width > mw && r.length) r = r.slice(0, -1);
        c.fillText(r + (r !== rest ? "…" : ""), x, y);
        return y + lh;
      }
    } else l = tt;
  }
  if (l) {
    c.fillText(l, x, y);
    y += lh;
  }
  return y;
}
export async function makeSummary() {
  try {
    await Promise.all(
      [
        '800 40px "Bricolage Grotesque Variable"',
        '600 40px "Bricolage Grotesque Variable"',
        '650 40px "Handjet Variable"',
      ].map((f) => document.fonts.load(f)),
    );
  } catch {}
  const W = 1080,
    Hh = 1350,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = Hh;
  const c = cv.getContext("2d");
  const F = (sz: number, wt = 600) =>
      `${wt} ${sz}px "Bricolage Grotesque Variable","Segoe UI",Roboto,Arial,sans-serif`,
    LF = (sz: number) => `650 ${sz}px "Handjet Variable","Bricolage Grotesque Variable",sans-serif`;
  const INK = "#12233f",
    MU = "#566783",
    RR = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number | DOMPointInit | Iterable<number | DOMPointInit>,
      f: string | CanvasGradient | CanvasPattern,
    ) => {
      c.fillStyle = f;
      c.beginPath();
      c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
      c.fill();
    };
  const imgOf = (svg: string | number | boolean) =>
    new Promise<HTMLImageElement | null>((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  c.fillStyle = "#12477f";
  c.fillRect(0, 0, W, Hh);
  // el paisaje de la ruta, encuadrado en el roque
  const land = await imgOf(
    LANDS[E.ruta.id]().replace(
      '<svg class="land" viewBox="0 0 1600 900"',
      '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="900" viewBox="430 0 1080 900"',
    ),
  );
  if (land) c.drawImage(land, 0, 0, W, 900);
  const sc = c.createLinearGradient(0, 0, 0, 330);
  sc.addColorStop(0, "rgba(8,28,62,.55)");
  sc.addColorStop(1, "rgba(8,28,62,0)");
  c.fillStyle = sc;
  c.fillRect(0, 0, W, 330);
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.font = F(150, 800);
  try {
    c.letterSpacing = "-7px";
  } catch {}
  for (let k = 9; k > 0; k--) {
    c.fillStyle = k > 5 ? "#ffc629" : "#084b87";
    c.fillText("Tunte", 56 + k, 160 + k);
  }
  c.fillStyle = "#fff";
  c.fillText("Tunte", 56, 160);
  try {
    c.letterSpacing = "0px";
  } catch {}
  c.font = LF(42);
  const rt = `De ${E.ruta.stops[0]} a ${DEST()}`,
    rw = c.measureText(rt).width;
  RR(56, 190, rw + 40, 62, 12, "#2a3142");
  RR(60, 194, rw + 32, 54, 9, "#10131c");
  c.fillStyle = "#ffb81c";
  c.fillText(rt, 76, 234);
  const d = new Date();
  c.textAlign = "right";
  c.fillStyle = "#fff";
  c.font = F(27, 700);
  c.fillText(MODEN[E.sala.mode] || "", W - 56, 96);
  c.font = F(24, 600);
  c.fillText(d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }), W - 56, 130);
  c.fillText(E.sala.ord.length + " guaguas", W - 56, 162);
  const rank = E.sala.ord.slice().sort((a, b) => (E.sala.pl[a].place || 99) - (E.sala.pl[b].place || 99)),
    w = E.sala.win;
  // podio delante del paisaje
  const base = 812,
    pw = 236;
  c.textAlign = "center";
  const podio: [Id, number, number, string, number][] = [
    [rank[1], 2, 186, "#dfe6ee", -1],
    [rank[2], 3, 154, "#f2a56b", 1],
    [rank[0], 1, 232, "#ffc629", 0],
  ];
  for (const [id, pl, h, col, dx] of podio) {
    if (!id) continue;
    const x = W / 2 + dx * (pw + 16),
      top = base - h,
      bw = pl === 1 ? 258 : 206;
    RR(x - pw / 2, top, pw, h + 40, 20, col);
    c.fillStyle = "rgba(255,255,255,.45)";
    c.fillRect(x - pw / 2 + 20, top, pw - 40, 8);
    const im = await busImg(id, bw);
    if (im) c.drawImage(im, x - bw / 2, top - ((bw * 54) / 76) * 0.915, bw, (bw * 54) / 76);
    c.fillStyle = INK;
    c.font = F(pl === 1 ? 76 : 62, 800);
    c.fillText(String(pl), x, top + (pl === 1 ? 80 : 66));
    c.font = F(30, 750);
    let n = pname(id);
    while (c.measureText(n).width > pw - 24 && n.length > 3) n = n.slice(0, -2) + "…";
    c.fillText(n, x, top + (pl === 1 ? 124 : 102));
    c.font = F(25, 600);
    c.fillText((E.sala.pl[id].tot || 0) + " m", x, top + (pl === 1 ? 158 : 134));
  }
  // tarjeta blanca
  RR(28, base - 2, W - 56, Hh - base - 26, 34, "#fff");
  let y = base + 64;
  c.fillStyle = INK;
  c.font = F(44, 800);
  let ti = w ? `${pname(w)} llega a ${DEST()}` : `Nadie llega a ${DEST()}`;
  let ts = 44;
  while (c.measureText(ti).width > W - 150 && ts > 26) {
    ts -= 2;
    c.font = F(ts, 800);
  }
  c.fillText(ti, W / 2, y);
  y += 16;
  const rest = rank.slice(3);
  if (rest.length) {
    c.font = F(24, 600);
    c.fillStyle = MU;
    y =
      wrapT(
        c,
        rest
          .map((id) => `${E.sala.pl[id].place || "–"}º ${pname(id)} (${E.sala.pl[id].tot || 0} m)`)
          .join(", "),
        W / 2,
        y + 26,
        W - 150,
        32,
        2,
      ) - 8;
  }
  if (teamsOn()) {
    const t = teamSums(),
      mx = Math.max(1, t[0] + t[1]);
    y += 22;
    c.font = F(27, 750);
    c.textAlign = "left";
    c.fillStyle = INK;
    c.fillText(`${EQUIPOS[0].n} ${t[0]} m`, 76, y + 22);
    c.textAlign = "right";
    c.fillText(`${t[1]} m ${EQUIPOS[1].n}`, W - 76, y + 22);
    const bx = 300,
      bW = W - 600;
    RR(bx, y + 2, bW, 24, 12, EQUIPOS[1].c);
    RR(bx, y + 2, Math.max(24, (bW * t[0]) / mx), 24, 12, EQUIPOS[0].c);
    c.textAlign = "center";
    y += 36;
  }
  c.textAlign = "left";
  y += 22;
  const A = calculaPremios(true),
    bottom = Hh - 84,
    max = Math.min(4, A.length, Math.floor((bottom - y) / 84));
  for (const [e, t, dd] of A.slice(0, max)) {
    RR(64, y, W - 128, 76, 18, "#edf3fa");
    const ai = await imgOf(awI(e, 'xmlns="http://www.w3.org/2000/svg" width="112" height="112"'));
    if (ai) c.drawImage(ai, 80, y + 10, 56, 56);
    c.fillStyle = INK;
    c.font = F(27, 800);
    c.fillText(t, 156, y + 33);
    c.font = F(22, 550);
    c.fillStyle = MU;
    let q = dd;
    while (c.measureText(q).width > W - 260 && q.length > 8) q = q.slice(0, -2).trimEnd() + "…";
    c.fillText(q, 156, y + 62);
    y += 84;
  }
  c.textAlign = "center";
  c.font = F(21, 600);
  c.fillStyle = MU;
  c.fillText("Juego casero entre colegas, " + location.host, W / 2, Hh - 46);
  return cv;
}
export async function openSummary() {
  const b = $("#sumb");
  if (b) {
    b.disabled = true;
    b.textContent = "Preparando la imagen…";
  }
  try {
    const cv = await makeSummary();
    const blob = await new Promise<Blob>((r) => cv.toBlob(r, "image/png"));
    const url = URL.createObjectURL(blob);
    const fn = "tunte-" + new Date().toISOString().slice(0, 10) + ".png";
    const file = typeof File !== "undefined" ? new File([blob], fn, { type: "image/png" }) : null;
    const canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    const m = document.createElement("div");
    m.className = "sumodal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-label", "Resumen de la partida");
    m.innerHTML = `<div class="sumbox"><img src="${url}" alt="Resumen de la partida: podio y premios"><div class="row">${canShare ? `<button class="pri" id="sushare">Compartir</button>` : ""}<a class="btnlike" id="sudl" href="${url}" download="${fn}">Descargar imagen</a><button id="suclose">Cerrar</button></div></div>`;
    document.body.append(m);
    const close = () => {
      m.remove();
      URL.revokeObjectURL(url);
    };
    m.onclick = (e) => {
      if (e.target === m) close();
    };
    m.querySelector<HTMLElement>("#suclose").onclick = close;
    const sh = m.querySelector<HTMLElement>("#sushare");
    if (sh)
      sh.onclick = async () => {
        try {
          await navigator.share({
            files: [file],
            title: "Tunte",
            text: "Así ha quedado la carrera de Tunte",
          });
        } catch {}
      };
  } catch (e) {
    console.error(e);
    alert("No se ha podido crear la imagen.");
  }
  if (b) {
    b.disabled = false;
    b.innerHTML = ic("foto") + "Resumen para el grupo";
  }
}
