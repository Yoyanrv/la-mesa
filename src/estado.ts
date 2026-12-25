import type {
  Aspecto,
  Conexion,
  DatosAnfitrion,
  Id,
  Jugador,
  Mapa,
  OpcionesGuagua,
  PrivadoRomeria,
  Relevo,
  RespuestaCrono,
  Ruta,
  Sala,
} from "./tipos";
import { ACC, COLORES, DESIGN, MODEL, dibujaGuagua } from "./dibujos/guaguas";
import { N_CARAS, persona } from "./dibujos/personajes";
import { azar, ls, soloLetras } from "./util";
import { ROUTES } from "./rutas/niveles";
import type { Peer, PeerOptions } from "peerjs";

/* Lo que cambia durante la partida y comparten varios módulos */
export const E = {
  ruta: ROUTES[0] as Ruta,
  shownLand: "",
  peer: null as Peer | null,
  conn: null as Conexion | null,
  conns: new Map<Id, Conexion>(),
  names: {} as Mapa<string>,
  myPeer: null as Id | null,
  isHost: false,
  sala: null as Sala | null,
  offset: 0,
  /* mi papel en La Romería: lo manda el anfitrión solo a este móvil */
  priv: null as PrivadoRomeria | null,
  /* lo mismo en los demás juegos: cada uno sabe qué forma tiene lo suyo */
  privJ: null as unknown,
  hostGone: false,
  /* se ha seguido en otra pestaña con el mismo sitio */
  otraPestana: false,
  /* al entrar: no hay nadie con ese código, o lo hay pero no contesta */
  busca: "" as "" | "nadie" | "lento",
  joinErr: "",
  R: null as boolean | null,
  miNombre: String(ls.get("carrera.name", "")).slice(0, 16),
  codigo: soloLetras((/^#([a-z]{4})$/i.exec(location.hash) || [])[1] || ""),
  shownKey: "",
  view: "home" as "home" | "joining" | "nohost" | "room",
  dress: false,
  mySkin: (ls.get<Aspecto | null>("carrera.skin", null) || { c: azar(10), a: "" }) as Aspecto,
  hostOff: 0,
  lastH: null as Partial<DatosAnfitrion> | null,
  mig: null as Relevo | null,
  lastMsg: 0,
  sugerencia: null as { f: string; t: string } | null,
  ultimaCorreccion: null as [escrito: string, corregido: string] | null,
  muted: ls.get("carrera.mute", false),
  volumen: Math.max(0, Math.min(1, +ls.get("carrera.vol", 0.8) || 0)),
  musicaActiva: !!ls.get("carrera.muson", false),
  volumenMusica: Math.max(0, Math.min(1, +ls.get("carrera.mvol", 0.5) || 0)),
  ptBoomAt: 0,
};
export let myAns: Mapa<string> = {};
export let myKeys: Mapa<string[]> = {};
export let peers: Id[] = [];
export let myCr: Mapa<RespuestaCrono[]> = {};
export const aspectos: Mapa<Aspecto> = {};
export const cleanSk = (k: Partial<Aspecto> | undefined): Aspecto => ({
  c: Math.max(0, Math.min(9, +k?.c | 0)),
  a: ACC.find((x) => x[0] === k?.a)?.[0] ?? "",
  m: Math.max(0, Math.min(MODEL.length - 1, +k?.m | 0)),
  d: Math.max(0, Math.min(DESIGN.length - 1, +k?.d | 0)),
  p: Math.max(0, Math.min(N_CARAS - 1, +(k?.p ?? k?.c) | 0)),
});
export const colorOf = (id: Id): string =>
  COLORES[(E.sala?.pl?.[id]?.sk?.c ?? E.sala?.pl?.[id]?.c ?? 0) % COLORES.length];
export const aspectoDe = (id: Id): OpcionesGuagua => {
  const k = E.sala?.pl?.[id]?.sk;
  return { acc: k?.a || "", m: k?.m | 0, d: k?.d | 0 };
};
export const guaguaDe = (id: Id, o: OpcionesGuagua = {}) =>
  dibujaGuagua(colorOf(id), { ...o, ...aspectoDe(id) });
export const personaDe = (id: Id) => persona(colorOf(id), E.sala?.pl?.[id]?.sk?.p || 0);
export const anfi: DatosAnfitrion = {
  answers: {},
  qs: [],
  qi: 0,
  mine: {},
  exAt: 0,
  custom: "",
  open: false,
};
/* quién ha salido un momento, y desde cuándo: se le guarda el sitio */
export const salidos = new Map<Id, number>();
export const now = () => Date.now() - E.hostOff;
export const hostNow = () => Date.now() - E.offset;
export const jugador = (id: Id): Jugador | undefined => E.sala?.pl?.[id];
export const alive = () => E.sala.ord.filter((id) => !E.sala.pl[id].out);
export const pname = (id: Id): string => jugador(id)?.n || E.names[id] || "Jugador";
export const PID = (c: string) => "carrera-luna-" + c.toLowerCase();
/* los repetidores que trae PeerJS ya no existen; de eso se encarga el puente (red/puente.ts) */
export const OPTS: PeerOptions = {
  config: {
    iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }],
  },
  ...window.PEER_OPTS,
};
