import type { Mapa } from "../tipos";
import { CATEGORIAS } from "../datos/banco";
import { NIVELES } from "../rutas/niveles";
import { $, esc, ls, norm } from "../util";
import { E, anfi, hostNow, jugador, myAns, myCr, myKeys } from "../estado";
import { act, create, join, leave } from "../red/conexion";
import { NOMBRES, addExtra, lookup, rejected } from "../respuestas/listas";
import { avisoBusqueda, busqueda, nivelWiki, offList } from "../respuestas/wikipedia";
import { notaCorreccion } from "../respuestas/corrector";
import { finish } from "../reglas/carrera";
import { METROS_PAPA } from "../reglas/papa";
import { contadores, sfx } from "../sonido/audio";
import { sendRx } from "./reacciones";
import { render } from "./dibujar";
import { canEdit, cfg } from "./portada";
import { curSk } from "./vestidor";
import { enviaTecleo, tyT } from "./papa";
import { enlazaMesa } from "./mesa";
import { enlazaRomeria } from "./romeria";
import { openSummary } from "./resumen";
import { enlazaPestanas, esMovil } from "./movil";

export const abiertos: Mapa<boolean> = {};
/* posición de la lista de rutas */
let rutasX = 0;
export function enlazaEventos() {
  const on = (s: string, e: "click" | "submit" | "input" | "change" | "toggle", f: (e: any) => void) => {
    const el = $<HTMLElement>(s);
    if (el) el[`on${e}`] = f;
  };
  const nm = () => {
    E.miNombre = ($("#nm")?.value || "").trim();
    if (!E.miNombre) {
      E.joinErr = "Escribe tu nombre primero.";
      render();
      return false;
    }
    return true;
  };
  on("#mk", "click", () => {
    if (!nm()) return;
    ls.set("carrera.name", E.miNombre);
    E.joinErr = "";
    create();
  });
  on("#tvb", "click", () => {
    keepH();
    E.joinErr = "";
    create(0, true);
  });
  const jn = () => {
    if (!nm()) return;
    const c = ($("#cd").value || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (c.length !== 4) {
      E.joinErr = "El código tiene 4 letras.";
      return render();
    }
    ls.set("carrera.name", E.miNombre);
    E.joinErr = "";
    join(c);
  };
  on("#jn", "click", (e: Event) => {
    e.preventDefault();
    jn();
  });
  on("#hf", "submit", (e: Event) => {
    e.preventDefault();
    $("#cd")?.value ? jn() : $("#mk").click();
  });

  document.querySelectorAll<HTMLElement>("[data-hr]").forEach(
    (b) =>
      (b.onclick = () => {
        keepH();
        ls.set("tunte.ruta", b.dataset.hr);
        render();
      }),
  );
  document.querySelectorAll<HTMLElement>("[data-hj]").forEach(
    (b) =>
      (b.onclick = () => {
        keepH();
        ls.set("mesa.juego", b.dataset.hj);
        render();
      }),
  );
  if (E.sala?.ph === "rm") enlazaRomeria();
  if (E.sala?.ph === "jm") enlazaMesa();
  on("#back", "click", leave);
  on("#out", "click", leave);
  on("#rc", "click", () => join(E.codigo));
  function keepH() {
    const n = $("#nm"),
      c = $("#cd");
    if (n) E.miNombre = n.value;
    if (c) E.codigo = c.value.toUpperCase();
  }
  on("#dressb", "click", () => {
    keepH();
    E.dress = !E.dress;
    render();
  });
  const setSk = () => {
    keepH();
    ls.set("carrera.skin", E.mySkin);
    if (E.R && E.sala && jugador(E.myPeer)) act({ t: "skin", sk: E.mySkin });
    render();
  };
  document.querySelectorAll<HTMLElement>("[data-col]").forEach(
    (b) =>
      (b.onclick = () => {
        E.mySkin = { ...curSk(), c: +b.dataset.col };
        setSk();
      }),
  );
  document.querySelectorAll<HTMLElement>("[data-per]").forEach(
    (b) =>
      (b.onclick = () => {
        E.mySkin = { ...curSk(), p: +b.dataset.per };
        setSk();
      }),
  );
  document.querySelectorAll<HTMLElement>("[data-acc]").forEach(
    (b) =>
      (b.onclick = () => {
        E.mySkin = { ...curSk(), a: b.dataset.acc };
        setSk();
      }),
  );
  document.querySelectorAll<HTMLElement>("[data-mdl]").forEach(
    (b) =>
      (b.onclick = () => {
        E.mySkin = { ...curSk(), m: +b.dataset.mdl };
        setSk();
      }),
  );
  document.querySelectorAll<HTMLElement>("[data-des]").forEach(
    (b) =>
      (b.onclick = () => {
        E.mySkin = { ...curSk(), d: +b.dataset.des };
        setSk();
      }),
  );
  on("#cf", "submit", (e: Event) => {
    e.preventDefault();
    const i = $("#ans"),
      fb = $("#fb");
    let v = i.value.trim();
    if (!v) return;
    if (E.sugerencia && v === E.sugerencia.f) {
      v = E.sugerencia.t;
      i.value = v;
      contadores.sg = 1;
    }
    E.sugerencia = null;
    const L = lookup(E.sala.qt, v);
    if (busqueda?.run) return;
    if (L && !L.t) {
      offList(v, "#cf", "¡Otra!");
      return;
    }
    const key = L ? L.k : norm(v),
      mine = (myCr[E.sala.qn] ??= []);
    if (mine.some((x) => x[3] === key)) {
      fb.textContent = "«" + v + "» ya la has dicho. ¡Otra!";
      fb.className = "warn";
      i.select();
      return;
    }
    mine.push([v, L ? L.t : 0, L ? NIVELES[L.t].p : METROS_PAPA, key]);
    i.value = "";
    fb.textContent = "";
    fb.className = "fbh";
    act({ t: "cra", a: v, w: nivelWiki(v), rj: contadores.rj, sg: contadores.sg });
    contadores.rj = 0;
    contadores.sg = 0;
    sfx.ok();
    render();
    if (E.ultimaCorreccion) {
      const f = $("#fb");
      if (f) {
        f.className = "corrb";
        f.textContent = "Corregida: «" + E.ultimaCorreccion[0] + "» → " + E.ultimaCorreccion[1];
      }
      E.ultimaCorreccion = null;
    }
  });
  on("#inv", "click", async (e: MouseEvent) => {
    const b = e.currentTarget as HTMLElement,
      url = `${location.origin + location.pathname}#${E.codigo.toLowerCase()}`,
      text = `¡Únete a la mesa! Código ${E.codigo}`;
    // en el móvil, el menú de compartir: se manda el enlace sin salir de la página
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      b.textContent = "Copiado";
    } catch {
      b.textContent = "Código: " + E.codigo;
    }
    setTimeout(() => {
      if (b.isConnected) b.textContent = "Invitar";
    }, 2500);
  });
  if (E.sala?.ph === "lobby" && canEdit()) {
    document
      .querySelectorAll<HTMLElement>("[data-mode]")
      .forEach((b) => (b.onclick = () => cfg({ k: "mode", v: b.dataset.mode })));
    // solo los botones: el propio body también lleva data-juego
    document.querySelectorAll<HTMLElement>("button[data-juego]").forEach(
      (b) =>
        (b.onclick = () => {
          abiertos.jue = false;
          cfg({ k: "juego", v: b.dataset.juego });
        }),
    );
    document.querySelectorAll<HTMLElement>("[data-set]").forEach(
      (b) =>
        (b.onclick = () => {
          const v = b.dataset.v;
          cfg({ k: "set", s: b.dataset.set, v: isNaN(+v) ? v : +v });
        }),
    );
    document.querySelectorAll<HTMLInputElement>("[data-cat]").forEach(
      (b) =>
        (b.onchange = () => {
          const c = CATEGORIAS.filter((k) => $(`[data-cat="${k}"]`).checked);
          if (c.length || anfi.custom.trim()) cfg({ k: "cats", v: c });
          else b.checked = true;
        }),
    );
    document.querySelectorAll<HTMLElement>("button[data-ruta]").forEach(
      (b) =>
        (b.onclick = () => {
          ls.set("tunte.ruta", b.dataset.ruta);
          cfg({ k: "ruta", v: b.dataset.ruta });
        }),
    );
    on("#cus", "input", (e: { target: { value: string } }) => {
      anfi.custom = e.target.value.slice(0, 4000);
    });
    on("#go", "click", () => cfg({ k: "go" }));
  }
  document.querySelectorAll<HTMLDetailsElement>("details[data-d]").forEach((d) => {
    if (!esMovil() && d.classList.contains("despliega")) return;
    if (abiertos[d.dataset.d]) d.open = true;
    d.ontoggle = () => {
      abiertos[d.dataset.d] = d.open;
    };
  });
  enlazaPestanas();
  on("[data-listo]", "click", () => $("#dressb").click());
  const rt = $(".rutas");
  if (rt) {
    rt.scrollLeft = rutasX;
    rt.onscroll = () => {
      rutasX = rt.scrollLeft;
    };
  }
  on("#af", "submit", (e: Event) => {
    e.preventDefault();
    const i = $("#ans");
    let v = i.value.trim();
    if (!v) return;
    if (E.sugerencia && v === E.sugerencia.f) {
      v = E.sugerencia.t;
      i.value = v;
      contadores.sg = 1;
    }
    E.sugerencia = null;
    const k = E.sala.qn + "-" + E.sala.q.r,
      fb = $("#fb");
    const L = lookup(E.sala.qt, v);
    if (busqueda?.run) return;
    if (L && !L.t) {
      offList(v, "#af", "Prueba otra.");
      return;
    }
    const key = L ? L.k : norm(v);
    myKeys[E.sala.qn] ??= [];
    if (myKeys[E.sala.qn].includes(key)) {
      fb.textContent = "Esa ya la dijiste en esta pregunta. Prueba otra.";
      fb.className = "warn";
      i.select();
      sfx.no();
      return;
    }
    const us = (E.sala.used || []).find((u) => u[0] === key);
    if (us) {
      fb.textContent = "«" + us[1] + "» ya salió en una ronda anterior. ¡Busca otra!";
      fb.className = "warn";
      i.select();
      sfx.no();
      return;
    }
    myKeys[E.sala.qn].push(key);
    myAns[k] = v;
    act({ t: "ans", k, a: v, w: nivelWiki(v), rj: contadores.rj, sg: contadores.sg });
    contadores.rj = 0;
    contadores.sg = 0;
    sfx.ok();
    render();
  });
  on("#ans", "input", () => {
    if (E.sala?.ph === "pt") {
      const f = $("#fb");
      if (f && f.className === "fbh" && f.textContent) f.textContent = "";
      enviaTecleo();
    }
  });
  document.querySelectorAll<HTMLElement>("#pf .pri,#cf .pri").forEach((b) => {
    b.onmousedown = (e: Event) => e.preventDefault();
  });
  on("#pf", "submit", (e: Event) => {
    e.preventDefault();
    const i = $("#ans"),
      fb = $("#fb"),
      say = (h: string, c = "fbh") => {
        fb.className = c;
        fb.innerHTML = h;
      };
    let v = i.value.trim();
    if (!v || E.sala.ph !== "pt") return;
    if (busqueda?.run) return;
    if (E.sala.pt.h !== E.myPeer)
      return say("Espera tu turno: cuando te llegue la papa, pulsa Enter y ya la tienes escrita.");
    if (hostNow() < E.sala.pt.st) return say("Un momento: tu turno empieza enseguida.");
    if (E.sugerencia && v === E.sugerencia.f) {
      v = E.sugerencia.t;
      i.value = v;
      contadores.sg = 1;
    }
    E.sugerencia = null;
    const L = lookup(E.sala.qt, v),
      key = L && L.t ? L.k : norm(v);
    if (L && !L.t) {
      offList(v, "#pf", "¡Rápido, otra!");
      return;
    }
    if (E.sala.pt.said.some((x) => x[2] === key)) {
      say("<b>" + esc(v) + "</b> ya ha salido. ¡Rápido, otra!", "warn");
      i.select();
      return;
    }
    i.value = "";
    clearTimeout(tyT);
    const nm = (L && L.t && NOMBRES[E.sala.qt]?.get(L.k)) || v;
    act({ t: "pas", a: v, w: nivelWiki(v), rj: contadores.rj, sg: contadores.sg });
    contadores.rj = 0;
    contadores.sg = 0;
    sfx.ok();
    E.ultimaCorreccion = null;
    const f2 = $("#fb");
    if (f2 && E.sala.ph === "pt" && !f2.innerHTML.includes("Pregunta nueva")) {
      f2.className = "fbh";
      f2.innerHTML = `<b>${esc(nm)}</b>${notaCorreccion(v)} ${L && L.t ? esc(NIVELES[L.t].n) + ", +" + NIVELES[L.t].p + " m" : ""}. ¡Papa pasada!`;
    }
  });
  on("#nx", "click", () => {
    if (E.isHost && E.sala.ph === "rev") finish();
  });
  if (busqueda?.run) avisoBusqueda();
  document
    .querySelectorAll<HTMLElement>("[data-vote]")
    .forEach((b) => (b.onclick = () => act({ t: "vote", to: b.dataset.vote })));
  on("#veto", "click", () => act({ t: "veto" }));
  on("#again", "click", () => cfg({ k: "again" }));
  on("#tsw", "click", () => act({ t: "team" }));
  document
    .querySelectorAll<HTMLSelectElement>("[data-guess]")
    .forEach((sel) => (sel.onchange = () => act({ t: "guess", o: sel.dataset.guess, to: sel.value })));
  on("#sumb", "click", openSummary);
  document
    .querySelectorAll<HTMLElement>("[data-rx]")
    .forEach((b) => (b.onclick = () => sendRx(+b.dataset.rx)));
  on("#cprej", "click", async (e: { currentTarget: { textContent: string } }) => {
    const t = rejected.map((r) => r.q + " → " + r.a).join("\n");
    try {
      await navigator.clipboard.writeText(t);
      e.currentTarget.textContent = "Copiadas";
    } catch {
      e.currentTarget.textContent = "No se pudo copiar";
    }
  });
  on("#clrej", "click", () => {
    rejected.length = 0;
    ls.set("carrera.rech", []);
    render();
  });
  document.querySelectorAll<HTMLElement>("[data-okr]").forEach(
    (b) =>
      (b.onclick = () => {
        const r = rejected[+b.dataset.okr];
        if (!r) return;
        addExtra(r.q, r.a);
        rejected.splice(+b.dataset.okr, 1);
        ls.set("carrera.rech", rejected);
        render();
      }),
  );
}
