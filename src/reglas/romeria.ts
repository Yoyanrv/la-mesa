import type { Ajustes, Id, Mapa, Mensaje, PrivadoRomeria, Rol, Romeria, Visto } from "../tipos";
import { E, now, pname } from "../estado";
import { emitState } from "../red/conexion";
import { shuffle } from "../util";
import { lobbyState, syncLobby } from "./partida";

/* La Romería: el pueblo prepara la fiesta en cinco encargos y los liantes, escondidos, quieren aguarla */
export const MINIMO = 5;
export const ENCARGOS = [
  "Adornar la carreta",
  "Traer la leña",
  "Hacer el mojo",
  "Afinar los timples",
  "Subir a Tunte",
];
/* cuánta gente va a cada encargo y cuántos liantes hay, según los que juegan */
export const GENTE: Record<number, number[]> = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};
export const CUANTOS_LIANTES: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export const RECHAZOS = 5;

export const esLiante = (r: Rol) =>
  r === "chivato" || r === "suegra" || r === "cunado" || r === "despistado" || r === "liante";

type AjustesRoles = Pick<Ajustes, "rnieto" | "rcunado" | "rdespi">;
/* los papeles que entran en una partida; si no caben todos los liantes especiales, se quedan los primeros */
export function reparto(n: number, s: AjustesRoles): Rol[] {
  const malos: Rol[] = ["chivato"],
    buenos: Rol[] = ["abuela"],
    M = CUANTOS_LIANTES[n];
  if (s.rnieto === "si") malos.push("suegra");
  if (s.rcunado === "si") malos.push("cunado");
  if (s.rdespi === "si") malos.push("despistado");
  malos.splice(M);
  while (malos.length < M) malos.push("liante");
  // sin la Suegra, el Nieto sabría seguro quién es la Abuela
  if (malos.includes("suegra")) buenos.push("nieto");
  while (buenos.length < n - M) buenos.push("vecino");
  return [...buenos, ...malos];
}

/* Lo que solo sabe quien lleva la sala. No está en E.sala ni en los datos de relevo: nunca se envía entero */
const secreto = {
  roles: {} as Mapa<Rol>,
  votos: {} as Mapa<boolean>,
  cartas: {} as Mapa<boolean>,
};
export function olvidaSecretos() {
  secreto.roles = {};
  secreto.votos = {};
  secreto.cartas = {};
}

/* a quién reconoce cada papel */
export function loQueVe(id: Id, roles: Mapa<Rol>): Visto[] {
  const mio = roles[id],
    otros = Object.keys(roles).filter((x) => x !== id);
  if (mio === "abuela")
    return otros
      .filter((x) => esLiante(roles[x]) && roles[x] !== "cunado")
      .map((x) => ({ id: x, c: "liante" }));
  if (mio === "nieto")
    return otros
      .filter((x) => roles[x] === "abuela" || roles[x] === "suegra")
      .map((x) => ({ id: x, c: "abuela?" }));
  if (esLiante(mio) && mio !== "despistado")
    return otros
      .filter((x) => esLiante(roles[x]) && roles[x] !== "despistado")
      .map((x) => ({ id: x, c: "liante" }));
  return [];
}
/* lo único que recibe cada móvil además de lo que ven todos */
export function privadoDe(id: Id): PrivadoRomeria | null {
  const rol = E.sala?.rm && secreto.roles[id];
  if (!rol) return null;
  return {
    rol,
    ve: loQueVe(id, secreto.roles),
    voto: secreto.votos[id] ?? null,
    carta: secreto.cartas[id] ?? null,
  };
}

export function empiezaRomeria(papeles?: Rol[]) {
  const ord = E.sala.ord,
    n = ord.length;
  if (n < MINIMO) return;
  olvidaSecretos();
  const roles = reparto(n, E.sala.set);
  (papeles || shuffle(roles)).forEach((r, i) => (secreto.roles[ord[i]] = r));
  E.sala.ph = "rm";
  E.sala.rm = {
    f: "rol",
    n: 0,
    gente: GENTE[n],
    doble: n >= 7,
    lider: ord[(Math.random() * n) | 0],
    eq: [],
    rech: 0,
    hist: [],
    res: [],
    listos: [],
    roles,
    nx: 0,
  };
  E.sala.charla = [];
  emitState();
}
const siguiente = (id: Id) => {
  const o = E.sala.ord;
  return o[(o.indexOf(id) + 1) % o.length];
};
function aProponer() {
  const m = E.sala.rm;
  m.f = "prop";
  m.eq = [];
  m.listos = [];
  secreto.votos = {};
  secreto.cartas = {};
}
function acaba(gana: "pueblo" | "liantes", motivo: Romeria["fin"]["motivo"], dedo: Id | null = null) {
  const m = E.sala.rm;
  m.f = "fin";
  m.fin = { gana, motivo, dedo, roles: { ...secreto.roles } };
}
function cuentaVotos() {
  const m = E.sala.rm,
    si = E.sala.ord.filter((id) => secreto.votos[id]),
    ok = si.length * 2 > E.sala.ord.length;
  m.hist.push({ n: m.n, lider: m.lider, eq: m.eq.slice(), si, ok, fallos: null });
  if (!ok) m.rech++;
  m.f = "recuento";
  m.nx = now() + 7000;
}
function abreSaca() {
  const m = E.sala.rm,
    fallos = m.eq.filter((id) => secreto.cartas[id] === false).length,
    ok = fallos < (m.doble && m.n === 3 ? 2 : 1);
  m.res.push({ ok, fallos });
  m.hist[m.hist.length - 1].fallos = fallos;
  m.f = "saca";
  m.nx = now() + 7500;
}
/* lo que avanza solo, tras enseñar un resultado */
export function relojRomeria(t: number) {
  const m = E.sala?.rm;
  if (!m) return;
  if (m.f === "recu") {
    if (t > m.nx) abandona("No se ha podido recuperar la partida al irse quien llevaba la sala.");
    return;
  }
  if ((m.f !== "recuento" && m.f !== "saca") || t < m.nx) return;
  if (m.f === "recuento") {
    if (m.hist[m.hist.length - 1].ok) {
      m.f = "encargo";
      m.listos = [];
      m.rech = 0;
    } else if (m.rech >= RECHAZOS) acaba("liantes", "rechazos");
    else {
      m.lider = siguiente(m.lider);
      aProponer();
    }
  } else {
    const bien = m.res.filter((r) => r.ok).length;
    if (m.res.length - bien >= 3) acaba("liantes", "encargos");
    else if (bien >= 3) {
      m.f = "caza";
      m.liantes = E.sala.ord.filter((id) => esLiante(secreto.roles[id]));
      m.cazador = m.liantes.find((id) => secreto.roles[id] === "chivato");
    } else {
      m.n++;
      m.lider = siguiente(m.lider);
      aProponer();
    }
  }
  emitState();
}
/* si ya han hecho lo suyo todos los que hacían falta, se pasa a lo siguiente */
function avanza() {
  const m = E.sala.rm,
    todos = (ids: Id[]) => ids.every((id) => m.listos.includes(id));
  if (m.f === "rol" && todos(E.sala.ord)) aProponer();
  else if (m.f === "voto" && todos(E.sala.ord)) cuentaVotos();
  else if (m.f === "encargo" && todos(m.eq)) abreSaca();
  emitState();
}
/* mensajes de los jugadores: devuelve true si era de este juego */
export function romAct(id: Id, d: Mensaje): boolean {
  const m = E.sala?.rm;
  if (!m || E.sala.ph !== "rm" || !E.sala.pl[id]) return false;
  if (d.t === "ch") {
    const v = String(d.v || "")
      .trim()
      .slice(0, 160);
    if (!v) return true;
    E.sala.charla = [...(E.sala.charla || []), [id, v] as [Id, string]].slice(-40);
    emitState();
    return true;
  }
  const listo = () => {
    m.listos.push(id);
    avanza();
  };
  switch (d.t) {
    case "rl":
      if (m.f === "rol" && !m.listos.includes(id)) listo();
      return true;
    case "req": {
      if (m.f !== "prop" || id !== m.lider || !E.sala.ord.includes(d.to)) return true;
      const i = m.eq.indexOf(d.to);
      if (i >= 0) m.eq.splice(i, 1);
      else if (m.eq.length < m.gente[m.n]) m.eq.push(d.to);
      emitState();
      return true;
    }
    case "rpr":
      if (m.f !== "prop" || id !== m.lider || m.eq.length !== m.gente[m.n]) return true;
      m.f = "voto";
      m.listos = [];
      emitState();
      return true;
    case "rvo":
      if (m.f !== "voto" || m.listos.includes(id)) return true;
      secreto.votos[id] = d.v === "si";
      listo();
      return true;
    case "rca":
      if (m.f !== "encargo" || !m.eq.includes(id) || m.listos.includes(id)) return true;
      // el pueblo no puede sabotear, aunque su móvil diga lo contrario
      secreto.cartas[id] = d.v !== "mal" || !esLiante(secreto.roles[id]);
      listo();
      return true;
    case "rse":
      if (m.f !== "caza" || id !== m.cazador || !E.sala.ord.includes(d.to) || m.liantes.includes(d.to))
        return true;
      if (secreto.roles[d.to] === "abuela") acaba("liantes", "abuela", d.to);
      else acaba("pueblo", "encargos", d.to);
      emitState();
      return true;
  }
  return false;
}

/* ---- gente que se va ---- */
/* a quién se espera ahora mismo */
export function pendientes(): Id[] {
  const m = E.sala?.rm;
  if (!m) return [];
  if (m.f === "rol" || m.f === "voto") return E.sala.ord.filter((id) => !m.listos.includes(id));
  if (m.f === "encargo") return m.eq.filter((id) => !m.listos.includes(id));
  if (m.f === "prop") return [m.lider];
  if (m.f === "caza") return [m.cazador];
  return [];
}
export const ausentes = () => pendientes().filter((id) => E.sala.pl[id]?.off);
/* quien lleva la sala decide no esperar más: votan que sí, cumplen y pierden su turno */
export function sigueSinAusentes() {
  const m = E.sala.rm,
    fuera = ausentes();
  if (!fuera.length) return;
  if (m.f === "prop") {
    m.lider = siguiente(m.lider);
    while (E.sala.pl[m.lider].off && m.lider !== fuera[0]) m.lider = siguiente(m.lider);
    m.eq = [];
    emitState();
    return;
  }
  if (m.f === "caza") {
    const otro = m.liantes.find((id) => !E.sala.pl[id].off);
    if (otro) m.cazador = otro;
    else acaba("pueblo", "encargos");
    emitState();
    return;
  }
  fuera.forEach((id) => {
    if (m.f === "voto") secreto.votos[id] = true;
    if (m.f === "encargo") secreto.cartas[id] = true;
    m.listos.push(id);
  });
  avanza();
}
export function abandona(aviso = "") {
  E.sala = lobbyState(E.sala);
  E.sala.aviso = aviso;
  olvidaSecretos();
  syncLobby();
  emitState();
}

/* ---- relevo ----
   Quien coge la sala solo conoce su propio papel. Cada móvil le dice el suyo al volver a conectar
   y, como los papeles de la partida son públicos, el que falta (el de quien se fue) sale por descarte. */
export function empiezaRecuperacion(mio: Rol | undefined) {
  const m = E.sala.rm;
  olvidaSecretos();
  if (m.f === "fin") return;
  if (m.f !== "recu") m.antes = m.f;
  m.f = "recu";
  m.nx = now() + 40000;
  if (mio) apuntaRol(E.myPeer, mio);
}
export function apuntaRol(id: Id, rol: unknown) {
  const m = E.sala?.rm;
  if (!m || m.f !== "recu" || !E.sala.ord.includes(id) || secreto.roles[id]) return;
  const quedan = m.roles.slice();
  Object.values(secreto.roles).forEach((r) => quedan.splice(quedan.indexOf(r), 1));
  const i = quedan.indexOf(rol as Rol);
  // un papel que no existe o que ya tiene otro: alguien miente y la partida no vale
  if (i < 0) return abandona("Los papeles no cuadran: hay que empezar otra partida.");
  secreto.roles[id] = quedan[i];
  quedan.splice(i, 1);
  const faltan = E.sala.ord.filter((x) => !secreto.roles[x]);
  if (!faltan.length || new Set(quedan).size === 1) {
    faltan.forEach((x, k) => (secreto.roles[x] = quedan[k]));
    m.f = m.antes;
    m.antes = undefined;
    if (m.f === "voto" || m.f === "encargo") m.listos = [];
    if (m.f === "recuento" || m.f === "saca") m.nx = now() + 4000;
  }
}
export const nombres = (ids: Id[]) => {
  const n = ids.map((id) => (id === E.myPeer ? "tú" : pname(id)));
  return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " y " + n[n.length - 1];
};
