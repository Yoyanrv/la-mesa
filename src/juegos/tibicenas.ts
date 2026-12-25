import type { Ajustes, Id, Mapa, Mensaje, PrivadoTibicenas, RolNoche, Tibicenas } from "../tipos";
import { E, now } from "../estado";
import { emitState } from "../red/conexion";
import { abandona } from "../reglas/romeria";
import { alAzar, shuffle } from "../util";
import { MOTORES, base, reloj, sinReloj } from "./base";

/* Tibicenas: de noche los perros demonio se llevan a alguien; de día el pueblo decide a quién echa */
const J = () => E.sala.jg as Tibicenas;
const secreto = {
  roles: {} as Mapa<RolNoche>,
  /* a quién ha tocado cada uno esta noche */
  elige: {} as Mapa<Id | "">,
  vistos: {} as Mapa<[Id, boolean][]>,
  ultima: "" as Id | "",
  votos: {} as Mapa<Id | "">,
};
export const cuantosTibicenas = (n: number) => (n >= 10 ? 3 : n >= 7 ? 2 : 1);
export function papelesNoche(n: number, s: Pick<Ajustes, "tcab">): RolNoche[] {
  const L: RolNoche[] = Array(cuantosTibicenas(n)).fill("tibicena");
  L.push("zahori", "santiguadora");
  if (s.tcab === "si") L.push("cabrero");
  while (L.length < n) L.push("vecino");
  return L;
}
const manada = () => J().vivos.filter((id) => secreto.roles[id] === "tibicena");
/* la primera noche solo se reconocen, si se ha elegido así */
export const nocheTranquila = (j: Tibicenas) => j.n === 1 && E.sala.set.tcal === "si";

function anochece() {
  Object.assign(J(), { f: "noche", n: J().n + 1, ult: undefined, votos: undefined, listos: [] });
  secreto.elige = {};
  reloj(45);
}
function nocheHecha() {
  if (!J().vivos.every((id) => id in secreto.elige)) return false;
  if (nocheTranquila(J())) return true;
  // los tibicenas tienen que ponerse de acuerdo; quien no elige no estorba
  return (
    new Set(
      manada()
        .map((id) => secreto.elige[id])
        .filter(Boolean),
    ).size <= 1
  );
}
function amanece() {
  const n: Mapa<number> = {};
  if (!nocheTranquila(J()))
    manada().forEach((id) => {
      const v = secreto.elige[id];
      if (v) n[v] = (n[v] || 0) + 1;
    });
  const max = Math.max(0, ...Object.values(n)),
    top = Object.keys(n).filter((k) => n[k] === max),
    presa = top.length ? alAzar(top) : null,
    cura = J().vivos.find((id) => secreto.roles[id] === "santiguadora"),
    salva = cura ? secreto.elige[cura] || "" : "";
  secreto.ultima = salva;
  J().f = "amanecer";
  J().ult = { id: null, como: "noche" };
  if (presa && presa !== salva) seVa(presa, "noche");
  ensena(8500);
}
function seVa(id: Id, como: Tibicenas["ult"]["como"]) {
  const j = J();
  j.vivos = j.vivos.filter((x) => x !== id);
  j.ult = { id, como };
  j.fuera.push({ id, n: j.n, como, rol: E.sala.set.tver === "si" ? secreto.roles[id] : null });
}
/* deja un resultado en pantalla y sigue solo */
function ensena(ms: number) {
  sinReloj();
  J().nx = now() + ms;
}
function acaba(): boolean {
  const j = J(),
    malos = manada().length;
  if (malos && malos * 2 < j.vivos.length) return false;
  Object.assign(j, { f: "fin", gana: malos ? "tibicenas" : "pueblo", todos: { ...secreto.roles } });
  sinReloj();
  return true;
}
function aDia() {
  Object.assign(J(), { f: "dia", listos: [] });
  reloj(180);
}
function aVotar() {
  Object.assign(J(), { f: "voto", listos: [] });
  secreto.votos = {};
  reloj(60);
}
/* tras una salida: si era el Cabrero, se lleva a alguien por delante antes de seguir */
function trasSalida() {
  const j = J(),
    u = j.ult;
  if (u?.id && u.como !== "cabrero" && secreto.roles[u.id] === "cabrero" && !gananYa()) {
    Object.assign(j, { f: "cabrero", vuelve: u.como === "noche" ? "dia" : "noche" });
    reloj(40);
    return;
  }
  if (acaba()) return;
  const v = u?.como === "cabrero" ? j.vuelve : u?.como === "voto" ? "noche" : "dia";
  if (v === "dia") aDia();
  else anochece();
}
const gananYa = () => !manada().length;
function cuenta() {
  const n: Mapa<number> = {};
  Object.values(secreto.votos).forEach((v) => (n[v] = (n[v] || 0) + 1));
  const max = Math.max(0, ...Object.values(n)),
    top = Object.keys(n).filter((k) => n[k] === max);
  J().votos = { ...secreto.votos };
  J().f = "recuento";
  J().ult = { id: null, como: "voto" };
  // con empate, o si gana «a nadie», no se echa a nadie
  if (top.length === 1 && top[0]) seVa(top[0], "voto");
  ensena(8500);
}
function dispara(to: Id | null) {
  J().f = "disparo";
  if (to) seVa(to, "cabrero");
  else J().ult = { id: null, como: "cabrero" };
  ensena(6500);
}
function comprueba() {
  const j = J();
  if (j.f === "carta" && E.sala.ord.every((id) => j.listos.includes(id))) anochece();
  else if (j.f === "noche" && nocheHecha()) amanece();
  else if (j.f === "voto" && j.vivos.every((id) => id in secreto.votos)) cuenta();
}
function deNoche(id: Id, to: Id) {
  const j = J(),
    rol = secreto.roles[id];
  if (!j.vivos.includes(to)) return false;
  // nadie cambia lo elegido, menos los tibicenas, que se ven entre ellos y han de coincidir
  if (id in secreto.elige && rol !== "tibicena") return false;
  if (rol === "santiguadora" ? to === secreto.ultima : to === id) return false;
  if (rol === "tibicena" && secreto.roles[to] === "tibicena") return false;
  secreto.elige[id] = to;
  if (rol === "zahori") (secreto.vistos[id] ??= []).push([to, secreto.roles[to] === "tibicena"]);
  return true;
}

MOTORES.tibicenas = {
  empieza() {
    const L = papelesNoche(E.sala.ord.length, E.sala.set);
    shuffle(L).forEach((r, i) => (secreto.roles[E.sala.ord[i]] = r));
    E.sala.jg = { ...base("carta"), n: 0, papeles: L, vivos: E.sala.ord.slice(), fuera: [] } as Tibicenas;
  },
  olvida() {
    secreto.roles = {};
    secreto.elige = {};
    secreto.vistos = {};
    secreto.ultima = "";
    secreto.votos = {};
  },
  acabada: () => J().f === "fin",
  // de noche no se habla, y quien ya está fuera lo sabe todo
  mudo: (id) => J().f === "noche" || (J().f !== "fin" && J().fuera.some((x) => x.id === id)),
  act(id: Id, d: Mensaje) {
    const j = J();
    if (d.a === "visto" && j.f === "carta" && !j.listos.includes(id)) j.listos.push(id);
    else if (d.a === "noche" && j.f === "noche" && j.vivos.includes(id)) {
      if (!deNoche(id, d.to)) return;
    } else if (d.a === "voto" && j.f === "voto" && j.vivos.includes(id) && !(id in secreto.votos)) {
      if (d.to === id || (d.to && !j.vivos.includes(d.to))) return;
      secreto.votos[id] = d.to || "";
      j.listos.push(id);
    } else if (d.a === "lleva" && j.f === "cabrero" && id === j.ult.id) {
      if (d.to && !j.vivos.includes(d.to)) return;
      dispara(d.to || null);
    } else return;
    comprueba();
    emitState();
  },
  vence() {
    const f = J().f;
    if (f === "noche") amanece();
    else if (f === "dia") aVotar();
    else if (f === "voto") cuenta();
    else if (f === "cabrero") dispara(null);
    else if (f === "amanecer" || f === "recuento" || f === "disparo") trasSalida();
  },
  sigue() {
    if (J().f === "dia") aVotar();
  },
  pendientes() {
    const j = J();
    if (j.f === "carta") return E.sala.ord.filter((id) => !j.listos.includes(id));
    if (j.f === "voto") return j.vivos.filter((id) => !j.listos.includes(id));
    if (j.f === "cabrero") return [j.ult.id];
    // de noche no se dice a quién se espera: daría pistas
    if (j.f === "noche") return j.vivos.filter((id) => E.sala.pl[id].off && !(id in secreto.elige));
    return [];
  },
  sinEllos(fuera) {
    const f = J().f;
    if (f === "cabrero") return dispara(null);
    fuera.forEach((id) => {
      if (f === "noche") secreto.elige[id] = "";
      else J().listos.push(id);
      if (f === "voto") secreto.votos[id] = "";
    });
    comprueba();
  },
  privado(id): PrivadoTibicenas | null {
    const rol = secreto.roles[id],
      j = J();
    if (!rol) return null;
    const vivo = j.vivos.includes(id),
      lobo = rol === "tibicena" && vivo;
    return {
      rol,
      manada:
        rol === "tibicena"
          ? Object.keys(secreto.roles).filter((x) => x !== id && secreto.roles[x] === rol)
          : [],
      vistos: secreto.vistos[id] || [],
      ultima: rol === "santiguadora" ? secreto.ultima : "",
      elige: secreto.elige[id] ?? null,
      ellos:
        lobo && !nocheTranquila(j)
          ? Object.fromEntries(manada().map((x) => [x, secreto.elige[x] || ""]))
          : {},
      voto: secreto.votos[id] ?? null,
      // quien ya no juega lo ve todo, para que la partida le siga interesando
      todos: vivo ? null : { ...secreto.roles },
    };
  },
  recupera(rec) {
    const j = J(),
      quedan = j.papeles.slice();
    for (const [id, x] of rec) {
      const p = x as PrivadoTibicenas | null,
        i = quedan.indexOf(p?.rol);
      if (i < 0) continue;
      secreto.roles[id] = quedan.splice(i, 1)[0];
      if (p.rol === "zahori" && Array.isArray(p.vistos))
        secreto.vistos[id] = p.vistos
          .filter((v) => Array.isArray(v) && E.sala.pl[v[0]])
          .map((v) => [v[0], !!v[1]]);
      if (p.rol === "santiguadora" && E.sala.pl[p.ultima]) secreto.ultima = p.ultima;
    }
    j.fuera.forEach((f) => {
      const i = quedan.indexOf(f.rol);
      if (!secreto.roles[f.id] && i >= 0) secreto.roles[f.id] = quedan.splice(i, 1)[0];
    });
    const faltan = E.sala.ord.filter((id) => !secreto.roles[id]);
    if (faltan.length && new Set(quedan).size > 1)
      return abandona("Se ha ido demasiada gente a la vez y no se puede saber quién era quién.");
    faltan.forEach((id, i) => (secreto.roles[id] = quedan[i]));
    if (j.f === "noche") reloj(45);
    else if (j.f === "voto") aVotar();
    else if (j.f === "dia") reloj(180);
    else if (j.f === "cabrero") reloj(40);
    else if (j.f !== "carta") ensena(5000);
  },
};
