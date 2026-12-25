import type { Conexion } from "../tipos";
import { azar } from "../util";
import { type Mqtt, mqtt } from "./mqtt";

/* El puente: cuando dos móviles no pueden conectarse directamente (pasa mucho con datos móviles), los
   mensajes van por un repetidor público y gratuito. Son sitios abiertos a cualquiera, así que todo viaja
   cifrado: cada pareja acuerda una clave (ECDH) y el repetidor solo ve ruido (AES-GCM). */
const REPETIDORES = window.PUENTES || ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
const HOLA = 1,
  DATO = 2,
  ADIOS = 3;
const LETRAS = "abcdefghijklmnopqrstuvwxyz0123456789",
  CID = 12;
const nombre = (n: number) => Array.from({ length: n }, () => LETRAS[azar(36)]).join("");
const bytes = (s: string) => new TextEncoder().encode(s);
const junta = (...p: Uint8Array[]) => {
  const r = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of p) {
    r.set(x, i);
    i += x.length;
  }
  return r;
};
export const hayPuente = () => !!globalThis.crypto?.subtle && typeof WebSocket !== "undefined";
const CURVA = { name: "ECDH", namedCurve: "P-256" };
async function pareja() {
  const k = await crypto.subtle.generateKey(CURVA, false, ["deriveKey"]);
  return { k, pub: new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey)) };
}
async function comun(priv: CryptoKey, pub: Uint8Array) {
  const p = await crypto.subtle.importKey("raw", pub.slice(), CURVA, false, []);
  return crypto.subtle.deriveKey({ name: "ECDH", public: p }, priv, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}
/* se usa igual que una conexión directa: open, send, close y los mismos avisos */
class Enlace implements Conexion {
  open = false;
  peer: string;
  private oyen: Record<string, ((x?: unknown) => void)[]> = {};
  private sale = Promise.resolve();
  private entra = Promise.resolve();
  constructor(
    peer: string,
    private clave: CryptoKey,
    private manda: (tipo: number, dato: Uint8Array) => void,
  ) {
    this.peer = peer;
  }
  on(que: string, f: (x?: unknown) => void) {
    (this.oyen[que] ??= []).push(f);
    return this;
  }
  avisa(que: string, x?: unknown) {
    this.oyen[que]?.forEach((f) => f(x));
  }
  abre() {
    this.open = true;
    this.avisa("open");
  }
  /* en fila, para que lleguen en el mismo orden en que se mandan */
  send(x: unknown) {
    const t = bytes(JSON.stringify(x));
    this.sale = this.sale
      .then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12)),
          c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.clave, t);
        if (this.open) this.manda(DATO, junta(iv, new Uint8Array(c)));
      })
      .catch(() => {});
  }
  recibe(d: Uint8Array) {
    const q = d.slice();
    this.entra = this.entra
      .then(async () => {
        const t = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: q.subarray(0, 12) },
          this.clave,
          q.subarray(12),
        );
        if (this.open) this.avisa("data", JSON.parse(new TextDecoder().decode(t)));
      })
      .catch(() => {});
  }
  close() {
    if (this.open) void this.sale.then(() => this.manda(ADIOS, new Uint8Array()));
    this.cae();
  }
  cae() {
    if (!this.open) return;
    // lo último que se mandó todavía tiene que salir
    void this.sale.then(() => {
      this.open = false;
    });
    this.avisa("close");
  }
}
const tema = (sala: string) => "la-mesa/" + sala;

/* quien lleva la sala escucha en todos los repetidores a la vez */
export function abrePuente(sala: string, llega: (cn: Conexion) => void) {
  let vivo = hayPuente();
  const lineas = new Map<string, Mqtt>();
  const escucha = (url: string, espera = 2000) => {
    if (!vivo) return;
    // si llega a conectar, la próxima espera vuelve a ser corta
    let proxima = espera;
    const enlaces = new Map<string, { cn: Enlace; pub: Uint8Array }>(),
      saluda = async (cid: string, suya: Uint8Array) => {
        const antes = enlaces.get(cid),
          a = `${tema(sala)}/${cid}`;
        if (antes) return m.publica(a, junta(new Uint8Array([HOLA]), antes.pub));
        if (enlaces.size > 40) return;
        const { k, pub } = await pareja(),
          cn = new Enlace(cid, await comun(k.privateKey, suya), (t, d) => {
            m.publica(a, junta(new Uint8Array([t]), d));
            if (t === ADIOS) enlaces.delete(cid);
          });
        if (enlaces.has(cid)) return;
        enlaces.set(cid, { cn, pub });
        llega(cn);
        cn.abre();
        m.publica(a, junta(new Uint8Array([HOLA]), pub));
      };
    const m = mqtt(url, {
      id: "lm" + nombre(18),
      tema: tema(sala),
      lista() {
        proxima = 2000;
      },
      mensaje(b) {
        const cid = new TextDecoder().decode(b.subarray(1, 1 + CID)),
          d = b.subarray(1 + CID);
        if (!/^[a-z0-9]{12}$/.test(cid)) return;
        if (b[0] === HOLA && d.length === 65) void saluda(cid, d.slice()).catch(() => {});
        else if (b[0] === DATO) enlaces.get(cid)?.cn.recibe(d);
        else if (b[0] === ADIOS) {
          enlaces.get(cid)?.cn.cae();
          enlaces.delete(cid);
        }
      },
      cierra() {
        lineas.delete(url);
        enlaces.forEach((x) => x.cn.cae());
        enlaces.clear();
        if (vivo) setTimeout(() => escucha(url, Math.min(30000, proxima * 2)), proxima);
      },
    });
    lineas.set(url, m);
  };
  if (vivo) REPETIDORES.forEach((u) => escucha(u));
  return () => {
    vivo = false;
    lineas.forEach((m) => m.fin());
  };
}
/* quien quiere entrar llama por todos y se queda con el primero que conteste */
export function llamaPuente(sala: string, abre: (cn: Conexion) => void) {
  let vivo = hayPuente();
  const lineas = new Map<string, Mqtt>(),
    cuelga = (menos = "") => {
      vivo = false;
      lineas.forEach((m, u) => u !== menos && m.fin());
    };
  const llama = async (url: string) => {
    const { k, pub } = await pareja(),
      cid = nombre(CID),
      yo = bytes(cid),
      pon = (t: number, d: Uint8Array) => m.publica(tema(sala), junta(new Uint8Array([t]), yo, d));
    if (!vivo) return;
    let cn: Enlace = null,
      insiste: ReturnType<typeof setInterval>;
    const m = mqtt(url, {
      id: "lm" + nombre(18),
      tema: `${tema(sala)}/${cid}`,
      adios: { tema: tema(sala), dato: junta(new Uint8Array([ADIOS]), yo) },
      lista() {
        pon(HOLA, pub);
        insiste = setInterval(() => pon(HOLA, pub), 3000);
      },
      mensaje(b) {
        const d = b.slice(1);
        if (b[0] === HOLA && d.length === 65 && !cn && vivo) {
          clearInterval(insiste);
          cuelga(url);
          void comun(k.privateKey, d).then((c) => {
            cn = new Enlace(url, c, (t, x) => {
              pon(t, x);
              if (t === ADIOS) setTimeout(() => m.fin(), 200);
            });
            abre(cn);
            cn.abre();
          });
        } else if (b[0] === DATO) cn?.recibe(d);
        else if (b[0] === ADIOS) {
          cn?.cae();
          m.fin();
        }
      },
      cierra() {
        clearInterval(insiste);
        lineas.delete(url);
        if (cn) cn.cae();
        else if (vivo) setTimeout(() => vivo && void llama(url).catch(() => {}), 4000);
      },
    });
    lineas.set(url, m);
  };
  if (vivo) REPETIDORES.forEach((u) => void llama(u).catch(() => {}));
  return cuelga;
}
