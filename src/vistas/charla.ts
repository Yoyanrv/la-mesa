import { E, pname } from "../estado";
import { act } from "../red/conexion";

/* Charla escrita, para quien juega desde su casa. Es siempre el mismo elemento: se recoloca en cada
   pintado, así no se pierde lo que se está escribiendo ni el foco */
let caja: HTMLDetailsElement = null;
let vistos = 0;
let clave = "";
function monta() {
  caja = document.createElement("details");
  caja.className = "charla";
  caja.innerHTML = `<summary><span>Charla<small>para jugar cada uno en su casa</small></span><b class="nuevos" hidden></b></summary><div class="ch-l" role="log"></div><form class="ch-f"><input maxlength="160" autocomplete="off" aria-label="Escribe a los demás" placeholder="Escribe a los demás"><button>Enviar</button></form>`;
  const i = caja.querySelector("input");
  caja.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const v = i.value.trim();
    if (!v) return;
    act({ t: "ch", v });
    i.value = "";
  };
  caja.ontoggle = () => pintaCharla();
}
export function pintaCharla() {
  const L = E.sala?.charla || [];
  if (!caja) monta();
  const k = L.length + "|" + (L.at(-1)?.join() || ""),
    l = caja.querySelector<HTMLElement>(".ch-l"),
    n = caja.querySelector<HTMLElement>(".nuevos");
  if (k !== clave) {
    // el anfitrión guarda las últimas 40: al llegar una más la cuenta no crece, pero la clave sí cambia
    if (L.length < vistos) vistos = 0;
    else if (L.length === 40 && vistos === 40) vistos = 39;
    clave = k;
    l.replaceChildren(
      ...L.map(([id, v]) => {
        const p = document.createElement("p"),
          b = document.createElement("b");
        b.textContent = id === E.myPeer ? "Tú" : pname(id);
        if (id === E.myPeer) p.className = "yo";
        p.append(b, " ", v);
        return p;
      }),
    );
  }
  if (!L.length) l.textContent = "Nadie ha escrito todavía.";
  if (caja.open) {
    vistos = L.length;
    l.scrollTop = l.scrollHeight;
  }
  const f = L.length - vistos;
  n.hidden = f <= 0;
  n.textContent = f === 1 ? "1 nuevo" : f + " nuevos";
}
export const focoCharla = () => (caja?.contains(document.activeElement) ? caja.querySelector("input") : null);
export function colocaCharla(foco: HTMLInputElement | null) {
  const h = document.querySelector("#charla");
  if (!h) return;
  pintaCharla();
  h.replaceWith(caja);
  if (caja.open) caja.querySelector(".ch-l").scrollTop = 1e6;
  foco?.focus({ preventScroll: true });
}
