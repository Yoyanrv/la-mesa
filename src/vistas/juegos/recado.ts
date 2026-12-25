import type { Pagina, PrivadoRecado, Recado, Trazo } from "../../tipos";
import { E, hostNow, personaDe, pname } from "../../estado";
import { act } from "../../red/conexion";
import { idea } from "../../juegos/recado";
import { esc } from "../../util";
import { noise, sfx } from "../../sonido/audio";
import { calm } from "../efectos";
import { colocaLienzo, dibujo, imagenRecado, loDibujado } from "../lienzo";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, juego, quien } from "../mesa";
import { render } from "../dibujar";
import { escena, fila } from "../escena";

const J = () => E.sala.jg as Recado;
const P = () => E.privJ as PrivadoRecado | null;
/* lo que ha pasado por este móvil: sirve para rehacer los recados si se va quien lleva la sala */
const memoria = new Map<string, [number, number, Pagina]>();
const apunta = (c: number, p: number, pag: Pagina | null) => pag && memoria.set(c + "-" + p, [c, p, pag]);
/* idea de repuesto si a quien iba antes no le dio tiempo; no cambia mientras dure la página */
const repuesto = new Map<string, string>();
const suplente = (k: string) => repuesto.get(k) || (repuesto.set(k, idea()), repuesto.get(k));
let enviada = "";
const clave = () => `${J().orden.join()}|${J().p}|${P()?.c}`;

function envia() {
  const j = J(),
    p = P();
  if (!p || p.p !== j.p || enviada === clave()) return;
  const i = document.querySelector<HTMLInputElement>("[data-keep='pag']"),
    v = j.tipo === "d" ? loDibujado(clave()) : (i?.value || "").trim();
  enviada = clave();
  if (v.length) apunta(p.c, p.p, { k: j.tipo, id: E.myPeer, v });
  act({ t: "jg", a: "pag", v: String(j.p), d: { k: j.tipo, v } });
  if (v.length) despega();
}
/* al acabarse el tiempo se manda lo que haya */
setInterval(() => {
  const j = E.sala?.jg as Recado;
  if (E.sala?.ph !== "jm" || E.sala.juego !== "recado" || j.f !== "paso" || !j.en) return;
  if (juego() && !j.listos.includes(E.myPeer) && hostNow() >= j.en) envia();
}, 300);

/* ---- el álbum: la página de ahora, en grande, y las demás colgadas de la cuerda ---- */
let mirando = { k: "", i: -1 };
const paginaDe = (pag: Pagina | null) =>
  !pag
    ? '<p class="nota vacia">Aquí no dio tiempo</p>'
    : pag.k === "d"
      ? dibujo(pag.v as Trazo[])
      : `<p class="nota ${String(pag.v).length > 48 ? "larga" : ""}">${esc(pag.v)}</p>`;
const autor = (pag: Pagina | null) =>
  pag
    ? `${quien(pag.id)} ${pag.k === "d" ? (pag.id === E.myPeer ? "dibujas" : "dibuja") : pag.id === E.myPeer ? "escribes" : "escribe"}`
    : "";
const hoja = (dentro: string, cls = "") =>
  `<div class="hoja-papel ${cls}"><i class="chincheta"></i>${dentro}</div>`;

function vista(): Marco {
  const j = J(),
    p = P(),
    pinta = (x: Parameters<typeof escena>[0], sigue?: string): Marco => ({
      meta: "",
      titulo: "",
      entera: true,
      sigue,
      cuerpo: escena(x),
    });
  if (j.f === "paso") {
    const sub = `Paso ${j.p + 1} de ${j.P}`,
      hecho = j.listos.includes(E.myPeer),
      quienes = () => fila((id) => ({ lista: j.listos.includes(id) }));
    if (j.p === 0 && !hecho && enviada !== clave()) memoria.clear();
    if (p?.prev) apunta(p.c, p.p - 1, p.prev);
    if (!juego() || hecho || !p)
      return pinta({
        sub,
        titulo: hecho ? "Recado pasado" : j.tipo === "d" ? "Están dibujando" : "Están escribiendo",
        centro: `<div class="mesaR">${hoja(`<div class="avion">${AVION}</div><p class="nota">${hecho ? "Tu papel ya va volando." : "Los papeles van de mano en mano."}</p>`)}${quienes()}</div>`,
      });
    if (j.tipo === "d")
      return pinta({
        sub: `${sub}. Dibuja esto`,
        titulo: esc(p.prev?.v || suplente(clave())),
        centro: '<div class="mesaR dibuja"><div id="lienzo"></div></div>',
        pie: '<button class="pri big" data-envia>Pasar el dibujo</button>',
        cls: "encarga",
      });
    const campo = (ph: string) =>
      `<form class="ansrow" data-recado><input data-keep="pag" maxlength="90" autocomplete="off" aria-label="${ph}" placeholder="${ph}"><button class="pri">Pasar</button></form>`;
    if (!j.p)
      return pinta({
        sub,
        titulo: "Escribe un recado",
        centro: `<div class="mesaR">${hoja(`<p>Una frase que dé juego para dibujarla: <b>quién, qué hace y dónde</b>.</p>${campo("Una cabra conduciendo una guagua")}<button class="seg2" data-idea>Dame una idea</button>`, "rayas")}${quienes()}</div>`,
      });
    return pinta({
      sub,
      titulo: p.prev ? "¿Qué ves aquí?" : "Aquí no hay dibujo",
      centro: `<div class="mesaR">${hoja(`${p.prev ? dibujo(p.prev.v as Trazo[]) : "<p>A quien le tocaba no le dio tiempo. Invéntate una frase y que siga el lío.</p>"}${campo(p.prev ? "Descríbelo en una frase" : "Invéntate una frase")}`)}</div>`,
    });
  }
  if (j.f === "album") {
    const n = j.pags.length,
      ult = n >= j.total,
      k = `${j.c}-${n}`;
    // al llegar una página nueva se vuelve a la última
    if (mirando.k !== k) mirando = { k, i: n - 1 };
    const pag = j.pags[mirando.i],
      cierre = ult && mirando.i === n - 1;
    return pinta(
      {
        sub: `Recado ${j.c + 1} de ${j.orden.length}`,
        titulo: j.orden[j.c] === E.myPeer ? "Tu recado" : `El recado de ${esc(pname(j.orden[j.c]))}`,
        alto: `<ol class="cuerda">${j.pags
          .map(
            (x, i) =>
              `<li class="${i === mirando.i ? "sel" : ""}"><button type="button" data-pagina="${i}" aria-label="Página ${i + 1}">${x?.k === "d" ? dibujo(x.v as Trazo[]) : `<span>${x ? esc(x.v) : "…"}</span>`}</button></li>`,
          )
          .join("")}${"<li class='falta'></li>".repeat(Math.max(0, j.total - n))}</ol>`,
        centro: `<div class="mesaR">${hoja(`<p class="autor">${pag ? `${personaDe(pag.id)}${autor(pag)}` : ""}</p>${paginaDe(pag)}`, "cae" + (mirando.i % 2 ? " torcida" : ""))}${
          cierre
            ? `<p class="corto"><span>Salió</span> <b>${esc(j.pags[0]?.v || "nada")}</b> <span>y llegó</span> <b>${esc(j.pags[n - 1]?.v || "nada")}</b></p>`
            : ""
        }</div>`,
        pie: ult ? '<button class="seg2" data-guarda>Guardar como imagen</button>' : "",
      },
      !ult ? "Siguiente página" : j.c + 1 < j.orden.length ? "Siguiente recado" : "Terminar",
    );
  }
  return pinta({
    titulo: "No queda ni un recado",
    centro: `<div class="mesaR">${hoja(`<div class="avion">${AVION}</div><p class="nota">Aquí no gana nadie: gana el lío que se ha montado.</p>`)}${fila()}</div>`,
  });
}
const AVION =
  '<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M4 44L116 4 84 80 54 58Z" fill="#fff" stroke="#9fb2cb" stroke-width="3" stroke-linejoin="round"/><path d="M116 4L54 58v26l14-16" fill="#dfe8f2" stroke="#9fb2cb" stroke-width="3" stroke-linejoin="round"/></svg>';
/* al pasarlo, el papel se dobla y sale volando */
function despega() {
  if (calm()) return;
  const e = document.createElement("div");
  e.className = "despega";
  e.innerHTML = AVION;
  document.body.append(e);
  setTimeout(() => e.remove(), 1300);
  noise(0.5, { type: "bandpass", f: 900, g: 0.18 });
}

PANTALLAS.recado = {
  charla: false,
  vista,
  recuerdo: () => [...memoria.values()],
  enlaza() {
    if (J().f === "paso") colocaLienzo(clave());
    const una = (s: string, f: (b: HTMLElement) => void) => {
      const b = document.querySelector<HTMLElement>(s);
      if (b) b.onclick = () => f(b);
    };
    const campo = document.querySelector<HTMLInputElement>("[data-keep='pag']"),
      form = document.querySelector<HTMLFormElement>("[data-recado]");
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault();
        if (campo.value.trim()) envia();
        else campo.focus();
      };
    una("[data-idea]", () => {
      campo.value = idea();
    });
    una("[data-envia]", (b) => {
      if (loDibujado(clave()).length) envia();
      else b.textContent = "Dibuja algo primero";
    });
    document.querySelectorAll<HTMLElement>("[data-pagina]").forEach((b) => {
      b.onclick = () => {
        mirando.i = +b.dataset.pagina;
        render();
      };
    });
    una("[data-guarda]", (b) => {
      b.textContent = "Guardando…";
      void imagenRecado(J().pags, (id) => pname(id)).then((im) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(im);
        a.download = "recado.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        b.textContent = "Guardada";
      });
    });
  },
  suena(f) {
    if (f === "paso") sfx.pass();
    if (f === "album") sfx.reveal();
    if (f === "fin") {
      sfx.win();
      confetti();
    }
  },
  pasos: `<p>Un recado va <b>pasando de mano en mano</b>, y al final no se parece en nada.</p><ol class="pasos"><li><b>Cada uno escribe una frase</b> y se la pasa al siguiente.</li><li><b>Quien la recibe la dibuja</b> y pasa solo el dibujo.</li><li><b>El siguiente escribe lo que cree ver,</b> otro lo dibuja, y así hasta el final.</li></ol><p>Después se enseña cada recado paso a paso. No hay puntos: se juega para reírse.</p>`,
  ajustes: () => "",
};
