import type { Mapa } from "../tipos";
import { $ } from "../util";
import { E } from "../estado";

/* En el móvil no hay que deslizar: cada pantalla ocupa justo el alto que hay y lo que es largo se abre en
   una hoja encima o se reparte en pestañas */
const mq = matchMedia("(max-width: 640px), (max-height: 500px)");
export const esMovil = () => mq.matches && !(E.view === "room" && E.isHost && E.sala?.tv);
export const alCambiarMovil = (f: () => void) => mq.addEventListener?.("change", f);
export function marcaMovil() {
  // los juegos de mesa ya tienen su propia pantalla completa
  const m = esMovil() && !(E.view === "room" && ["jm", "rm"].includes(E.sala?.ph)),
    c = document.body.classList;
  c.toggle("movil", m);
  c.toggle("tumbado", m && innerWidth > 640);
}
/* lo que en el ordenador se ve siempre y en el móvil se abre en una hoja */
export const hoja = (id: string, titulo: string, detalle: string, cuerpo: string) =>
  `<details class="despliega" data-d="${id}" ${esMovil() ? "" : "open"}><summary>${titulo}<small>${detalle}</small></summary><div class="dentro">${cuerpo}</div></details>`;

const puesta: Mapa<number> = {};
export const ponPestana = (id: string, n: number) => {
  puesta[id] = n;
};
export function pestanas(id: string, L: [string, string][]) {
  const si = L.filter((x) => x[1]),
    v = Math.min(puesta[id] || 0, si.length - 1);
  if (si.length < 2) return si.map((x) => x[1]).join("");
  return `<div class="hojear" data-hojear="${id}"><div class="pest" role="tablist">${si.map(([n], i) => `<button type="button" role="tab" data-pest="${i}" aria-selected="${i === v}">${n}</button>`).join("")}</div>${si.map(([, h], i) => `<section class="${i === v ? "ve" : ""}">${h}</section>`).join("")}</div>`;
}
export function enlazaPestanas() {
  document.querySelectorAll<HTMLElement>("[data-pest]").forEach((b) => {
    b.onclick = () => {
      const caja = b.closest<HTMLElement>("[data-hojear]"),
        n = +b.dataset.pest;
      puesta[caja.dataset.hojear] = n;
      caja
        .querySelectorAll<HTMLElement>(":scope > .pest > button")
        .forEach((x, i) => x.setAttribute("aria-selected", String(i === n)));
      caja
        .querySelectorAll<HTMLElement>(":scope > section")
        .forEach((x, i) => x.classList.toggle("ve", i === n));
    };
  });
}
/* en la portada del móvil el paisaje sube para que la carretera quede justo encima del formulario */
export function subePaisaje() {
  const cielo = $<HTMLElement>("#sky"),
    f = $("#hf"),
    c = Number.parseFloat(document.documentElement.style.getPropertyValue("--road")) || 0;
  if (!cielo) return;
  const y =
    f && c && document.body.classList.contains("movil")
      ? Math.min(0, f.getBoundingClientRect().top + 14 - c)
      : 0;
  cielo.style.translate = y ? `0 ${Math.round(y)}px` : "";
}
/* si los carriles no caben, la pista se queda en nombres y metros; y si ni así, se quita */
export function ajustaPista() {
  const t = $<HTMLElement>(".movil .game > .track");
  if (!t) return;
  t.classList.remove("apretada", "escondida");
  if (getComputedStyle(t).display === "none" || document.body.classList.contains("tumbado")) return;
  const n = t.querySelectorAll(".lane").length,
    alto = t.querySelector<HTMLElement>(".lanes").clientHeight;
  if (alto / n >= 21) return;
  t.classList.add("apretada");
  const q = t.previousElementSibling;
  if (q.scrollHeight > q.clientHeight + 1) t.classList.add("escondida");
}
