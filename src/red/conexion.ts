import { azar } from "../util";
import type { Mensaje, MensajeAnfitrion } from "../tipos";
import { type DataConnection, Peer } from "peerjs";
import { E, OPTS, PID, anfi, aspectos, cleanSk, now } from "../estado";
import { equipoDe, lobbyState, syncLobby } from "../reglas/partida";
import { applyExtra, aprendidas, keepExtra } from "../respuestas/listas";
import { apuntaRol, empiezaRecuperacion, olvidaSecretos, privadoDe } from "../reglas/romeria";
import { empiezaRelevo, motor } from "../juegos/base";
import { recuerdo } from "../vistas/mesa";
import { hostAct } from "../reglas/anfitrion";
import { showRx } from "../vistas/reacciones";
import { render } from "../vistas/dibujar";
import { recibeTecleo } from "../vistas/papa";

/* conexión (PeerJS, navegador a navegador) */
export const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ";
/* clave de cada navegador: sin ella nadie puede volver a entrar haciéndose pasar por otro y ver su papel */
const llaves = new Map<string, string>();
export function cleanup() {
  llaves.clear();
  olvidaSecretos();
  E.priv = null;
  E.privJ = null;
  pendQ = [];
  E.hostOff = 0;
  E.lastH = null;
  if (E.mig) clearTimeout(E.mig.tm);
  E.mig = null;
  for (const k in aspectos) delete aspectos[k];
  try {
    E.conn?.close();
  } catch {}
  try {
    E.peer?.destroy();
  } catch {}
  E.peer = null;
  E.conn = null;
  E.conns = new Map();
  E.names = {};
  E.sala = null;
  E.R = null;
  E.isHost = false;
  E.hostGone = false;
}
export function create(tries = 0, tv = false) {
  cleanup();
  let c = "";
  for (let i = 0; i < 4; i++) c += CH[azar(CH.length)];
  E.view = "joining";
  render();
  E.peer = new Peer(PID(c), OPTS);
  E.peer.on("open", () => {
    const id = PID(c) + "-g" + myUid();
    E.myPeer = id;
    E.codigo = c;
    E.isHost = true;
    E.R = true;
    E.names[id] = E.miNombre;
    aspectos[id] = cleanSk(E.mySkin);
    setHash(c);
    if (!tv) SS.set("tunte.room", c);
    E.sala = lobbyState();
    E.sala.tv = tv;
    E.view = "room";
    syncLobby();
    emitState();
  });
  hostListen(E.peer);
  E.peer.on("error", (e) => {
    if (e.type === "unavailable-id" && tries < 5) return create(tries + 1, tv);
    if (!E.isHost) {
      E.joinErr = "No se pudo crear la sala (" + e.type + ").";
      E.view = "home";
      cleanup();
      render();
    }
  });
  E.peer.on("disconnected", () => {
    try {
      E.peer.reconnect();
    } catch {}
  });
}
export function hostListen(p: Peer) {
  p.on("connection", (cn: DataConnection) => {
    cn.on("data", (dato) => {
      const d = dato as Mensaje & { n?: string };
      if (!d || typeof d !== "object") return;
      if (d.t === "hello") {
        const ll = String(d.ll || "").slice(0, 40);
        if (llaves.has(cn.peer) && llaves.get(cn.peer) !== ll) {
          cn.close();
          return;
        }
        llaves.set(cn.peer, ll);
        E.names[cn.peer] = String(d.n || "Jugador").slice(0, 16);
        aspectos[cn.peer] = cleanSk(d.sk);
        E.conns.set(cn.peer, cn);
        if (E.sala.ph === "lobby") syncLobby();
        else if (E.sala.pl[cn.peer]) E.sala.pl[cn.peer].off = false;
        apuntaRol(cn.peer, d.rol);
        emitState();
      } else if (E.conns.get(cn.peer) === cn) hostAct(cn.peer, d);
    });
    cn.on("close", () => {
      if (E.conns.get(cn.peer) !== cn) return;
      E.conns.delete(cn.peer);
      if (E.sala?.ph === "lobby") {
        delete E.names[cn.peer];
        syncLobby();
      } else if (E.sala?.pl[cn.peer]) E.sala.pl[cn.peer].off = true;
      emitState();
    });
    cn.on("error", () => {});
  });
}
export const SS = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v);
    } catch {}
  },
};
export function myUid() {
  let u = SS.get("tunte.uid");
  if (!u) {
    u = azar(36 ** 6)
      .toString(36)
      .padStart(6, "0");
    SS.set("tunte.uid", u);
  }
  return u;
}
function miLlave() {
  let k = SS.get("tunte.llave");
  if (!k) {
    k = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
    SS.set("tunte.llave", k);
  }
  return k;
}
export function join(c: string, tries = 0) {
  cleanup();
  E.view = "joining";
  render();
  E.codigo = c;
  const back = SS.get("tunte.room") === c;
  let jr = 0;
  E.peer = tries < 4 ? new Peer(PID(c) + "-g" + myUid(), OPTS) : new Peer(OPTS);
  E.peer.on("open", (id) => {
    E.myPeer = id;
    wireConn(E.peer.connect(PID(c), { reliable: true }));
  });
  E.peer.on("error", (e) => {
    if (E.mig || E.isHost) return;
    if (e.type === "unavailable-id" && tries < 4) {
      const t = tries;
      setTimeout(() => {
        if (E.view === "joining") join(c, t + 1);
      }, 1500);
      return;
    }
    if (e.type === "peer-unavailable" && back && jr < 10 && !E.sala) {
      jr++;
      setTimeout(() => {
        if (E.view === "joining" && E.peer && !E.peer.destroyed)
          wireConn(E.peer.connect(PID(c), { reliable: true }));
      }, 2500);
      return;
    }
    if (e.type === "peer-unavailable") {
      E.joinErr = "No existe ninguna sala " + c + " ahora mismo. Revisa el código.";
    } else if (!E.sala) {
      E.joinErr = "No se pudo entrar (" + e.type + ").";
    } else return;
    E.view = "home";
    cleanup();
    render();
  });
  setTimeout(
    () => {
      if (E.view === "joining" && !E.sala) {
        E.joinErr = "La sala " + c + " no responde.";
        E.view = "home";
        cleanup();
        render();
      }
    },
    back ? 30000 : 12000,
  );
}
export function wireConn(cn: DataConnection) {
  let contado = false;
  E.conn = cn;
  cn.on("open", () => {
    if (E.conn !== cn) return;
    E.R = true;
    E.lastMsg = Date.now();
    cn.send({ t: "hello", n: E.miNombre, sk: E.mySkin, ll: miLlave(), rol: E.priv?.rol });
    setHash(E.codigo);
    SS.set("tunte.room", E.codigo);
    if (E.mig) {
      clearTimeout(E.mig.tm);
      E.mig = null;
      render();
    }
    setTimeout(flushQ, 300);
  });
  cn.on("data", (dato) => {
    const d = dato as MensajeAnfitrion;
    if (E.conn !== cn) return;
    E.lastMsg = Date.now();
    if (d?.t === "hb") return;
    if (d?.t === "rx") {
      showRx(+d.e, d.p);
      return;
    }
    if (d?.t === "ty") {
      recibeTecleo(d);
      return;
    }
    if (d?.t === "st" && d.s) {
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
      // el nuevo anfitrión está recomponiendo la partida: se le cuenta lo que sabe este móvil
      if (E.sala.jg?.f === "recu" && !contado) {
        contado = true;
        cn.send({ t: "jg", a: "rec", d: recuerdo() });
      }
      render();
    }
  });
  cn.on("close", () => {
    if (E.conn !== cn || E.isHost || !E.R) return;
    if (E.sala && E.view === "room") startMig();
    else {
      E.hostGone = true;
      render();
    }
  });
  cn.on("error", () => {});
}
/* si el anfitrión se va, otro jugador coge la sala */
export function startMig() {
  if (E.mig || E.isHost) return;
  pendQ = sentLog
    .filter((x) => Date.now() - x[0] < 20000)
    .map((x) => x[1])
    .concat(pendQ);
  sentLog = [];
  const old = E.sala.host,
    cands = E.sala.ord.filter((id) => id !== old && !E.sala.pl[id]?.off);
  E.mig = { t0: Date.now(), old, cands, me: cands.indexOf(E.myPeer), next: 0, tm: 0 };
  render();
  E.mig.tm = setTimeout(migTry, 700);
}
export function migTry() {
  if (!E.mig || E.isHost) return;
  const el = Date.now() - E.mig.t0;
  if (el > 45000) {
    E.mig = null;
    E.hostGone = true;
    return render();
  }
  if (E.mig.me >= 0 && el >= E.mig.me * 6000 && Date.now() >= E.mig.next && !E.mig.cl) return claim();
  try {
    E.peer.connect && wireConn(E.peer.connect(PID(E.codigo), { reliable: true }));
  } catch {}
  E.mig.tm = setTimeout(migTry, 2200);
}
export function claim() {
  E.mig.cl = true;
  let rp;
  try {
    rp = new Peer(PID(E.codigo), OPTS);
  } catch {
    E.mig.cl = false;
    E.mig.next = Date.now() + 4000;
    E.mig.tm = setTimeout(migTry, 1500);
    return;
  }
  const ct = setTimeout(() => {
    if (!rp.open) {
      try {
        rp.destroy();
      } catch {}
      if (E.mig) {
        E.mig.cl = false;
        E.mig.next = Date.now() + 3000;
        clearTimeout(E.mig.tm);
        E.mig.tm = setTimeout(migTry, 800);
      }
    }
  }, 7000);
  rp.on("open", () => {
    clearTimeout(ct);
    if (!E.mig) {
      try {
        rp.destroy();
      } catch {}
      return;
    }
    const old = E.mig.old,
      gp = E.peer;
    clearTimeout(E.mig.tm);
    E.mig = null;
    E.peer = rp;
    const oc = E.conn;
    E.conn = null;
    try {
      oc?.close();
    } catch {}
    try {
      gp.destroy();
    } catch {}
    E.hostOff = E.offset;
    E.isHost = true;
    E.R = true;
    E.hostGone = false;
    if (E.lastH) Object.assign(anfi, E.lastH);
    E.names = {};
    E.conns = new Map();
    E.sala.ord.forEach((id) => {
      if (E.sala.pl[id]) {
        E.names[id] = E.sala.pl[id].n;
        aspectos[id] = cleanSk(E.sala.pl[id].sk);
        if (E.sala.pl[id].tm != null) equipoDe[id] = E.sala.pl[id].tm;
      }
    });
    E.sala.host = E.myPeer;
    E.sala.tv = false;
    if (E.sala.ph === "lobby") {
      delete E.names[old];
      syncLobby();
    } else if (E.sala.pl[old]) E.sala.pl[old].off = true;
    if (E.sala.ph === "rm") empiezaRecuperacion(E.priv?.rol);
    if (E.sala.ph === "jm") empiezaRelevo(recuerdo());
    E.sala.hm = { n: E.miNombre, t: now() + 7000 };
    hostListen(rp);
    rp.on("disconnected", () => {
      try {
        rp.reconnect();
      } catch {}
    });
    emitState();
    flushQ();
  });
  rp.on("error", (e) => {
    clearTimeout(ct);
    try {
      rp.destroy();
    } catch {}
    if (!E.mig) return;
    E.mig.cl = false;
    E.mig.next = Date.now() + 5000;
    clearTimeout(E.mig.tm);
    E.mig.tm = setTimeout(migTry, 1200);
  });
}
export function setHash(c: string) {
  try {
    history.replaceState(null, "", "#" + c.toLowerCase());
  } catch {}
}
export function leave() {
  SS.set("tunte.room", null);
  cleanup();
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
    try {
      c.open && c.send({ ...m, pr: privadoDe(id), pj: suyo(id) });
    } catch {}
  });
  render();
}
