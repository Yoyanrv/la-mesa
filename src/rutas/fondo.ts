import type { Mapa, OpcionesGuagua } from "../tipos";
import { NIVELES, PARADAS, ROUTES } from "./niveles";
import { COLORES, interiorGuagua } from "../dibujos/guaguas";
import { $ } from "../util";
import { LANDS, redondea } from "../dibujos/paisajes";
import { roadFx } from "../dibujos/escenas";
import { E } from "../estado";
import { ESTAMPAS } from "../dibujos/juegos";

export let ROADY = 0;
export let LX = 1080;
/* capas ----------
   Un SVG animado se repinta entero en cada fotograma. Aquí se parte en trozos: lo quieto se pinta una vez
   y cada cosa que se mueve va en su propia capa, que la tarjeta gráfica desplaza sin volver a pintar nada. */
export const NS = "http://www.w3.org/2000/svg";
export const MOV =
  ".cl1,.cl2,.puff,.foam,.glint,.sway,.gulls,.boat,.bob,.sun,.sunw,.shoot,.surf,.caravan,.dash,.fl,.bdy,.whr,.crawl,.brk,.hop,.flg,.arrive,.wnd,.twk,.twk2";
export const BOTTOM = ".sway";
export const MID = ".bob,.sun,.whr";
export const TOP = ".flg";
export function layers(html: string, box: Element, W = 1600, H = 1700) {
  const src = document.createElementNS(NS, "svg");
  src.innerHTML = html;
  const made: [SVGSVGElement, SVGGElement, string][] = [];
  box.textContent = "";
  // las estrellas que parpadean lo hacen todas a la vez: van juntas en una capa
  src.querySelectorAll(".stars.tw,.stars.tw2").forEach((s) => {
    const two = s.classList.contains("tw2"),
      k = document.createElementNS(NS, "g");
    k.setAttribute("class", two ? "twk2" : "twk");
    k.setAttribute("fill", "#fff");
    [...s.children].forEach((c, i) => {
      if (two || i % 3 === 2) k.append(c);
    });
    s.after(k);
    s.removeAttribute("class");
  });
  const mk = (nodes: ChildNode[], tx: string, cls: string, st: string, par: Element) => {
    const v = document.createElementNS(NS, "svg"),
      q = document.createElementNS(NS, "g");
    if (tx) q.setAttribute("transform", tx);
    q.append(...nodes);
    const o = document.createElementNS(NS, "g");
    o.append(q);
    v.append(o);
    if (cls) v.setAttribute("class", cls);
    if (st) v.setAttribute("style", st);
    par.append(v);
    made.push([v, o, cls]);
    return v;
  };
  const walk = (list: NodeListOf<ChildNode>, tx: string, par: Element) => {
    let still: ChildNode[] = [];
    const flush = () => {
      if (still.length) mk(still, tx, "", "", par);
      still = [];
    };
    for (const nodo of [...list]) {
      if (nodo.nodeType !== 1) continue;
      const e = nodo as HTMLElement;
      if (e.id === "lbus") {
        flush();
        const d = document.createElement("div");
        d.id = "lbus";
        par.append(d);
        continue;
      }
      const me = e.matches(MOV),
        deep = e.querySelector<HTMLElement>(MOV);
      if (!me && !deep) {
        still.push(e);
        continue;
      }
      flush();
      const t2 = tx + (e.getAttribute("transform") || "");
      if (!deep) {
        const cls = e.getAttribute("class"),
          st = e.getAttribute("style") || "",
          op = e.getAttribute("opacity");
        e.removeAttribute("class");
        e.removeAttribute("style");
        let s2 = st;
        if (op && cls.includes("glint")) {
          e.removeAttribute("opacity");
          s2 += ";opacity:" + op;
        }
        mk([e], tx, cls, s2, par);
        continue;
      }
      let into = par;
      if (me) {
        const caja = document.createElement("div");
        into = caja;
        caja.className = e.getAttribute("class");
        caja.style.cssText = e.getAttribute("style") || "";
        par.append(caja);
      }
      walk(e.childNodes, t2, into);
    }
    flush();
  };
  walk(src.childNodes, "", box);
  // recorta cada capa a su tamaño (leer primero, escribir después)
  const B = made.map(([v, o]) => o.getBBox());
  made.forEach(([v, o, cls], i) => {
    const b = B[i],
      m = cls ? 10 : 4;
    let x = b.x - m,
      y = b.y - m,
      r = b.x + b.width + m,
      z = b.y + b.height + m;
    if (!cls) {
      x = Math.max(x, 0);
      y = Math.max(y, 0);
      r = Math.min(r, W);
      z = Math.min(z, H);
    }
    if (!(r > x && z > y)) {
      if (!v.querySelector<HTMLElement>("defs")) v.remove();
      else v.setAttribute("width", "0");
      return;
    }
    x = Math.floor(x);
    y = Math.floor(y);
    const w = Math.ceil(r - x),
      h = Math.ceil(z - y);
    v.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
    v.setAttribute("width", String(w));
    v.setAttribute("height", String(h));
    v.style.left = x + "px";
    v.style.top = y + "px";
    if (cls) {
      const cx = b.x + b.width / 2 - x;
      if (v.matches(BOTTOM)) v.style.transformOrigin = `${cx}px ${b.y + b.height - y}px`;
      else if (v.matches(MID)) v.style.transformOrigin = `${cx}px ${b.y + b.height / 2 - y}px`;
      else if (v.matches(TOP)) v.style.transformOrigin = `${cx}px ${b.y - y}px`;
    }
  });
}
/* en pantallas verticales la carretera queda a media altura, justo encima del formulario */
export function place(k: number, x: number, y: number) {
  const v = $("#lnd .land");
  if (v) v.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(5)})`;
}
export function fitLand() {
  if (!$("#lnd .land")) return;
  const w = innerWidth,
    h = innerHeight,
    ar = w / h;
  if (ar < 0.95) {
    const H = 1640,
      W = H * ar,
      x = Math.min(1600 - W, Math.max(0, 975 - W / 2)),
      k = h / H;
    place(k, -x * k, 0);
    ROADY = (h * 896) / H;
    LX = x + W / 2;
  } else {
    const k = Math.max(w / 1600, h / 900);
    place(k, (w - 1600 * k) / 2, h - 900 * k);
    ROADY = 0;
    LX = 1090;
  }
  document.documentElement.style.setProperty("--road", ROADY.toFixed(0) + "px");
  homeBus();
}
export let lastW = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === lastW && document.activeElement?.tagName === "INPUT") return;
  lastW = innerWidth;
  fitLand();
});
/* una guagua grande en la carretera: carrocería y ruedas en capas aparte */
export const bigBus = (c: string, o: OpcionesGuagua, x: number, y: number, W: number) => {
  const s = W / 76;
  return `<g transform="translate(${redondea(x)} ${redondea(y)}) scale(${s.toFixed(4)}) translate(8 12)">${interiorGuagua(c, { ...o, fly: true })}</g>`;
};
/* tu guagua, en grande, por la carretera de la portada */
export function homeBus() {
  const el = $("#lbus");
  if (!el || !document.body.dataset.view || document.body.classList.contains("fin")) return;
  if (document.body.dataset.view !== "home") {
    roadFx(el);
    return;
  }
  const estampa = ESTAMPAS[document.body.dataset.juego],
    W = ROADY ? 290 : 270,
    H = (W * 54) / 76,
    key = [
      "home",
      LX | 0,
      W,
      E.mySkin.c,
      E.mySkin.a,
      E.mySkin.m | 0,
      E.mySkin.d | 0,
      document.body.dataset.juego,
    ].join();
  if (el.dataset.fx === key) return;
  el.dataset.fx = key;
  el.className = "fly";
  el.style.setProperty("--u", String(W / 76));
  if (estampa) {
    const s = W / 100;
    layers(
      `<g transform="translate(${redondea(LX - W * 0.6)} ${redondea(872 - 46 * s)}) scale(${s})">${estampa}</g>`,
      el,
    );
    return;
  }
  layers(
    bigBus(
      COLORES[E.mySkin.c],
      { acc: E.mySkin.a, m: E.mySkin.m, d: E.mySkin.d },
      LX - W / 2,
      876 - H * 0.925,
      W,
    ),
    el,
  );
}
/* miniaturas de las rutas: el mismo paisaje, recortado y como imagen fija */
export function thumbs() {
  const st = document.createElement("style");
  document.head.append(st);
  const css: Mapa<string> = {},
    put = () => {
      st.textContent = Object.entries(css)
        .map(([k, u]) => `.th-${k}{background-image:url(${u})}`)
        .join("");
    };
  const one = (i: number) => {
    const r = ROUTES[i];
    if (!r) return;
    const u = URL.createObjectURL(
        new Blob(
          [
            LANDS[r.id]().replace(
              '<svg class="land" viewBox="0 0 1600 900"',
              '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="500 200 960 600"',
            ),
          ],
          { type: "image/svg+xml" },
        ),
      ),
      im = new Image();
    const next = () =>
      (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => one(i + 1), { timeout: 400 });
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 300;
      c.getContext("2d").drawImage(im, 0, 0, 480, 300);
      c.toBlob(
        (b) => {
          URL.revokeObjectURL(u);
          if (b) {
            css[r.id] = URL.createObjectURL(b);
            put();
          }
          next();
        },
        "image/webp",
        0.92,
      );
    };
    im.onerror = next;
    im.src = u;
  };
  setTimeout(() => one(0), 30);
  E.shownLand = "";
}
export function applyRoute(id: string) {
  const r = ROUTES.find((x) => x.id === id) || ROUTES[0];
  E.ruta = r;
  r.stops.slice(0, 5).forEach((n, i) => (NIVELES[i + 1].n = n));
  PARADAS.splice(0, 6, ...r.stops);
  if (E.shownLand !== r.id) {
    E.shownLand = r.id;
    const sky = $("#lnd");
    if (sky) {
      const v = document.createElement("div");
      v.className = "land";
      sky.replaceChildren(v);
      layers(LANDS[r.id]().replace(/^<svg[^>]*>|<\/svg>$/g, ""), v);
    }
    document.body.dataset.land = r.id;
    fitLand();
  }
}
