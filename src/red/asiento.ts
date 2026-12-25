import type { Id } from "../tipos";
import { azar, ls } from "../util";
import { PID } from "../estado";

/* Quién es cada navegador. El sitio en la sala sale de una clave secreta que se queda en el móvil: así se
   puede volver al mismo sitio por cualquier camino, y nadie puede sentarse en el de otro sin su clave */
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
const hexa = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
async function resume(s: string) {
  if (!globalThis.crypto?.subtle) return "";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("la-mesa:" + s));
  return hexa(new Uint8Array(h)).slice(0, 12);
}
let llave = "",
  uid = "";
export const miLlave = () => llave;
export const asientoEn = (c: string): Id => PID(c) + "-g" + uid;
export async function esSuyo(id: Id, ll: string, c: string) {
  const h = await resume(ll);
  // sin cifrado disponible (solo pasa en pruebas sin https) no se puede comprobar
  return id.startsWith(PID(c) + "-g") && (!h || id === PID(c) + "-g" + h);
}
/* ¿hay otra pestaña viva usando esa clave? Una pestaña dormida no contesta, y entonces se puede coger */
const canal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("la-mesa");
function enUso(k: string) {
  if (!canal) return Promise.resolve(false);
  return new Promise<boolean>((ok) => {
    const oye = (e: MessageEvent) => {
      if (e.data?.si === k) fin(true);
    };
    const fin = (v: boolean) => {
      canal.removeEventListener("message", oye);
      ok(v);
    };
    canal.addEventListener("message", oye);
    canal.postMessage({ quien: k });
    setTimeout(() => fin(false), 180);
  });
}
export async function preparaAsiento() {
  let k = SS.get("tunte.llave") || ls.get<string>("mesa.llave", "");
  if (!k || (await enUso(k))) k = hexa(crypto.getRandomValues(new Uint8Array(16)));
  if (!ls.get("mesa.llave", "")) ls.set("mesa.llave", k);
  llave = k;
  SS.set("tunte.llave", k);
  uid = (await resume(k)) || "x" + azar(36 ** 6).toString(36);
  canal?.addEventListener("message", (e) => {
    if (e.data?.quien === llave) canal.postMessage({ si: llave });
  });
}
/* la última sala, por si se vuelve a abrir el enlace en otra pestaña */
const RATO = 2 * 3600_000;
export const apuntaSala = (c: string) => ls.set("mesa.sala", c ? { c, t: Date.now() } : null);
export const estabaEn = (c: string) => {
  const s = ls.get<{ c: string; t: number } | null>("mesa.sala", null);
  return SS.get("tunte.room") === c || (s?.c === c && Date.now() - s.t < RATO);
};
