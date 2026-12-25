/* Cliente mínimo de MQTT 3.1.1 por WebSocket: lo justo para mandar y recibir mensajes sueltos.
   La norma: https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/ */
const texto = (s: string) => {
  const b = new TextEncoder().encode(s);
  return [b.length >> 8, b.length & 255, ...b];
};
export function paquete(tipo: number, partes: ArrayLike<number>[]): Uint8Array<ArrayBuffer> {
  const n = partes.reduce((s, p) => s + p.length, 0),
    largo: number[] = [];
  let r = n;
  do {
    const b = r % 128;
    r = Math.floor(r / 128);
    largo.push(r ? b | 128 : b);
  } while (r);
  const q = new Uint8Array(1 + largo.length + n);
  q[0] = tipo;
  q.set(largo, 1);
  let i = 1 + largo.length;
  for (const p of partes) {
    q.set(p, i);
    i += p.length;
  }
  return q;
}
/* separa los paquetes completos que hay en un trozo; lo que sobra se devuelve para el siguiente */
export function separa(b: Uint8Array): { L: [tipo: number, cuerpo: Uint8Array][]; resto: Uint8Array } {
  const L: [number, Uint8Array][] = [];
  let i = 0;
  while (i + 2 <= b.length) {
    let n = 0,
      m = 1,
      k = i + 1,
      fin = false;
    while (k < b.length && k < i + 5) {
      const x = b[k++];
      n += (x & 127) * m;
      m *= 128;
      if (x < 128) {
        fin = true;
        break;
      }
    }
    if (!fin || k + n > b.length) break;
    L.push([b[i], b.subarray(k, k + n)]);
    i = k + n;
  }
  return { L, resto: b.slice(i) };
}
interface Opciones {
  id: string;
  tema: string;
  /* lo que el repetidor manda por nosotros si se corta la conexión */
  adios?: { tema: string; dato: Uint8Array };
  lista: () => void;
  mensaje: (dato: Uint8Array) => void;
  cierra: () => void;
}
export function mqtt(url: string, o: Opciones) {
  let resto: Uint8Array = new Uint8Array(),
    vivo = true,
    pulso: ReturnType<typeof setInterval>;
  const w = new WebSocket(url, "mqtt");
  w.binaryType = "arraybuffer";
  const manda = (b: Uint8Array<ArrayBuffer>) => {
    if (w.readyState === WebSocket.OPEN) w.send(b);
  };
  const acaba = () => {
    if (!vivo) return;
    vivo = false;
    clearInterval(pulso);
    clearTimeout(tope);
    try {
      w.close();
    } catch {}
    o.cierra();
  };
  const tope = setTimeout(acaba, 12000);
  w.onopen = () => {
    const a = o.adios;
    manda(
      paquete(0x10, [
        texto("MQTT"),
        [4, a ? 6 : 2, 0, 45],
        texto(o.id),
        ...(a ? [texto(a.tema), [a.dato.length >> 8, a.dato.length & 255], a.dato] : []),
      ]),
    );
  };
  w.onmessage = (e) => {
    const nuevo = new Uint8Array(e.data as ArrayBuffer),
      todo = new Uint8Array(resto.length + nuevo.length);
    todo.set(resto);
    todo.set(nuevo, resto.length);
    const { L, resto: queda } = separa(todo);
    resto = queda;
    for (const [tipo, c] of L) {
      if (!vivo) return;
      switch (tipo >> 4) {
        case 2: // conectado: se apunta a su tema
          if (c[1]) return acaba();
          manda(paquete(0x82, [[0, 1], texto(o.tema), [0]]));
          pulso = setInterval(() => manda(paquete(0xc0, [])), 20000);
          break;
        case 9: // apuntado
          clearTimeout(tope);
          if (c[2] === 128) return acaba();
          o.lista();
          break;
        case 3: {
          const n = (c[0] << 8) | c[1];
          o.mensaje(c.subarray(2 + n + ((tipo >> 1) & 3 ? 2 : 0)));
        }
      }
    }
  };
  w.onclose = w.onerror = acaba;
  return {
    publica: (tema: string, dato: Uint8Array) => manda(paquete(0x30, [texto(tema), dato])),
    fin() {
      manda(paquete(0xe0, []));
      acaba();
    },
  };
}
export type Mqtt = ReturnType<typeof mqtt>;
