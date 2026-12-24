import { cfg } from "./portada";

/* Lo que comparten las pantallas de los juegos de mesa: botones de quien lleva la sala y la carta tapada */
let seguro = 0;
let viendo = false;
export function enlazaComunes() {
  document.querySelectorAll<HTMLElement>("[data-cfg]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.cfg === "fuera" && Date.now() - seguro > 4000) {
        seguro = Date.now();
        b.textContent = "¿Seguro? Toca otra vez para volver a la sala";
        return;
      }
      cfg({ k: b.dataset.cfg });
    };
  });
  document.querySelectorAll<HTMLElement>("[data-carta]").forEach((b) => {
    const caja = b.closest(".carta"),
      pon = (v: boolean) => {
        viendo = v;
        caja.classList.toggle("ver", v);
      };
    caja.classList.toggle("ver", viendo);
    b.onpointerdown = () => pon(true);
    b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        pon(true);
      }
    };
    b.onkeyup = b.onblur = () => pon(false);
  });
}
const tapa = () => {
  if (!viendo) return;
  viendo = false;
  document.querySelectorAll(".carta.ver").forEach((c) => c.classList.remove("ver"));
};
for (const e of ["pointerup", "pointercancel", "blur"]) addEventListener(e, tapa);
