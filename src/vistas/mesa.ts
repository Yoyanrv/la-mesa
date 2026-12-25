import type { Id, Juego, Mapa } from "../tipos";
import { E, jugador, personaDe, pname } from "../estado";
import { act } from "../red/conexion";
import { ausentesJuego, motor, ordenPuntos } from "../juegos/base";
import { nombres } from "../reglas/romeria";
import { esc } from "../util";
import { canEdit } from "./portada";
import { enlazaComunes } from "./comunes";
import { rxBar } from "./reacciones";

export type Seg = (k: string, v: string[][], l: string) => string;
/* lo que cada juego pone en la pantalla; el marco es el mismo para todos */
export interface Marco {
  meta: string;
  titulo: string;
  cuerpo: string;
  panel?: string;
  /* texto del botón de seguir, para quien lleva la sala */
  sigue?: string;
  /* el juego ocupa toda la pantalla, sin cabecera ni desplazamiento, y se coloca él solo */
  entera?: boolean;
}
export interface Pantalla {
  vista(): Marco;
  enlaza?(): void;
  pasos: string;
  ajustes(segL: Seg): string;
  /* lo que se elige en la sala a la vista de todos, antes de las instrucciones */
  antes?(dis: string): string;
  /* lo que contaría este móvil si hubiera que recomponer la partida */
  recuerdo?(): unknown;
  suena(f: string): void;
  charla: boolean;
}
export const PANTALLAS: Partial<Record<Juego, Pantalla>> = {};
export const pantalla = () => PANTALLAS[E.sala?.juego];
export const recuerdo = () => pantalla()?.recuerdo?.() ?? E.privJ;

export const quien = (id: Id) => (id === E.myPeer ? "Tú" : esc(pname(id)));
export const lista = (ids: Id[]) => esc(nombres(ids));
export const juego = () => !!jugador(E.myPeer);
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/* quién falta se saca de lo que es público, así que vale para todos los móviles */
export function espera(hecho: string) {
  const L = motor()
    .pendientes()
    .filter((id) => id !== E.myPeer);
  return `<p class="sent">${hecho}${L.length ? ` Falta${L.length > 1 ? "n" : ""} ${lista(L)}.` : ""}</p>`;
}

export const tiempo = () => {
  const j = E.sala.jg;
  return j.en
    ? `<div class="bar" data-st="${j.st}" data-en="${j.en}"><b></b></div><p class="secs"><span data-st="${j.st}" data-en="${j.en}"></span> s</p>`
    : "";
};
/* la gente, en tarjetas; con acción, se pueden tocar */
export function gente(
  f: (id: Id) => { nota?: string; cls?: string; toca?: string } = () => ({}),
  ids: Id[] = E.sala.ord,
) {
  return `<div class="gente">${ids
    .map((id) => {
      const x = f(id),
        cls = `per ${x.cls || ""} ${id === E.myPeer ? "yo" : ""} ${E.sala.pl[id].off ? "ido" : ""}`,
        dentro = `<span class="fig">${personaDe(id)}</span><b>${quien(id)}</b><small>${E.sala.pl[id].off ? "Se ha ido" : x.nota || ""}</small>`;
      return x.toca
        ? `<button type="button" class="${cls}" data-ja="${x.toca}" data-to="${esc(id)}">${dentro}</button>`
        : `<div class="${cls}">${dentro}</div>`;
    })
    .join("")}</div>`;
}
export function marcador(titulo = "Puntos") {
  const { pts, delta } = E.sala.jg;
  let puesto = 0,
    antes = -1;
  return `<p class="lbl">${titulo}</p><ol class="marcador">${ordenPuntos(pts)
    .map((id, i) => {
      const n = pts[id] || 0;
      if (n !== antes) puesto = i + 1;
      antes = n;
      return `<li class="${id === E.myPeer ? "yo" : ""}"><span>${puesto}</span>${personaDe(id)}<b>${quien(id)}</b>${delta[id] ? `<i>+${delta[id]}</i>` : ""}<em>${n}</em></li>`;
    })
    .join("")}</ol>`;
}
export function ganadores() {
  const { pts } = E.sala.jg,
    max = Math.max(...E.sala.ord.map((id) => pts[id] || 0));
  return E.sala.ord.filter((id) => (pts[id] || 0) === max);
}
export const textoGana = (ids: Id[]) =>
  ids.length === 1
    ? ids[0] === E.myPeer
      ? "¡Has ganado!"
      : `Gana ${pname(ids[0])}`
    : `Empate: ${nombres(ids)}`;

/* quién falta, seguir y volver a la sala: lo que solo maneja quien lleva la sala */
function mandos(sigue: string | undefined, fin: boolean) {
  const aus = canEdit() ? ausentesJuego() : [],
    falta = aus.length
      ? `<p class="warn">${lista(aus)} ${aus.length > 1 ? "se han ido" : "se ha ido"} y ${aus.length > 1 ? "les" : "le"} toca. <button data-cfg="sinoff">Seguir sin ${aus.length > 1 ? "ellos" : esc(pname(aus[0]))}</button></p>`
      : "",
    boton = sigue && canEdit() ? `<button class="pri big" data-cfg="sig">${sigue}</button>` : "",
    vuelve = fin
      ? canEdit()
        ? `<button class="${boton ? "seg2" : "pri big"}" data-cfg="again">Volver a la sala</button>`
        : `<p class="note">Quien lleva la sala decide si se juega otra.</p>`
      : "";
  return { falta, boton, vuelve };
}
/* el menú de los juegos a pantalla completa: sala, sonido y charla */
let menu = false;
export const botonMenu = () =>
  `<button type="button" class="menub" data-menu aria-label="Menú, sonido y charla" aria-expanded="${menu}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg></button>`;
export function vistaMesa() {
  const j = E.sala.jg,
    p = pantalla(),
    m: Marco =
      j.f === "recu"
        ? {
            meta: "Cambio de anfitrión",
            titulo: "Un momento…",
            cuerpo:
              "<p>Quien llevaba la sala se ha ido. Estamos recomponiendo la partida con lo que sabe cada uno.</p>",
          }
        : p.vista(),
    fin = j.f === "fin" || (E.sala.juego === "chiringuito" && j.f === "res"),
    { falta, boton, vuelve } = mandos(m.sigue, fin),
    charla = p.charla && !motor().mudo?.(E.myPeer) ? '<div id="charla"></div>' : "",
    fuera =
      canEdit() && !fin
        ? `<button class="link acabar" data-cfg="fuera">Dejar la partida a medias</button>`
        : "";
  document.body.classList.toggle("entera", !!m.entera);
  if (m.entera)
    return `<section class="jgo jm entera j-${E.sala.juego} f-${j.f}">${m.cuerpo.replace("<!--mandos-->", boton + vuelve + (fin ? rxBar() : "")).replace("<!--falta-->", falta && `<div class="avisos">${falta}</div>`)}<div class="cajon">${m.panel || ""}${charla}${fuera}</div></section>`;
  return `<section class="jgo jm j-${E.sala.juego} f-${j.f}"><div class="game ${m.panel ? "" : "solo"}"><div class="qbox"><div class="meta"><span>${m.meta}</span></div><p class="q">${esc(m.titulo)}</p>${falta}${m.cuerpo}${boton}${vuelve}</div>${m.panel ? `<div class="panel mesa">${m.panel}</div>` : ""}</div><div class="abajo">${fin ? rxBar() : ""}${charla}${fuera}</div></section>`;
}
export function enlazaMesa() {
  enlazaComunes();
  document.body.classList.toggle("menua", menu);
  document.querySelectorAll<HTMLElement>("[data-menu]").forEach((b) => {
    b.onclick = () => {
      menu = !menu;
      document.body.classList.toggle("menua", menu);
      b.setAttribute("aria-expanded", String(menu));
    };
  });
  document.querySelectorAll<HTMLElement>("[data-ja]").forEach((b) => {
    b.onclick = () => act({ t: "jg", a: b.dataset.ja, to: b.dataset.to, v: b.dataset.v });
  });
  document.querySelectorAll<HTMLFormElement>("form[data-jf]").forEach((f) => {
    f.onsubmit = (e) => {
      e.preventDefault();
      const i = f.querySelector<HTMLInputElement>("[data-keep]"),
        v = i.value.trim();
      if (!v) return i.focus();
      act({ t: "jg", a: f.dataset.jf, v });
    };
  });
  pantalla()?.enlaza?.();
}

/* lo que se está escribiendo sobrevive a un repintado */
type Campo = HTMLInputElement | HTMLTextAreaElement;
export function guardaCampos() {
  const L: Mapa<{ v: string; f: boolean; a: number; b: number }> = {};
  document.querySelectorAll<Campo>(".jm [data-keep]").forEach((i) => {
    L[i.dataset.keep] = {
      v: i.value,
      f: document.activeElement === i,
      a: i.selectionStart,
      b: i.selectionEnd,
    };
  });
  return () => {
    document.querySelectorAll<Campo>(".jm [data-keep]").forEach((i) => {
      const x = L[i.dataset.keep];
      if (x) {
        i.value = x.v;
        i.dispatchEvent(new Event("input"));
        if (x.f) {
          i.focus({ preventScroll: true });
          i.setSelectionRange(x.a, x.b);
        }
      } else if (matchMedia("(pointer: fine)").matches) i.focus({ preventScroll: true });
    });
  };
}
