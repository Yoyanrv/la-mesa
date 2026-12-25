/* Tipos que comparten todos los módulos */

export type Id = string;
export type Juego =
  "guaguas" | "romeria" | "chiringuito" | "radio" | "recado" | "silbo" | "tibicenas" | "borondon";
export type Modo = "carrera" | "crono" | "patata";
/* lobby: sala · evt: sorpresa · q: pregunta · rev: respuestas · res: resultado
   cr y crr: contrarreloj y su final · pt y boom: papa caliente · over: fin · rm: La Romería (sus fases van en rm.f)
   jm: los demás juegos de mesa (sus fases van en jg.f) */
export type Fase =
  "lobby" | "evt" | "q" | "rev" | "res" | "cr" | "crr" | "pt" | "boom" | "over" | "rm" | "jm";
/* 0: no vale · 1: la más común · 5: la más rara */
export type Nivel = number;
export type SiNo = "si" | "no";
export type Mapa<T> = Record<string, T>;

export interface InfoNivel {
  n: string;
  p: number;
  c: string;
}
export type Sorpresa = "chorizo" | "curva" | "taller" | "pino" | "cola" | "llena" | "brisa" | "calima";
export interface Ruta {
  id: string;
  isla: string;
  stops: string[];
  rey: string[];
  ev: Mapa<string[]>;
}

/* color, accesorio, modelo y dibujo de una guagua */
export interface Aspecto {
  c: number;
  a: string;
  m?: number;
  d?: number;
  /* cara, en los juegos donde se es una persona y no una guagua */
  p?: number;
}
export interface OpcionesGuagua {
  acc?: string;
  m?: number;
  d?: number;
  fly?: boolean;
  dead?: boolean;
  pinch?: boolean;
  fog?: boolean;
}

export type MejorRespuesta = [texto: string, metros: number, nivel: Nivel, pregunta: string];
export interface Marcas {
  l: number;
  a: number;
  n: number;
  b: number;
  r: number;
  sg: number;
  x: number;
  best: MejorRespuesta | null;
}

/* recién sentado en la sala; al arrancar se le añade el resto */
export interface Asiento {
  n: string;
  c: number;
  sk: Aspecto;
  tm: number;
  /* ha salido de la página */
  off?: boolean;
}
export interface Jugador extends Asiento {
  /* ruedas, metros de la pregunta, metros totales y metros hacia la rueda extra */
  m: number;
  qs: number;
  tot: number;
  carga: number;
  cn: number;
  out: boolean;
  place: number;
  st: Marcas;
}

export interface Ajustes {
  time: number;
  mot: number;
  ron: number;
  fuse: number;
  exm: number;
  max: number;
  maxm: number;
  tcr: number;
  dup: "rep" | "cero" | "nada";
  sor: SiNo;
  wiki: SiNo;
  quien: SiNo;
  eq: SiNo;
  /* papeles opcionales de La Romería */
  rnieto: SiNo;
  rcunado: SiNo;
  rdespi: SiNo;
  /* tiempo en los juegos de mesa */
  jt: "normal" | "largo" | "no";
  /* El Chiringuito: vueltas de pistas, impostores y si ven la categoría */
  iv: number;
  imp: "1" | "2";
  /* qué ve el impostor: una palabra de pista (parecida), el tema (si) o nada (no) */
  ipista: SiNo | "parecida";
  /* Radio Macuto: preguntas */
  rn: number;
  /* Tibicenas: primera noche sin víctimas, enseñar el papel de quien se va, cuántos tibicenas (0, según la gente)
     y qué personajes entran */
  tcal: SiNo;
  tver: SiNo;
  tnum: number;
  tzah: SiNo;
  tsan: SiNo;
  tcab: SiNo;
  tyer: SiNo;
  tgua: SiNo;
  tcom: SiNo;
  /* San Borondón: puntos para ganar */
  smeta: number;
  /* con «auto» depende de cuántos seáis */
  smapa: "auto" | "grande";
  ruta: string;
  cats: string[];
}

/* una respuesta en el revelado */
export type Revelada = [
  jugador: Id,
  texto: string,
  clave: string,
  metros: number,
  unica: boolean,
  votos: number,
  vale: boolean,
  repetida: boolean,
  premio: boolean,
  nivel: Nivel,
  nivelLista: Nivel,
  iguales: number,
  pideVoto: boolean,
];
export interface Revelado {
  last: boolean;
  list: Revelada[];
  votes: Mapa<Id[]>;
  anon: boolean;
  g: Mapa<Mapa<Id>>;
  nx: number;
  dur: number;
  rv?: [autor: Id, texto: string, acertantes: Id[]][];
}

export type Suceso = [
  jugador: Id | null,
  que: "motor" | "out" | "luna" | "tie" | "guess" | "carga",
  cuantos?: number,
];
export type Dicha = [jugador: Id, texto: string, clave: string, nivel: Nivel, metros: number];
export interface Quemada {
  p: Id;
  out: boolean;
  at: number;
}
export type Ganada = [jugador: Id, motivo: "carga" | "luna"];
export interface Papa {
  h: Id;
  said: Dicha[];
  ex: number;
  streak: number;
  msg: string;
  vt: Id[];
  lost: Id;
  boom: Quemada | null;
  gain: Ganada | null;
  st?: number;
  en?: number;
  sur?: boolean;
  nx?: number;
}

export interface Estadistica {
  t: number;
  a: Mapa<number>;
}
export type RespuestaCrono = [texto: string, nivel: Nivel, metros: number, clave?: string];

/* ---- La Romería ---- */
export type Rol = "abuela" | "nieto" | "vecino" | "chivato" | "suegra" | "cunado" | "despistado" | "liante";
/* rol: cada uno mira el suyo · prop: se elige grupo · voto y recuento · encargo: cumplir o sabotear
   saca: resultado · caza: el Chivato señala · recu: recuperando la partida tras un relevo · fin */
export type FaseRomeria = "rol" | "prop" | "voto" | "recuento" | "encargo" | "saca" | "caza" | "recu" | "fin";
export interface Propuesta {
  n: number;
  lider: Id;
  eq: Id[];
  si: Id[];
  ok: boolean;
  fallos: number | null;
}
/* lo que ven todos: aquí no puede ir nada que delate un papel antes de tiempo */
export interface Romeria {
  f: FaseRomeria;
  n: number;
  gente: number[];
  /* el cuarto encargo aguanta un sabotaje */
  doble: boolean;
  lider: Id;
  eq: Id[];
  rech: number;
  hist: Propuesta[];
  res: { ok: boolean; fallos: number }[];
  listos: Id[];
  roles: Rol[];
  nx: number;
  antes?: FaseRomeria;
  /* solo desde la última fase, cuando los liantes ya se descubren */
  liantes?: Id[];
  cazador?: Id;
  fin?: {
    gana: "pueblo" | "liantes";
    motivo: "encargos" | "rechazos" | "abuela";
    dedo: Id | null;
    roles: Mapa<Rol>;
  };
}
export interface Visto {
  id: Id;
  c: "liante" | "abuela?";
}
/* lo que solo recibe cada jugador */
export interface PrivadoRomeria {
  rol: Rol;
  ve: Visto[];
  voto: boolean | null;
  carta: boolean | null;
}

/* ---- juegos de mesa ---- */
/* lo que ven todos en cualquier juego */
export interface Partida {
  f: string;
  /* fase que había antes de un relevo */
  antes?: string;
  listos: Id[];
  pts: Mapa<number>;
  /* puntos de la última ronda */
  delta: Mapa<number>;
  /* principio y fin del tiempo que se enseña, y cuándo se cierra de verdad (0: sin límite) */
  st: number;
  en: number;
  nx: number;
}
/* carta · pistas · voto · adivina · res */
export interface Chiringuito extends Partida {
  ron: number;
  orden: Id[];
  vueltas: number;
  turno: number;
  pistas: [Id, string][];
  nimp: number;
  /* desde que se cuentan los votos */
  votos?: Mapa<Id>;
  caz?: Id | null;
  /* solo al final de la ronda */
  imp?: Id[];
  pal?: string;
  cat?: string;
  /* la palabra de pista que veía el impostor */
  pista?: string;
  intento?: string;
  gana?: "mesa" | "impostor";
}
export interface PrivadoChiringuito {
  imp: boolean;
  pal: string | null;
  cat: string | null;
  pista: string | null;
  comp: Id[];
  voto: Id | null;
}
/* q: dato con hueco · v: verdad · a: otras formas de decirla · m: bulos de la casa */
export interface Bulo {
  q: string;
  v: string;
  a: string[];
  m: string[];
  /* qué hay que escribir: «un animal», «un año»… */
  p: string;
}
export interface OpcionRadio {
  t: string;
  v: boolean;
  de: Id[];
}
/* escribe · vota · res · fin */
export interface Radio extends Partida {
  qn: number;
  N: number;
  q: string;
  /* qué hay que escribir */
  pide: string;
  ops: string[];
  res?: (OpcionRadio & { caen: Id[] })[];
}
export interface PrivadoRadio {
  mia: string | null;
  /* ha escrito la verdad sin querer */
  aviso: boolean;
  voto: number | null;
  no: number;
}
/* c: tinta · g: grosor (el último, rellenar el papel) · p: x, y, x, y… */
export interface Trazo {
  c: number;
  g: number;
  p: number[];
}
/* t: texto · d: dibujo */
export interface Pagina {
  k: "t" | "d";
  id: Id;
  v: string | Trazo[];
}
/* paso · album · fin */
export interface Recado extends Partida {
  p: number;
  P: number;
  tipo: Pagina["k"];
  orden: Id[];
  c: number;
  pags: (Pagina | null)[];
  total: number;
}
export interface PrivadoRecado {
  c: number;
  p: number;
  prev: Pagina | null;
}
/* 0 y 1: de cada bando · 2: de nadie · 3: el barranco */
export type Casilla = 0 | 1 | 2 | 3;
/* equipos · pista · toca · fin */
export interface Silbo extends Partida {
  tm: Mapa<number>;
  sil: [Id | null, Id | null];
  pal: string[];
  ver: (Casilla | null)[];
  turno: number;
  tiros: number;
  quedan: number[];
  pista?: { p: string; n: number };
  hist: { t: number; p: string; n: number; ok: number }[];
  sel: Mapa<number>;
  ult?: number;
  gana?: number;
  motivo?: "todas" | "barranco";
  clave?: Casilla[];
}
export interface PrivadoSilbo {
  clave: Casilla[];
}

export type RolNoche =
  "tibicena" | "vecino" | "zahori" | "santiguadora" | "cabrero" | "yerbera" | "guanarteme" | "comadre";
export type Salida = "noche" | "voto" | "cabrero";
/* carta · noche · amanecer · dia · voto · recuento · cabrero · disparo · fin */
export interface Tibicenas extends Partida {
  n: number;
  papeles: RolNoche[];
  vivos: Id[];
  fuera: { id: Id; n: number; como: Salida; rol: RolNoche | null }[];
  /* quién acaba de salir: de noche pueden ser dos */
  ult?: { ids: Id[]; como: Salida };
  /* el Cabrero que está eligiendo */
  cab?: Id;
  /* votos que suma cada uno: el del Guanarteme vale doble */
  cuenta?: Mapa<number>;
  /* a quién vota cada uno; vacío, a nadie */
  votos?: Mapa<Id | "">;
  vuelve?: "dia" | "noche";
  gana?: "pueblo" | "tibicenas";
  todos?: Mapa<RolNoche>;
}
export interface PrivadoTibicenas {
  rol: RolNoche;
  manada: Id[];
  vistos: [Id, boolean][];
  ultima: Id | "";
  elige: Id | "" | null;
  ellos: Mapa<Id | "">;
  voto: Id | "" | null;
  /* la Yerbera ya ha gastado su hierba */
  gastada: boolean;
  todos: Mapa<RolNoche> | null;
}

export type CartaIsla = "alisio" | "tesoro" | "caminos" | "cosecha" | "acaparar";
/* fundar · tirar · descarte · calima · robo · juega · fin
   las cantidades van siempre en este orden: madera, ladrillo, lana, trigo y mineral */
export interface Borondon extends Partida {
  hex: { t: number; n: number }[];
  puertos: { e: number; t: number }[];
  calima: number;
  orden: Id[];
  turno: number;
  /* cuántas fundaciones van y el último cruce fundado, del que sale la pista */
  fund: number;
  ultima?: number;
  meta: number;
  casas: Record<number, [Id, 1 | 2]>;
  pistas: Record<number, Id>;
  dados: [number, number] | null;
  tiradas: number;
  cobra: Mapa<number[]>;
  /* cuántas cartas tiene cada uno, nunca cuáles */
  nman: Mapa<number>;
  ncar: Mapa<number>;
  nali: Mapa<number>;
  largo: Mapa<number>;
  larga: Id | null;
  vientos: Id | null;
  banco: number[];
  quedan: number;
  usadas: CartaIsla[];
  jugada: boolean;
  gratis: number;
  tira?: Mapa<number>;
  robar?: Id[];
  vuelve?: "tirar" | "juega";
  oferta?: { da: number[]; pide: number[]; si: Id[]; no: Id[] };
  diario: { id: Id | null; que: string; a?: Id; n?: number[] }[];
  /* cuántas cosas han pasado en total: el diario solo guarda las últimas */
  nd: number;
  gana?: Id;
  tesoros?: Mapa<number>;
}
export interface PrivadoBorondon {
  mano: number[];
  cartas: { t: CartaIsla; nueva: boolean }[];
}

/* todo lo que el anfitrión envía a los demás */
export interface Sala {
  jg?: Partida;
  juego: Juego;
  rm?: Romeria;
  charla?: [Id, string][];
  aviso?: string;
  ph: Fase;
  mode: Modo;
  set: Ajustes;
  host: Id;
  now: number;
  tv: boolean;
  pl: Mapa<Jugador>;
  ord: Id[];
  extra: Mapa<string[]>;
  qn?: number;
  qt?: string;
  qst?: Estadistica | null;
  used?: [clave: string, texto: string][];
  mod?: Sorpresa | null;
  got?: Id[];
  win?: Id | null;
  vip?: Id;
  q?: { r: number; R: number; st: number; en: number };
  evt?: { id: Sorpresa; kind: "q" | "cr"; nx: number; who: Id[] } | null;
  rev?: Revelado;
  res?: { ev: Suceso[]; over: boolean; last: boolean; rv: Revelado["rv"] | null; nx: number };
  cr?: { st: number; en: number };
  crr?: { list: [Id, number, RespuestaCrono[]][]; ev: Suceso[]; over: boolean; nx: number };
  pt?: Papa;
  hm?: { n: string; t: number };
}

/* lo que solo sabe el anfitrión (viaja aparte por si tiene que relevarlo otro) */
export interface DatosAnfitrion {
  answers: Mapa<string>;
  qs: string[];
  qi: number;
  mine: Mapa<string[]>;
  exAt: number;
  custom: string;
  open?: boolean;
  cra?: Mapa<RespuestaCrono[]>;
  pv?: Mapa<string>;
}

/* mensajes de un jugador al anfitrión: todo llega de fuera, así que se comprueba al recibirlo */
export interface Mensaje {
  t: string;
  a?: string;
  k?: string;
  w?: number;
  rj?: number;
  sg?: number;
  pv?: number;
  e?: number;
  v?: string;
  o?: Id;
  to?: Id;
  sk?: Aspecto;
  p?: Id;
  /* al entrar: clave de este navegador, su sitio y, si había partida, el papel que tenía */
  ll?: string;
  yo?: Id;
  rol?: Rol;
  /* juegos de mesa: número y dato con su propia forma, que cada juego revisa */
  n?: number;
  d?: unknown;
}

export interface Relevo {
  t0: number;
  old: Id;
  cands: Id[];
  me: number;
  next: number;
  tm: Reloj;
  cl?: boolean;
  tarda?: boolean;
  /* quien llevaba la sala se ha despedido */
  ya?: boolean;
}
/* lo que se usa de una conexión, sea directa o por el puente */
export interface Conexion {
  open: boolean;
  send(x: unknown): unknown;
  close(): void;
  on(que: "open" | "close" | "error", f: () => void): unknown;
  on(que: "data", f: (x: unknown) => void): unknown;
}
export interface Encontrada {
  t: Nivel;
  k: string;
  h?: Nivel;
}
export interface Correccion {
  t: string;
  k: string;
  sure: boolean;
}
export type Condicion = (respuesta: string) => boolean;

/* mensajes del anfitrión a los demás: estado completo, latido, reacción o lo que se teclea */
export interface MensajeAnfitrion {
  t: "st" | "hb" | "rx" | "ty" | "adios" | "otra" | "eco";
  s?: Sala;
  h?: Partial<DatosAnfitrion>;
  pr?: PrivadoRomeria | null;
  pj?: unknown;
  e?: number;
  p?: Id;
  v?: string;
}

/* un archivo de la carpeta datos/ */
export interface ArchivoDatos {
  q: string;
  t: Mapa<string>;
  c?: Mapa<Nivel>;
}

/* sonido hecho con el navegador: tono final, volumen, retraso… */
export interface OpcionesTono {
  at?: number;
  to?: number;
  type?: OscillatorType;
  g?: number;
}
export interface OpcionesRuido {
  at?: number;
  type?: BiquadFilterType;
  f?: number;
  f2?: number;
  g?: number;
}
/* un ajuste cambiado en la sala */
export interface CambioAjuste {
  k: string;
  /* cuál de los ajustes de la sala */
  s?: string;
  v?: string | number | boolean | string[];
}

/* respuesta de la API de Wikipedia */
export interface PaginaWiki {
  title: string;
  missing?: boolean;
  extract?: string;
  pageprops?: Mapa<string>;
  categories?: { title: string }[];
  pageviews?: Mapa<number | null>;
}
export interface RespuestaWiki {
  query?: {
    pages?: PaginaWiki[];
    redirects?: { from: string; to: string }[];
    normalized?: { from: string; to: string }[];
  };
}
export interface Hallazgo {
  t: Nivel;
  title: string;
  nm?: string;
  v?: number;
}
export interface Busqueda {
  said?: string;
  q: string;
  run?: string;
  msg?: string;
  form?: string;
  no?: boolean;
}

/* dibujo de los paisajes */
export type XY = number[];
export type Parada = (string | number)[];
export interface OpcionesLadera {
  seed: number;
  fill: Parada[];
  shade: string;
  light: string;
  sa?: number;
  la?: number;
  dir?: number;
  n?: number;
  wide?: number;
}
export interface OpcionesCarretera {
  seed?: number;
  wall?: string[];
  road?: string[];
  dirt?: string;
  front?: string;
  edge?: string;
  near?: string;
  back?: string;
}
