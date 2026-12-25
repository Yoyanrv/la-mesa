import type { PeerOptions } from "peerjs";

declare global {
  /* lo que devuelve setTimeout */
  type Reloj = ReturnType<typeof setTimeout> | number;
  interface Window {
    /* servidor de conexión propio, si se quiere usar otro que el público */
    PEER_OPTS?: PeerOptions;
    /* repetidores propios para el puente */
    PUENTES?: string[];
    webkitAudioContext?: typeof AudioContext;
  }
  /* anotaciones propias, para no volver a pintar lo que no ha cambiado */
  interface HTMLElement {
    _h?: string;
    _z?: number;
    _ok?: number;
    _v?: string;
    _t?: Reloj;
  }
  /* animaciones del fondo que lleva el módulo de ritmo */
  interface Animation {
    _own?: number;
    _f?: boolean;
    _d?: number;
  }
}
