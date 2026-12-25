import type { Id, Marcas, MejorRespuesta } from "../tipos";
import { ic } from "../dibujos/guaguas";
import { esc } from "../util";
import { awI } from "../dibujos/escenas";
import { DEST, T5 } from "../rutas/rutas";
import { E, guaguaDe, pname } from "../estado";
import { EQUIPOS, teamSums, teamsOn } from "../reglas/partida";
import { LISTAS, rejected } from "../respuestas/listas";
import { rxBar } from "./reacciones";
import { canEdit, vipId } from "./portada";
import { esMovil, pestanas } from "./movil";

export function vistaPremios() {
  const A = calculaPremios(false);
  if (!A.length) return "";
  return `<div class="awards">${A.map(([e, t, d], i) => `<div class="aw" style="animation-delay:${i * 0.25}s"><span class="ae">${awI(e)}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join("")}</div>`;
}
export function calculaPremios(plain: boolean) {
  const ids = E.sala.ord.filter((id) => E.sala.pl[id].st),
    A: string[][] = [];
  if (!ids.length) return A;
  const top = (f: (s: Marcas) => number, min = 1): [Id, number] | null => {
    let b: Id | null = null,
      v = min - 1;
    ids.forEach((id) => {
      const x = f(E.sala.pl[id].st);
      if (x > v) {
        v = x;
        b = id;
      }
    });
    return b ? [b, v] : null;
  };
  const who = (id: Id) => (plain || id !== E.myPeer ? pname(id) : "Tú");
  let r = top((s) => s.l);
  if (r)
    A.push([
      "rey",
      E.ruta.rey[1],
      `${who(r[0])}: ${r[1]} ${r[1] === 1 ? "respuesta" : "respuestas"} ${T5()}`,
    ]);
  r = top((s) => s.a);
  if (r)
    A.push([
      "normal",
      "El más normal del grupo",
      `${who(r[0])}: ${r[1]} ${r[1] === 1 ? "respuesta" : "respuestas"} que diría cualquiera`,
    ]);
  r = top((s) => s.r + s.sg);
  if (r)
    A.push([
      "dicc",
      "Diccionario roto",
      `${who(r[0])}: ${r[1]} ${r[1] === 1 ? "respuesta rechazada o corregida" : "respuestas rechazadas o corregidas"}`,
    ]);
  r = top((s) => s.b);
  if (r)
    A.push([
      "blanco",
      "Mente en blanco",
      `${who(r[0])}: ${r[1]} ${r[1] === 1 ? "vez" : "veces"} sin responder`,
    ]);
  r = top((s) => s.x);
  if (r)
    A.push([
      "papa",
      "Manos de mantequilla",
      `${who(r[0])}: se le quemó la papa ${r[1]} ${r[1] === 1 ? "vez" : "veces"}`,
    ]);
  r = top((s) => s.n);
  if (r && E.sala.mode === "patata")
    A.push(["rapido", "Más rápido que la papa", `${who(r[0])}: ${r[1]} respuestas`]);
  if (r && E.sala.mode === "crono")
    A.push(["metra", "Ametralladora", `${who(r[0])}: ${r[1]} respuestas válidas`]);
  let best: [Id, MejorRespuesta] = null;
  ids.forEach((id) => {
    const b = E.sala.pl[id].st.best;
    if (b && (!best || b[1] > best[1][1] || (b[1] === best[1][1] && b[2] > best[1][2]))) best = [id, b];
  });
  if (best && best[1][2] >= 4)
    A.push([
      "noche",
      "Respuesta de la noche",
      `«${best[1][0]}», ${best[0] === E.myPeer && !plain ? "tuya" : "de " + who(best[0])}, en «${best[1][3]}»`,
    ]);
  return A;
}
export function vistaFinal() {
  const rank = E.sala.ord.slice().sort((a, b) => (E.sala.pl[a].place || 99) - (E.sala.pl[b].place || 99));
  const w = E.sala.win,
    nm = (id: string) => esc(id === E.myPeer ? "Tú" : E.sala.pl[id].n);
  const todos: [Id, number, string, string][] = [
    [rank[1], 2, "118px", "#dfe6ee"],
    [rank[0], 1, "164px", "#ffc629"],
    [rank[2], 3, "92px", "#f2a56b"],
  ];
  const pod = todos.filter((x) => x[0]);
  const titulo = `<h2 class="title sm">${w ? (w === E.myPeer ? "¡Has llegado a " + DEST() + "!" : esc(pname(w)) + " llega a " + DEST()) : "Nadie llega a " + DEST()}</h2>`;
  const podio = `<div class="podium">${pod.map(([id, n, h, c]) => `<div class="pod p${n}">${guaguaDe(id, { fly: n === 1 })}<div class="st" style="--h:${h};--c:${c}"><em>${n}</em><b>${nm(id)}</b><span>${E.sala.pl[id].tot} m</span></div></div>`).join("")}</div>
  ${
    rank.length > 3
      ? `<div class="panel rank">${rank
          .slice(3)
          .map(
            (id) =>
              `<div class="rkr ${id === E.myPeer ? "me" : ""}"><span>${E.sala.pl[id].place || "–"}º</span>${guaguaDe(id)}<span>${nm(id)}</span><span>${E.sala.pl[id].tot} m</span></div>`,
          )
          .join("")}</div>`
      : ""
  }
  ${
    teamsOn()
      ? (() => {
          const t = teamSums();
          return `<p class="teamwin">${t[0] === t[1] ? "Empate entre equipos: " + t[0] + " m cada uno" : "Gana el " + EQUIPOS[t[0] > t[1] ? 0 : 1].e + " " + EQUIPOS[t[0] > t[1] ? 0 : 1].n + ": " + Math.max(...t) + " m contra " + Math.min(...t) + " m"}</p>`;
        })()
      : ""
  }
`;
  const mandos = `${rxBar()}
  <button class="big sumb" id="sumb">${ic("foto")}Resumen para el grupo</button>
  ${canEdit() ? `<button class="pri big" id="again">Otra carrera</button>` : `<p class="note center">${E.sala.tv ? esc(pname(vipId())) + " puede" : "El anfitrión puede"} empezar otra carrera.</p>`}
`;
  const rechazadas = `${
    rejected.length
      ? `<details class="panel rej" ${esMovil() ? "open" : ""}><summary>Respuestas tuyas que el juego no aceptó (${rejected.length})</summary><p class="note">${E.isHost ? "Si alguna era correcta, pulsa «Válida»: desde ahora el juego la aceptará en tus salas (60 m)." : "Si alguna era correcta, cópialas y pásaselas al anfitrión: él puede darlas por válidas."}</p><ul>${rejected
          .map((r, i) => ({ r, i }))
          .slice(-40)
          .reverse()
          .map(
            ({ r, i }) =>
              `<li><b>${esc(r.a)}</b> <small>${esc(r.q)}</small>${E.isHost && LISTAS[r.q] ? ` <button class="link okb" data-okr="${i}">Válida</button>` : ""}</li>`,
          )
          .join(
            "",
          )}</ul><div class="row"><button id="cprej">Copiar todas</button><button id="clrej" class="link">Vaciar</button></div></details>`
      : ""
  }`;
  return `<section class="over">${titulo}${
    esMovil()
      ? pestanas("fin", [
          ["Podio", podio],
          ["Premios", vistaPremios()],
          ["No aceptadas", rechazadas],
        ]) + mandos
      : podio + vistaPremios() + mandos + rechazadas
  }</section>`;
}
