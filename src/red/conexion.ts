import { azar } from "../util";
import type { Conexion, Id, Mensaje, MensajeAnfitrion } from "../tipos";
import { Peer } from "peerjs";
import { E, OPTS, PID, anfi, aspectos, cleanSk, now, salidos } from "../estado";
import { SS, apuntaSala, asientoEn, esSuyo, estabaEn, miLlave } from "./asiento";
import { abrePuente, llamaPuente } from "./puente";
import { equipoDe, lobbyState, syncLobby } from "../reglas/partida";
import { applyExtra, aprendidas, keepExtra } from "../respuestas/listas";
import { apuntaRol, empiezaRecuperacion, olvidaSecretos, privadoDe } from "../reglas/romeria";
import { empiezaRelevo, motor } from "../juegos/base";
import { recuerdo } from "../vistas/mesa";
import { hostAct } from "../reglas/anfitrion";
import { showRx } from "../vistas/reacciones";
import { render } from "../vistas/dibujar";
import { recibeTecleo } from "../vistas/papa";

/* Cómo se conecta la gente.
   Cada sala tiene un código, y en el servidor de PeerJS solo una página puede tenerlo: quien la lleva.
   Los demás la buscan por dos caminos a la vez, el directo (WebRTC) y el puente, y se quedan con el primero
   que funcione. Si alguien sale de la página, su sitio se guarda y al volver se conecta solo. */
export const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ";
/* cuánto se guarda el sitio de quien ha salido de la sala de espera */
const GUARDA = 180_000;
/* cuándo ha dado señales cada uno por última vez */
const visto = new Map<Id, number>();
/* para dejar de buscar, y para dejar de escuchar en el puente */
let deja = () => {};
let cierraPuente = () => {};
let porPuente = false;

function suelta(peer: Peer, conns: Conexion[]) {
  conns.forEach((c) => {
    try {
      c.close();
    } catch {}
  });
  try {
    peer?.destroy();
  } catch {}
}
export function cleanup(espera = 0) {
  deja();
  cierraPuente();
  deja = cierraPuente = () => {};
  visto.clear();
  salidos.clear();
  olvidaSecretos();
  E.priv = null;
  E.privJ = null;
  pendQ = [];
  E.hostOff = 0;
  E.lastH = null;
  if (E.mig) clearTimeout(E.mig.tm);
  E.mig = null;
  for (const k in aspectos) delete aspectos[k];
  const p = E.peer,
    L = [...E.conns.values(), ...(E.conn ? [E.conn] : [])];
  // si se acaba de decir adiós, hay que dejar que salga
  if (espera) setTimeout(() => suelta(p, L), espera);
  else suelta(p, L);
  E.peer = null;
  E.conn = null;
  E.conns = new Map();
  E.names = {};
  E.sala = null;
  E.R = null;
  E.isHost = false;
  E.hostGone = false;
  E.otraPestana = false;
  E.busca = "";
}

/* ---- quien lleva la sala ---- */
/* si se pierde el servidor de encuentro, se vuelve a él sin tocar la partida */
function mantiene(p: Peer) {
  p.on("disconnected", () => {
    setTimeout(() => {
      if (E.peer !== p || p.destroyed || !p.disconnected) return;
      try {
        p.reconnect();
      } catch {}
    }, 400);
  });
}
function escucha(p: Peer) {
  p.on("connection", recibe);
  mantiene(p);
  cierraPuente();
  cierraPuente = abrePuente(PID(E.codigo), recibe);
}
export function create(tries = 0, tv = false) {
  cleanup();
  let c = "";
  for (let i = 0; i < 4; i++) c += CH[azar(CH.length)];
  E.view = "joining";
  render();
  const p = new Peer(PID(c), OPTS);
  E.peer = p;
  // «open» vuelve a saltar en cada reconexión: la sala se crea solo la primera vez
  p.once("open", () => {
    if (E.peer !== p) return;
    const id = asientoEn(c);
    E.myPeer = id;
    E.codigo = c;
    E.isHost = true;
    E.R = true;
    E.names[id] = E.miNombre;
    aspectos[id] = cleanSk(E.mySkin);
    setHash(c);
    if (!tv) recuerda();
    E.sala = lobbyState();
    E.sala.tv = tv;
    E.view = "room";
    escucha(p);
    syncLobby();
    emitState();
  });
  p.on("error", (e) => {
    if (E.peer !== p) return;
    if (E.isHost) {
      if (e.type === "unavailable-id") cede();
      return;
    }
    if (e.type === "unavailable-id" && tries < 5) return create(tries + 1, tv);
    cleanup();
    E.joinErr = "No se pudo crear la sala (" + e.type + ").";
    E.view = "home";
    render();
  });
}
/* alguien llama: hasta que no enseña su clave no se sabe quién es */
function recibe(cn: Conexion) {
  let id: Id = "",
    fila = Promise.resolve();
  const entra = async (d: Mensaje & { n?: string }) => {
    const ll = String(d.ll || "").slice(0, 40),
      yo = String(d.yo || "");
    if (yo === E.myPeer || !(await esSuyo(yo, ll, E.codigo)) || !E.isHost || !E.sala) return cn.close();
    const antes = E.conns.get(yo);
    id = yo;
    E.names[id] = String(d.n || "Jugador").slice(0, 16);
    aspectos[id] = cleanSk(d.sk);
    E.conns.set(id, cn);
    salidos.delete(id);
    visto.set(id, Date.now());
    if (antes && antes !== cn) {
      envia(antes, { t: "otra" });
      setTimeout(() => antes.close(), 400);
    }
    if (E.sala.ph === "lobby") syncLobby();
    else if (E.sala.pl[id]) E.sala.pl[id].off = false;
    apuntaRol(id, d.rol);
    emitState();
  };
  cn.on("data", (dato) => {
    const d = dato as Mensaje & { n?: string };
    if (!d || typeof d !== "object") return;
    fila = fila
      .then(() => {
        if (d.t === "hello") return entra(d);
        if (!id || E.conns.get(id) !== cn) return;
        visto.set(id, Date.now());
        if (d.t === "adios") seVa(id, cn, true);
        else if (d.t === "eco") envia(cn, { t: "eco" });
        else if (d.t !== "hb") hostAct(id, d);
      })
      .catch((e) => console.error(e));
  });
  cn.on("close", () => id && seVa(id, cn, false));
  cn.on("error", () => {});
}
const envia = (c: Conexion, m: unknown) => {
  try {
    if (c?.open) c.send(m);
  } catch {}
};
function olvida(id: Id) {
  salidos.delete(id);
  delete E.names[id];
}
function seVa(id: Id, cn: Conexion, adrede: boolean) {
  if (E.conns.get(id) !== cn || !E.sala) return;
  E.conns.delete(id);
  if (adrede && E.sala.ph === "lobby") olvida(id);
  else salidos.set(id, Date.now());
  if (E.sala.ph === "lobby") syncLobby();
  else if (E.sala.pl[id]) E.sala.pl[id].off = true;
  emitState();
}
/* cada dos segundos: quién sigue ahí */
function repasa() {
  const t = Date.now();
  E.conns.forEach((c, id) => {
    envia(c, { t: "hb" });
    // un móvil dormido no se despide: deja de dar señales
    if (t - (visto.get(id) || t) > 15000) {
      c.close();
      seVa(id, c, false);
    }
  });
  let cambia = false;
  salidos.forEach((desde, id) => {
    if (E.sala.ph === "lobby") {
      if (t - desde > GUARDA) {
        olvida(id);
        cambia = true;
      }
    } else if (E.sala.pl[id] && !E.sala.pl[id].off && t - desde > 20000) cambia = E.sala.pl[id].off = true;
  });
  if (!cambia) return;
  if (E.sala.ph === "lobby") syncLobby();
  emitState();
}
/* otro ha cogido la sala mientras esta página dormía: se sigue como uno más */
function cede() {
  const p = E.peer,
    L = [...E.conns.values()];
  cierraPuente();
  cierraPuente = () => {};
  E.isHost = false;
  E.peer = null;
  E.conns = new Map();
  E.offset = E.hostOff;
  E.hostOff = 0;
  salidos.clear();
  SS.set("mesa.lleva", null);
  suelta(p, L);
  startMig({ solo: true });
}

/* ---- quien quiere entrar ---- */
/* busca a quien lleva la sala por los dos caminos hasta dar con él */
function marca(c: string, abre: (cn: Conexion) => void, nadie: () => void = () => {}) {
  let vivo = true,
    p: Peer = null,
    cuelga = () => {};
  const T = new Set<Reloj>(),
    en = (ms: number, f: () => void) => {
      const t = setTimeout(() => {
        T.delete(t);
        if (vivo) f();
      }, ms);
      T.add(t);
    },
    para = () => {
      vivo = false;
      T.forEach(clearTimeout);
    };
  const gana = (cn: Conexion, puente: boolean) => {
    if (!vivo) return cn.close();
    para();
    porPuente = puente;
    if (puente) p?.destroy();
    else {
      cuelga();
      E.peer = p;
    }
    abre(cn);
  };
  const llama = (q: Peer) => {
    if (q !== p || q.destroyed || q.disconnected) return;
    const cn = q.connect(PID(c), { reliable: true });
    cn?.on("open", () => gana(cn, false));
    en(9000, () => {
      if (cn?.open || q !== p) return;
      cn?.close();
      llama(q);
    });
  };
  const directo = () => {
    const q = new Peer(OPTS);
    p = q;
    q.once("open", () => llama(q));
    q.on("error", (e) => {
      if (q !== p || !vivo) return;
      if (e.type === "peer-unavailable") {
        nadie();
        en(2500, () => llama(q));
      } else if (e.type !== "webrtc") {
        q.destroy();
        en(3000, directo);
      }
    });
    q.on("disconnected", () => {
      if (q !== p || !vivo) return;
      q.destroy();
      en(1500, directo);
    });
  };
  directo();
  // el puente entra en juego si el camino directo no ha abierto enseguida
  en(porPuente ? 0 : 2500, () => {
    cuelga = llamaPuente(PID(c), (cn) => cn.on("open", () => gana(cn, true)));
  });
  return () => {
    if (!vivo) return;
    para();
    cuelga();
    p?.destroy();
  };
}
const recuerda = () => {
  SS.set("tunte.room", E.codigo);
  apuntaSala(E.codigo);
};
export function join(c: string) {
  cleanup();
  E.view = "joining";
  E.codigo = c;
  E.myPeer = asientoEn(c);
  render();
  const cambia = (v: typeof E.busca) => {
    if (E.view !== "joining" || E.busca === v) return;
    E.busca = v;
    render();
  };
  const para = marca(c, conecta, () => cambia("nadie")),
    t1 = setTimeout(() => E.busca || cambia("lento"), 10000),
    t2 = setTimeout(() => {
      cleanup();
      E.joinErr = "La sala " + c + " no responde. Pide a quien la creó que abra la página.";
      E.view = "home";
      render();
    }, 300_000);
  deja = () => {
    para();
    clearTimeout(t1);
    clearTimeout(t2);
  };
}
/* ya hay conexión con quien lleva la sala */
function conecta(cn: Conexion) {
  let contado = false;
  deja();
  deja = () => {};
  E.conn = cn;
  E.R = true;
  E.hostGone = E.otraPestana = false;
  E.lastMsg = Date.now();
  envia(cn, {
    t: "hello",
    n: E.miNombre,
    sk: E.mySkin,
    yo: E.myPeer,
    ll: miLlave(),
    rol: E.priv?.rol,
  });
  setHash(E.codigo);
  recuerda();
  cn.on("data", (dato) => {
    const d = dato as MensajeAnfitrion;
    if (E.conn !== cn) return;
    E.lastMsg = Date.now();
    switch (d?.t) {
      case "eco":
        eco = true;
        return;
      case "rx":
        return showRx(+d.e, d.p);
      case "ty":
        return recibeTecleo(d);
      case "adios":
        // se ha ido a propósito: no hace falta esperarlo
        return startMig({ ya: true });
      case "otra":
        E.conn = null;
        E.R = false;
        E.hostGone = E.otraPestana = true;
        return render();
      case "st":
        if (d.s) llegaEstado(d);
    }
  });
  const llegaEstado = (d: MensajeAnfitrion) => {
    if (E.mig) {
      // hasta que no llega la partida no se da por vuelto
      clearTimeout(E.mig.tm);
      E.mig = null;
    }
    if (pendQ.length) setTimeout(flushQ, 300);
    E.sala = d.s;
    if (d.h) E.lastH = d.h;
    E.priv = d.pr || null;
    // mientras se recompone la partida se guarda lo último que se supo
    if (E.sala.jg?.f !== "recu") E.privJ = d.pj ?? null;
    applyExtra(E.sala.extra);
    keepExtra(E.sala.extra);
    E.offset = Date.now() - E.sala.now;
    E.hostGone = false;
    E.view = "room";
    // quien ha cogido la sala está recomponiendo la partida: se le cuenta lo que sabe este móvil
    if (E.sala.jg?.f === "recu" && !contado) {
      contado = true;
      cn.send({ t: "jg", a: "rec", d: recuerdo() });
    }
    render();
  };
  cn.on("close", () => {
    if (E.conn !== cn || E.isHost || !E.R) return;
    E.conn = null;
    const c = E.codigo;
    if (E.mig) {
      // no ha llegado a cuajar: se sigue buscando
      const { mig } = E;
      setTimeout(() => {
        if (E.mig === mig && !E.conn) deja = marca(c, conecta);
      }, 1000);
    } else if (E.sala && E.view === "room") startMig();
    else setTimeout(() => E.view === "joining" && !E.conn && E.codigo === c && join(c), 1500);
  });
  cn.on("error", () => {});
}

/* ---- cuando se corta ----
   Se busca a quien lleva la sala y, si no aparece, la coge el primero de la lista que siga ahí */
export function startMig({ ya = false, solo = false } = {}) {
  if (E.mig || E.isHost || !E.sala) return;
  const c = E.conn;
  E.conn = null;
  try {
    c?.close();
  } catch {}
  pendQ = sentLog
    .filter((x) => Date.now() - x[0] < 20000)
    .map((x) => x[1])
    .concat(pendQ);
  sentLog = [];
  const old = E.sala.host,
    cands = solo ? [] : E.sala.ord.filter((id) => id === E.myPeer || (id !== old && !E.sala.pl[id]?.off));
  E.mig = {
    t0: Date.now(),
    old,
    cands,
    me: cands.indexOf(E.myPeer),
    // el código solo se puede coger si quien llevaba la sala lo ha soltado, pero se le da un margen para volver
    next: Date.now() + (ya ? 0 : 6000) + Math.max(0, cands.indexOf(E.myPeer)) * (ya ? 3000 : 6000),
    tm: 0,
    ya,
  };
  E.mig.tm = setTimeout(migTry, 700);
  deja();
  deja = marca(E.codigo, conecta);
  render();
}
function migTry() {
  if (!E.mig || E.isHost) return;
  if (Date.now() - E.mig.t0 > 240_000) {
    deja();
    E.mig = null;
    E.hostGone = true;
    return render();
  }
  // pasados unos segundos, el cartel explica qué pasa
  if (!E.mig.tarda && Date.now() - E.mig.t0 > 7000) {
    E.mig.tarda = true;
    render();
  }
  if (E.mig.me >= 0 && Date.now() >= E.mig.next && !E.mig.cl && !E.conn) claim();
  E.mig.tm = setTimeout(migTry, 1500);
}
function claim() {
  const mig = E.mig;
  mig.cl = true;
  const rp = new Peer(PID(E.codigo), OPTS),
    otra = (ms: number) => {
      rp.destroy();
      clearTimeout(ct);
      mig.cl = false;
      mig.next = Date.now() + ms;
    },
    ct = setTimeout(() => rp.open || otra(3000), 7000);
  rp.on("error", (e) => {
    if (E.peer === rp) {
      if (e.type === "unavailable-id") cede();
    } else otra(mig.ya ? 1200 : 5000);
  });
  rp.once("open", () => {
    clearTimeout(ct);
    if (E.mig !== mig || E.conn) return rp.destroy();
    toma(rp);
  });
}
/* esta página pasa a llevar la sala */
function toma(rp: Peer) {
  const { old, ya } = E.mig,
    yo = E.myPeer,
    gp = E.peer;
  clearTimeout(E.mig.tm);
  E.mig = null;
  deja();
  deja = () => {};
  E.peer = rp;
  E.conn = null;
  if (gp && gp !== rp) gp.destroy();
  E.hostOff = E.offset;
  E.isHost = true;
  E.R = true;
  E.hostGone = false;
  if (E.lastH) Object.assign(anfi, E.lastH);
  E.names = {};
  E.conns = new Map();
  salidos.clear();
  visto.clear();
  E.sala.ord.forEach((id) => {
    const q = E.sala.pl[id];
    if (!q) return;
    E.names[id] = q.n;
    aspectos[id] = cleanSk(q.sk);
    if (q.tm != null) equipoDe[id] = q.tm;
    // todos tienen un rato para volver a conectarse
    if (id !== yo) salidos.set(id, Date.now());
    // salvo a quien ha dicho adiós, que ya no se le espera
    if (id === old && ya && id !== yo && E.sala.ph === "lobby") olvida(id);
  });
  E.sala.host = yo;
  // la tele, si se recarga, sigue siendo la tele
  if (old !== yo) E.sala.tv = false;
  if (E.sala.ph === "lobby") syncLobby();
  else if (old !== yo && E.sala.pl[old]) E.sala.pl[old].off = true;
  if (E.sala.ph === "rm") empiezaRecuperacion(E.priv?.rol);
  if (E.sala.ph === "jm") empiezaRelevo(recuerdo());
  if (old !== yo) E.sala.hm = { n: E.miNombre, t: now() + 7000 };
  escucha(rp);
  emitState();
  flushQ();
}

/* ---- salir y volver a la página ----
   El iPhone para la página a los pocos segundos de cambiar de aplicación y corta sus conexiones. Al volver
   hay que darse cuenta y conectar otra vez */
let pulso = Date.now(),
  eco = true;
export function despierta() {
  const t = Date.now(),
    d = t - pulso;
  pulso = t;
  if (d < 5000 || !E.sala || E.view !== "room") return;
  if (E.isHost) {
    // el tiempo que ha estado dormida no cuenta para la partida
    E.hostOff += d;
    E.conns.forEach((_, id) => visto.set(id, t));
    // se vuelve a pedir el código: si lo tiene otro, la respuesta es «unavailable-id» y se le cede
    if (E.peer && !E.peer.destroyed && !E.peer.disconnected) E.peer.disconnect();
    emitState();
  } else if (E.mig || !E.R) return;
  // tras 15 segundos de silencio ya se le da por salido: se conecta otra vez sin esperar a nada
  else if (d > 14000) startMig();
  else {
    // un rato corto: se pregunta, y si no hay respuesta enseguida, se conecta otra vez
    const cn = E.conn;
    eco = false;
    envia(cn, { t: "eco" });
    setTimeout(() => !eco && E.conn === cn && startMig(), 2500);
  }
}
setInterval(() => {
  despierta();
  if (E.isHost && E.sala) repasa();
  else if (E.R && E.sala && E.view === "room" && !E.mig) {
    envia(E.conn, { t: "hb" });
    if (E.lastMsg && Date.now() - E.lastMsg > 9000) startMig();
  }
}, 2000);
/* lo que hace falta para seguir llevando la sala si el móvil cierra la página de golpe */
function guarda() {
  if (!E.sala || E.view !== "room") return;
  if (!E.sala.tv) recuerda();
  if (!E.isHost) return;
  try {
    SS.set(
      "mesa.lleva",
      JSON.stringify({
        c: E.codigo,
        t: Date.now(),
        s: E.sala,
        h: hostPriv(),
        pr: E.priv,
        pj: E.privJ,
        o: E.hostOff,
      }),
    );
  } catch {}
}
/* no dejar que la pantalla se apague en mitad de la partida */
let luz: WakeLockSentinel = null;
async function enciende() {
  if (document.hidden || E.view !== "room" || (luz && !luz.released)) return;
  try {
    luz = await navigator.wakeLock?.request("screen");
  } catch {}
}
setInterval(() => void enciende(), 5000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return guarda();
  despierta();
  void enciende();
});
addEventListener("pageshow", despierta);
addEventListener("pagehide", () => {
  guarda();
  // al cerrar o recargar, que los demás lo sepan ya
  if (E.isHost) E.conns.forEach((c) => envia(c, { t: "adios" }));
  else E.conn?.close();
});
/* al abrir la página: volver a donde se estaba */
export function retoma() {
  if (!E.codigo || !E.miNombre) return render();
  let g = null;
  try {
    g = JSON.parse(SS.get("mesa.lleva"));
  } catch {}
  if (g?.c !== E.codigo || Date.now() - g.t > 15 * 60_000) {
    if (estabaEn(E.codigo)) join(E.codigo);
    else render();
    return;
  }
  Object.assign(E, {
    sala: g.s,
    lastH: g.h,
    priv: g.pr,
    privJ: g.pj,
    offset: g.o + Date.now() - g.t,
    myPeer: asientoEn(E.codigo),
    view: "room",
    R: true,
  });
  startMig({ ya: true });
}
export function setHash(c: string) {
  try {
    history.replaceState(null, "", "#" + c.toLowerCase());
  } catch {}
}
export function leave() {
  SS.set("tunte.room", null);
  SS.set("mesa.lleva", null);
  apuntaSala("");
  if (E.isHost) E.conns.forEach((c) => envia(c, { t: "adios" }));
  else envia(E.conn, { t: "adios" });
  cleanup(400);
  E.view = "home";
  try {
    history.replaceState(null, "", location.pathname);
  } catch {}
  render();
}
export let pendQ: Mensaje[] = [];
export let sentLog: [cuando: number, mensaje: Mensaje][] = [];
export function act(d: Mensaje) {
  if (E.isHost) return hostAct(E.myPeer, d);
  if (E.conn && E.conn.open && !E.mig) {
    try {
      E.conn.send(d);
      if (d.t === "ans" || d.t === "cra" || d.t === "pas") {
        sentLog.push([Date.now(), d]);
        sentLog = sentLog.filter((x) => Date.now() - x[0] < 20000);
      }
      return;
    } catch {}
  }
  if (d.t !== "react" && d.t !== "ty") pendQ.push(d);
}
export function flushQ() {
  const q = pendQ;
  pendQ = [];
  q.forEach((d) => act(d));
}
export const hostPriv = () => ({
  answers: anfi.answers,
  qs: anfi.qs,
  qi: anfi.qi,
  mine: anfi.mine,
  cra: anfi.cra || {},
  exAt: anfi.exAt,
  custom: anfi.custom,
});
export function emitState() {
  if (!E.isHost || !E.sala) return;
  E.sala.now = now();
  E.sala.extra = E.sala.qt && E.sala.ph !== "lobby" ? { [E.sala.qt]: aprendidas[E.sala.qt] || [] } : {};
  const m = { t: "st", s: E.sala, h: hostPriv() };
  E.priv = privadoDe(E.myPeer);
  const mt = E.sala.ph === "jm" ? motor() : null,
    suyo = (id: string) => (mt && E.sala.jg.f !== "recu" ? mt.privado(id) : null);
  if (E.sala.jg?.f !== "recu") E.privJ = suyo(E.myPeer);
  E.conns.forEach((c, id) => {
    envia(c, { ...m, pr: privadoDe(id), pj: suyo(id) });
  });
  render();
}
