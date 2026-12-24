import type { Pagina, PrivadoRecado, Recado, Trazo } from "../../tipos";
import { E, hostNow, pname } from "../../estado";
import { act } from "../../red/conexion";
import { idea } from "../../juegos/recado";
import { esc } from "../../util";
import { sfx } from "../../sonido/audio";
import { calm } from "../efectos";
import { colocaLienzo, dibujo, imagenRecado, loDibujado } from "../lienzo";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, espera, gente, juego, quien, tiempo } from "../mesa";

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
}
/* al acabarse el tiempo se manda lo que haya */
setInterval(() => {
  const j = E.sala?.jg as Recado;
  if (E.sala?.ph !== "jm" || E.sala.juego !== "recado" || j.f !== "paso" || !j.en) return;
  if (juego() && !j.listos.includes(E.myPeer) && hostNow() >= j.en) envia();
}, 300);

const hoja = (pag: Pagina | null, nueva = false) =>
  `<li class="${nueva ? "nueva" : ""} ${pag?.k || "x"}">${pag ? `<p class="autor">${quien(pag.id)} ${pag.k === "d" ? (pag.id === E.myPeer ? "dibujas" : "dibuja") : pag.id === E.myPeer ? "escribes" : "escribe"}</p>${pag.k === "d" ? dibujo(pag.v as Trazo[]) : `<p class="nota">${esc(pag.v)}</p>`}` : '<p class="nota vacia">Aquí no dio tiempo</p>'}</li>`;

function vista(): Marco {
  const j = J(),
    p = P();
  if (j.f === "paso") {
    const meta = `Paso ${j.p + 1} de ${j.P}`,
      hecho = j.listos.includes(E.myPeer);
    if (j.p === 0 && !hecho && enviada !== clave()) memoria.clear();
    if (p?.prev) apunta(p.c, p.p - 1, p.prev);
    if (!juego() || hecho || !p)
      return {
        meta,
        titulo: hecho ? "Pasado el recado" : j.tipo === "d" ? "Están dibujando" : "Están escribiendo",
        cuerpo: `${tiempo()}${espera(hecho ? "Hecho." : "")}`,
        panel: gente((id) => ({
          nota: j.listos.includes(id) ? "Listo" : j.tipo === "d" ? "Dibujando…" : "Escribiendo…",
        })),
      };
    if (j.tipo === "d")
      return {
        meta,
        titulo: "Dibuja esto",
        cuerpo: `<p class="encargo">${esc(p.prev?.v || suplente(clave()))}</p>${tiempo()}<div id="lienzo"></div><button class="pri big" data-envia>Pasar el dibujo</button>`,
      };
    const campo = (ph: string) =>
      `<form class="ansrow" data-recado><input data-keep="pag" maxlength="90" autocomplete="off" aria-label="${ph}" placeholder="${ph}"><button class="pri">Pasar</button></form>`;
    if (!j.p)
      return {
        meta,
        titulo: "Escribe un recado",
        cuerpo: `<p>Una frase que dé juego para dibujarla: quién, qué hace y dónde.</p>${tiempo()}${campo("Una cabra conduciendo una guagua")}<button class="seg2" data-idea>Dame una idea</button>`,
      };
    return {
      meta,
      titulo: p.prev ? "¿Qué ves aquí?" : "Aquí no hay dibujo",
      cuerpo: `${tiempo()}${p.prev ? dibujo(p.prev.v as Trazo[]) : "<p>A quien le tocaba no le dio tiempo. Invéntate una frase y que siga el lío.</p>"}${campo(p.prev ? "Descríbelo en una frase" : "Invéntate una frase")}`,
    };
  }
  if (j.f === "album") {
    const n = j.pags.length,
      ult = n >= j.total;
    return {
      meta: `Recado ${j.c + 1} de ${j.orden.length}`,
      titulo: j.orden[j.c] === E.myPeer ? "Tu recado" : `El recado de ${pname(j.orden[j.c])}`,
      cuerpo: `<ol class="hojas">${j.pags.map((x, i) => hoja(x, i === n - 1)).join("")}</ol>${ult ? `<p class="corto"><span>Salió</span> ${esc(j.pags[0]?.v || "nada")} <span>y llegó</span> ${esc(j.pags[n - 1]?.v || "nada")}</p><button class="seg2" data-guarda>Guardar como imagen</button>` : ""}`,
      sigue: !ult ? "Siguiente página" : j.c + 1 < j.orden.length ? "Siguiente recado" : "Terminar",
    };
  }
  return {
    meta: "Fin",
    titulo: "No queda ni un recado",
    cuerpo: "<p>Aquí no gana nadie: gana el lío que se ha montado.</p>",
  };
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
    if (f === "album") {
      sfx.reveal();
      document
        .querySelector(".hojas .nueva")
        ?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" });
    }
    if (f === "fin") {
      sfx.win();
      confetti();
    }
  },
  pasos: `<p>Un recado va <b>pasando de mano en mano</b>, y al final no se parece en nada.</p><ol class="pasos"><li><b>Cada uno escribe una frase</b> y se la pasa al siguiente.</li><li><b>Quien la recibe la dibuja</b> y pasa solo el dibujo.</li><li><b>El siguiente escribe lo que cree ver,</b> otro lo dibuja, y así hasta el final.</li></ol><p>Después se enseña cada recado paso a paso. No hay puntos: se juega para reírse.</p>`,
  ajustes: () => "",
};
