import type { Asiento, Id, Juego, Jugador, Mapa, Sala } from "../tipos";
import { BANK, CATEGORIAS } from "../datos/banco";
import { COLORES, TI } from "../dibujos/guaguas";
import { ls, shuffle } from "../util";
import { E, alive, anfi, aspectos, cleanSk, salidos } from "../estado";
import { startQ } from "./carrera";
import { startPQ } from "./papa";
import { startCR } from "./contrarreloj";
import { empiezaRomeria } from "./romeria";
import { MOTORES, empiezaJuego } from "../juegos/base";
import { fichaDe } from "../coleccion";

/* anfitrión */
export function lobbyState(prev?: Sala): Sala {
  return {
    juego: prev?.juego || fichaDe(ls.get<Juego>("mesa.juego", "guaguas")).id,
    tv: !!prev?.tv,
    extra: {},
    now: 0,
    host: E.myPeer,
    ph: "lobby",
    mode: prev?.mode || "carrera",
    set: {
      time: 20,
      mot: 2,
      ron: 3,
      fuse: 15,
      exm: 500,
      max: 10,
      maxm: 3,
      tcr: 25,
      dup: "rep",
      sor: "si",
      wiki: "si",
      quien: "no",
      eq: "no",
      rnieto: "si",
      rcunado: "no",
      rdespi: "no",
      jt: "normal",
      iv: 2,
      imp: "1",
      ipista: "parecida",
      rn: 7,
      tcal: "si",
      tver: "si",
      tnum: 0,
      tzah: "si",
      tsan: "si",
      tcab: "si",
      tyer: "no",
      tgua: "no",
      tcom: "no",
      smeta: 10,
      smapa: "auto",
      ruta: ls.get("tunte.ruta", "tunte"),
      cats: CATEGORIAS.slice(),
      ...prev?.set,
    },
    pl: {},
    ord: [] as Id[],
  };
}
export const EQUIPOS = [
  { n: "Norte", e: TI[0], c: "#2fa56a" },
  { n: "Sur", e: TI[1], c: "#f08a24" },
];
export const equipoDe: Mapa<number> = {};
export const teamsOn = () => E.sala?.juego === "guaguas" && E.sala.set.eq === "si";
/* en los juegos de mesa caben siempre 10; en las guaguas lo decide un ajuste */
export const sitios = () =>
  E.sala.juego === "guaguas" ? E.sala.set.max || 10 : fichaDe(E.sala.juego).max || 10;
export function teamSums() {
  const t = [0, 0];
  E.sala.ord.forEach((id) => {
    const p = E.sala.pl[id];
    if (p && p.tm != null) t[p.tm] += p.tot || 0;
  });
  return t;
}
export function syncLobby() {
  // quien ha salido un momento conserva el sitio, y nadie cambia de orden
  const esta = (k: Id) => k !== E.myPeer && E.names[k] && (E.conns.has(k) || salidos.has(k)),
    L = [
      ...(E.sala.tv ? [] : [E.myPeer]),
      ...new Set([...E.sala.ord, ...E.conns.keys(), ...salidos.keys()].filter(esta)),
    ].slice(0, sitios());
  E.sala.pl = {};
  E.sala.ord = L;
  const usedC = new Set();
  L.forEach((id) => {
    const k = aspectos[id] || (aspectos[id] = cleanSk({ c: 0 }));
    if (usedC.has(k.c)) {
      const f = COLORES.findIndex((_, i) => !usedC.has(i));
      if (f >= 0) aspectos[id] = { ...k, c: f };
    }
    usedC.add(aspectos[id].c);
  });
  L.forEach((id, i) => {
    if (equipoDe[id] == null) {
      const c = [0, 0];
      L.forEach((o) => {
        if (equipoDe[o] != null) c[equipoDe[o]]++;
      });
      equipoDe[id] = c[0] <= c[1] ? 0 : 1;
    }
    const asiento: Asiento = {
      n: E.names[id] || "Jugador",
      c: i,
      sk: aspectos[id] || { c: i, a: "" },
      tm: equipoDe[id],
      off: id !== E.myPeer && !E.conns.has(id),
    };
    E.sala.pl[id] = asiento as Jugador;
  });
}
export function pool() {
  const own = anfi.custom
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 200);
  return [...new Set(own.concat(...E.sala.set.cats.map((k) => BANK[k])))];
}
export function launch() {
  // quien lleva más de un minuto fuera se queda sin jugar esta
  salidos.forEach((t, id) => Date.now() - t > 60_000 && salidos.delete(id));
  syncLobby();
  E.sala.aviso = "";
  if (E.sala.ord.length < fichaDe(E.sala.juego).min) return;
  if (E.sala.juego === "romeria") return empiezaRomeria();
  if (MOTORES[E.sala.juego]) return empiezaJuego();
  E.sala.qn = 0;
  const s = E.sala.set;
  E.sala.ord.forEach((id) =>
    Object.assign(E.sala.pl[id], {
      cn: 0,
      m: E.sala.mode === "crono" ? 1 : s.mot,
      out: false,
      qs: 0,
      tot: 0,
      carga: 0,
      place: 0,
      st: { l: 0, a: 0, n: 0, b: 0, r: 0, sg: 0, x: 0, best: null },
    }),
  );
  anfi.qs = shuffle(pool());
  anfi.qi = 0;
  E.sala.win = null;
  if (E.sala.mode === "carrera") startQ();
  else if (E.sala.mode === "crono") startCR();
  else startPQ(E.sala.ord[0]);
}
export function nextQ() {
  if (anfi.qi >= anfi.qs.length) {
    anfi.qs = shuffle(pool());
    anfi.qi = 0;
  }
  return anfi.qs[anfi.qi++];
}
export const maxRuedas = () => Math.max(E.sala.set.maxm || 3, E.sala.set.mot || 2);
export function stat(id: string, a: string, t: number, pts: number) {
  const st = E.sala.pl[id]?.st;
  if (!st) return;
  if (!a) {
    st.b++;
    return;
  }
  st.n++;
  if (t === 5) st.l++;
  if (t === 1) st.a++;
  if (!st.best || pts > st.best[1] || (pts === st.best[1] && t > st.best[2]))
    st.best = [a, pts, t || 0, E.sala.qt];
}
export function eliminate(id: string) {
  const p = E.sala.pl[id];
  p.out = true;
  p.place = alive().length + 1;
}
export function checkOver() {
  const a = alive();
  if (a.length <= 1) {
    E.sala.win = a[0] || null;
    if (a[0]) E.sala.pl[a[0]].place = 1;
    return true;
  }
  return false;
}
