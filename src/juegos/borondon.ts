import type { Borondon, CartaIsla, Id, Mapa, Mensaje, PrivadoBorondon } from "../tipos";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { alAzar, azar, shuffle } from "../util";
import { MOTORES, base, reloj, sinReloj } from "./base";
import {
  COSTE,
  TOPE,
  DESIERTO,
  TAMANOS,
  type Tamano,
  cambios,
  caminos,
  cruces,
  cuantas,
  llega,
  pistaLarga,
  isla,
  reparteIsla,
  robables,
  valeCasa,
  valePista,
  valePueblo,
} from "./isla";

/* San Borondón: poblar la isla que aparece y desaparece */
const J = () => E.sala.jg as Borondon;
const secreto = {
  manos: {} as Mapa<number[]>,
  cartas: {} as Mapa<{ t: CartaIsla; nueva: boolean }[]>,
  mazo: [] as CartaIsla[],
};
const barajaEntera = () => {
  const b = isla(J()).baraja;
  return (Object.keys(b) as CartaIsla[]).flatMap((t) => Array(b[t]).fill(t) as CartaIsla[]);
};
const cero = () => [0, 0, 0, 0, 0];
const total = (m: number[]) => m.reduce((a, b) => a + b, 0);
export const turnoDe = (j: Borondon) => j.orden[j.turno];

/* cinco cantidades que llegan de fuera */
export function cinco(x: unknown): number[] | null {
  if (!Array.isArray(x) || x.length !== 5) return null;
  return x.every((n) => Number.isInteger(n) && n >= 0 && n <= TAMANOS.grande.hay)
    ? (x as number[]).slice()
    : null;
}
/* lo público que depende de lo secreto: cuántas tiene cada uno, nunca cuáles */
function publica() {
  const j = J();
  j.orden.forEach((id) => {
    j.nman[id] = total(secreto.manos[id]);
    j.ncar[id] = secreto.cartas[id].length;
  });
  j.quedan = secreto.mazo.length;
}
function da(id: Id, c: number[], signo = 1) {
  c.forEach((n, i) => {
    secreto.manos[id][i] += n * signo;
    J().banco[i] -= n * signo;
  });
}
const apunta = (id: Id | null, que: string, n?: number[], a?: Id) => {
  J().diario = [...J().diario, { id, que, n, a }].slice(-12);
  J().nd++;
};
/* puntos que ven todos; los tesoros se cuentan aparte porque son secretos */
export function puntos(j: Borondon, id: Id) {
  const c = cuantas(j, id);
  return c.casa + c.pueblo * 2 + (j.larga === id ? 2 : 0) + (j.vientos === id ? 2 : 0);
}
const tesoros = (id: Id) => secreto.cartas[id].filter((c) => c.t === "tesoro").length;
function miraFin() {
  const id = turnoDe(J());
  if (J().f === "fundar" || puntos(J(), id) + tesoros(id) < J().meta) return false;
  Object.assign(J(), {
    f: "fin",
    gana: id,
    oferta: undefined,
    tesoros: Object.fromEntries(J().orden.map((x) => [x, tesoros(x)])),
  });
  sinReloj();
  return true;
}
function miraLarga() {
  const j = J();
  j.orden.forEach((id) => (j.largo[id] = pistaLarga(j, id)));
  const max = Math.max(...j.orden.map((id) => j.largo[id]));
  if (max < 5) j.larga = null;
  else if (!j.larga || j.largo[j.larga] < max) {
    const top = j.orden.filter((id) => j.largo[id] === max);
    // si quien la tenía la pierde y empatan dos, no es de nadie
    j.larga = top.length === 1 ? top[0] : null;
  }
}
const tiempoTurno = () => reloj(150);

/* ---- fundar ---- */
function trasFundar() {
  const j = J(),
    n = j.orden.length;
  j.ultima = undefined;
  j.fund++;
  if (j.fund >= n * 2) {
    j.turno = 0;
    j.f = "tirar";
  } else j.turno = j.fund < n ? j.fund : 2 * n - 1 - j.fund;
  tiempoTurno();
}
function ponCasa(id: Id, v: number) {
  const j = J();
  if (j.f === "fundar") {
    if (j.ultima != null || !valeCasa(j, id, v, true)) return false;
    j.casas[v] = [id, 1];
    j.ultima = v;
    // con la segunda casa ya se cobra lo que tiene alrededor
    if (j.fund >= j.orden.length)
      isla(j).CRUCES[v].hex.forEach((h) => {
        if (j.hex[h].t === DESIERTO) return;
        const c = cero();
        c[j.hex[h].t] = 1;
        da(id, c);
      });
    return true;
  }
  if (
    j.f !== "juega" ||
    cuantas(j, id).casa >= TOPE.casa ||
    !valeCasa(j, id, v, false) ||
    !paga(id, COSTE.casa)
  )
    return false;
  j.casas[v] = [id, 1];
  apunta(id, "casa");
  miraLarga();
  return true;
}
function ponPista(id: Id, e: number) {
  const j = J();
  if (j.f === "fundar") {
    if (j.ultima == null || !valePista(j, id, e, j.ultima)) return false;
    j.pistas[e] = id;
    trasFundar();
    return true;
  }
  if (j.f !== "juega" || cuantas(j, id).pista >= TOPE.pista || !valePista(j, id, e)) return false;
  if (j.gratis > 0) j.gratis--;
  else if (!paga(id, COSTE.pista)) return false;
  j.pistas[e] = id;
  // sin sitio o sin piezas, las gratis que queden se pierden
  if (j.gratis && (cuantas(j, id).pista >= TOPE.pista || !caminos(j, (x) => valePista(j, id, x)).length))
    j.gratis = 0;
  apunta(id, "pista");
  miraLarga();
  return true;
}
function paga(id: Id, c: number[]) {
  if (!llega(secreto.manos[id], c)) return false;
  da(id, c, -1);
  return true;
}

/* ---- dados ---- */
function tira() {
  const j = J(),
    a = azar(6) + 1,
    b = azar(6) + 1;
  j.dados = [a, b];
  j.cobra = {};
  j.tiradas++;
  if (a + b === 7) {
    j.listos = [];
    j.tira = Object.fromEntries(
      j.orden.filter((id) => total(secreto.manos[id]) > 7).map((id) => [id, total(secreto.manos[id]) >> 1]),
    );
    apunta(turnoDe(j), "siete");
    if (Object.keys(j.tira).length) {
      j.f = "descarte";
      reloj(60);
    } else aCalima("juega");
    return;
  }
  produce(a + b);
  j.f = "juega";
  tiempoTurno();
}
function produce(n: number) {
  const j = J(),
    toca: Mapa<number[]> = {};
  j.hex.forEach((h, i) => {
    if (h.n !== n || i === j.calima) return;
    isla(j).HEX[i].v.forEach((v) => {
      const c = j.casas[v];
      if (c) (toca[c[0]] ??= cero())[h.t] += c[1];
    });
  });
  for (let r = 0; r < 5; r++) {
    const quienes = Object.keys(toca).filter((id) => toca[id][r]),
      piden = quienes.reduce((s, id) => s + toca[id][r], 0);
    if (piden <= j.banco[r]) continue;
    // si no hay para todos no cobra nadie, salvo que sea uno solo: se lleva lo que quede
    if (quienes.length === 1) toca[quienes[0]][r] = j.banco[r];
    else quienes.forEach((id) => (toca[id][r] = 0));
  }
  Object.entries(toca).forEach(([id, c]) => {
    if (!total(c)) return;
    da(id, c);
    j.cobra[id] = c;
  });
}

/* ---- la calima ---- */
function aCalima(vuelve: "tirar" | "juega") {
  J().f = "calima";
  J().vuelve = vuelve;
  J().tira = undefined;
  tiempoTurno();
}
function vuelveAlTurno() {
  J().f = J().vuelve || "juega";
  J().robar = undefined;
  tiempoTurno();
}
function mueveCalima(id: Id, h: number) {
  const j = J();
  if (!isla(j).HEX[h] || h === j.calima) return false;
  j.calima = h;
  const L = robables(j, id, h);
  apunta(id, "calima");
  // siempre se elige a quién, aunque solo haya uno: así se ve a quién se le roba
  if (L.length) {
    j.f = "robo";
    j.robar = L;
    tiempoTurno();
    return true;
  }
  vuelveAlTurno();
  return true;
}
function roba(id: Id, a: Id) {
  const bolsa = secreto.manos[a].flatMap((n, r) => Array(n).fill(r) as number[]);
  if (!bolsa.length) return;
  const r = alAzar(bolsa);
  secreto.manos[a][r]--;
  secreto.manos[id][r]++;
  apunta(id, "roba", undefined, a);
}
function descarta(id: Id, c: number[] | null) {
  const j = J();
  if (!j.tira?.[id] || j.listos.includes(id)) return false;
  if (!c || total(c) !== j.tira[id] || !llega(secreto.manos[id], c)) return false;
  da(id, c, -1);
  j.listos.push(id);
  if (Object.keys(j.tira).every((x) => j.listos.includes(x))) {
    j.listos = [];
    aCalima("juega");
  }
  return true;
}

/* ---- cartas ---- */
function juegaCarta(id: Id, t: CartaIsla, x: unknown) {
  const j = J(),
    i = secreto.cartas[id].findIndex((c) => c.t === t && !c.nueva);
  if (i < 0 || j.jugada || t === "tesoro") return false;
  if (j.f !== "juega" && !(j.f === "tirar" && t === "alisio")) return false;
  const c = cinco(x);
  if (t === "cosecha" && (!c || total(c) !== 2 || !llega(j.banco, c))) return false;
  if (t === "acaparar" && (!c || total(c) !== 1)) return false;
  if (t === "caminos") {
    const libres = Math.min(2, TOPE.pista - cuantas(j, id).pista);
    if (!libres || !caminos(j, (e) => valePista(j, id, e)).length) return false;
    j.gratis = libres;
  }
  secreto.cartas[id].splice(i, 1);
  j.usadas.push(t);
  j.jugada = true;
  j.oferta = undefined;
  apunta(id, t);
  if (t === "alisio") {
    j.nali[id] = (j.nali[id] || 0) + 1;
    if (j.nali[id] >= 3 && j.nali[id] > (j.vientos ? j.nali[j.vientos] : 0)) j.vientos = id;
    aCalima(j.f as "tirar" | "juega");
  }
  if (t === "cosecha") da(id, c);
  if (t === "acaparar") {
    const r = c.indexOf(1);
    j.orden.forEach((o) => {
      if (o === id) return;
      secreto.manos[id][r] += secreto.manos[o][r];
      secreto.manos[o][r] = 0;
    });
  }
  return true;
}

/* ---- intercambios ---- */
function conBanca(id: Id, x: { da?: unknown; pide?: unknown }) {
  const d = cinco(x?.da),
    p = cinco(x?.pide),
    r = cambios(J(), id);
  if (!d || !p || !total(p) || d.some((n, i) => (n && p[i]) || n % r[i])) return false;
  if (d.reduce((s, n, i) => s + n / r[i], 0) !== total(p)) return false;
  if (!llega(secreto.manos[id], d) || !llega(J().banco, p)) return false;
  da(id, d, -1);
  da(id, p);
  apunta(id, "banco", p);
  return true;
}
function ofrece(id: Id, x: { da?: unknown; pide?: unknown }) {
  const d = cinco(x?.da),
    p = cinco(x?.pide);
  // no se regalan cosas ni se cambia algo por lo mismo
  if (!d || !p || !total(d) || !total(p) || d.some((n, i) => n && p[i]) || !llega(secreto.manos[id], d))
    return false;
  J().oferta = { da: d, pide: p, si: [], no: [] };
  return true;
}
function cierra(id: Id, con: Id) {
  const o = J().oferta;
  if (!o?.si.includes(con) || !llega(secreto.manos[id], o.da) || !llega(secreto.manos[con], o.pide))
    return false;
  o.da.forEach((n, i) => {
    const s = o.pide[i] - n;
    secreto.manos[id][i] += s;
    secreto.manos[con][i] -= s;
  });
  J().oferta = undefined;
  apunta(id, "trato", undefined, con);
  return true;
}
function pasaTurno() {
  const j = J();
  secreto.cartas[turnoDe(j)].forEach((c) => (c.nueva = false));
  Object.assign(j, {
    turno: (j.turno + 1) % j.orden.length,
    f: "tirar",
    jugada: false,
    gratis: 0,
    oferta: undefined,
    cobra: {},
  });
  tiempoTurno();
}

/* lo que hace la casa cuando se acaba el tiempo o alguien se ha ido: lo justo para no parar la partida */
function porSuCuenta() {
  const j = J(),
    id = turnoDe(j);
  if (j.f === "fundar") {
    if (j.ultima == null)
      ponCasa(id, alAzar(cruces(j, (v) => valeCasa(j, id, v, true) && isla(j).CRUCES[v].hex.length > 1)));
    if (J().f === "fundar" && j.ultima != null)
      ponPista(id, alAzar(caminos(j, (e) => valePista(j, id, e, j.ultima))));
  } else if (j.f === "tirar") tira();
  else if (j.f === "descarte") Object.keys(j.tira).forEach((x) => descartaSolo(x));
  else if (j.f === "calima")
    mueveCalima(
      id,
      alAzar(
        isla(j)
          .HEX.map((_, h) => h)
          .filter((h) => h !== j.calima),
      ),
    );
  else if (j.f === "robo") {
    roba(id, alAzar(j.robar));
    vuelveAlTurno();
  } else if (j.f === "juega") pasaTurno();
}
function descartaSolo(id: Id) {
  if (J().f !== "descarte" || !J().tira[id] || J().listos.includes(id)) return;
  const bolsa = shuffle(secreto.manos[id].flatMap((n, r) => Array(n).fill(r) as number[])).slice(
      0,
      J().tira[id],
    ),
    c = cero();
  bolsa.forEach((r) => c[r]++);
  descarta(id, c);
}

MOTORES.borondon = {
  empieza() {
    const cual: Tamano = E.sala.ord.length > 4 || E.sala.set.smapa === "grande" ? "grande" : "normal",
      reparto = reparteIsla(cual),
      orden = shuffle(E.sala.ord),
      ceros = () => Object.fromEntries(orden.map((id) => [id, 0]));
    E.sala.jg = {
      ...base("fundar"),
      ...reparto,
      orden,
      turno: 0,
      fund: 0,
      meta: +E.sala.set.smeta || 10,
      calima: reparto.hex.findIndex((h) => h.t === DESIERTO),
      casas: {},
      pistas: {},
      dados: null,
      tiradas: 0,
      cobra: {},
      nman: ceros(),
      ncar: ceros(),
      nali: ceros(),
      largo: ceros(),
      larga: null,
      vientos: null,
      banco: Array(5).fill(TAMANOS[cual].hay),
      quedan: 0,
      usadas: [],
      jugada: false,
      gratis: 0,
      diario: [],
      nd: 0,
    } as Borondon;
    orden.forEach((id) => {
      secreto.manos[id] = cero();
      secreto.cartas[id] = [];
    });
    secreto.mazo = shuffle(barajaEntera());
    publica();
    tiempoTurno();
  },
  olvida() {
    secreto.manos = {};
    secreto.cartas = {};
    secreto.mazo = [];
  },
  acabada: () => J().f === "fin",
  act(id: Id, d: Mensaje) {
    const j = J(),
      mio = turnoDe(j) === id,
      n = d.v === "" || d.v == null ? -1 : Number(d.v),
      x = (d.d || {}) as { da?: unknown; pide?: unknown };
    let ok = false;
    if (d.a === "descarta" && j.f === "descarte") ok = descarta(id, cinco(d.d));
    else if (d.a === "acepta" && j.oferta && !mio && j.orden.includes(id)) {
      const o = j.oferta;
      ok = !o.si.includes(id) && llega(secreto.manos[id], o.pide);
      if (ok) {
        o.no = o.no.filter((y) => y !== id);
        o.si.push(id);
      }
    } else if (d.a === "no" && j.oferta && !mio && j.orden.includes(id)) {
      j.oferta.si = j.oferta.si.filter((y) => y !== id);
      if (!j.oferta.no.includes(id)) j.oferta.no.push(id);
      ok = true;
    } else if (mio) {
      if (d.a === "casa") ok = ponCasa(id, n);
      else if (d.a === "pista") ok = ponPista(id, n);
      else if (d.a === "tira" && j.f === "tirar") {
        tira();
        ok = true;
      } else if (d.a === "calima" && j.f === "calima") ok = mueveCalima(id, n);
      else if (d.a === "roba" && j.f === "robo" && j.robar.includes(d.to)) {
        roba(id, d.to);
        vuelveAlTurno();
        ok = true;
      } else if (d.a === "usa") ok = juegaCarta(id, d.v as CartaIsla, d.d);
      else if (j.f === "juega") {
        if (d.a === "pueblo") {
          ok = cuantas(j, id).pueblo < TOPE.pueblo && valePueblo(j, id, n) && paga(id, COSTE.pueblo);
          if (ok) {
            j.casas[n] = [id, 2];
            apunta(id, "pueblo");
          }
        } else if (d.a === "compra") {
          ok = secreto.mazo.length > 0 && paga(id, COSTE.carta);
          if (ok) {
            secreto.cartas[id].push({ t: secreto.mazo.pop(), nueva: true });
            apunta(id, "compra");
          }
        } else if (d.a === "banca") ok = conBanca(id, x);
        else if (d.a === "ofrece") ok = ofrece(id, x);
        else if (d.a === "cierra") ok = cierra(id, d.to);
        else if (d.a === "retira") {
          j.oferta = undefined;
          ok = true;
        } else if (d.a === "pasa") {
          pasaTurno();
          ok = true;
        }
      }
    }
    if (!ok) return;
    // se puede construir con la oferta en el aire; si ya no se puede pagar, se cae sola
    if (j.oferta && !llega(secreto.manos[turnoDe(j)], j.oferta.da)) j.oferta = undefined;
    miraFin();
    publica();
    emitState();
  },
  vence() {
    porSuCuenta();
    miraFin();
    publica();
  },
  sigue() {},
  pendientes() {
    const j = J();
    if (j.f === "fin") return [];
    if (j.f === "descarte") return Object.keys(j.tira).filter((id) => !j.listos.includes(id));
    return [turnoDe(j)];
  },
  sinEllos(fuera) {
    if (J().f === "descarte") fuera.forEach(descartaSolo);
    else {
      // se juega su turno entero de una vez, sin construir nada
      const t = J().turno,
        f0 = J().fund;
      for (
        let i = 0;
        i < 8 && J().turno === t && J().fund === f0 && J().f !== "descarte" && J().f !== "fin";
        i++
      )
        porSuCuenta();
    }
    miraFin();
    publica();
  },
  privado(id): PrivadoBorondon | null {
    if (!secreto.manos[id]) return null;
    return { mano: secreto.manos[id].slice(), cartas: secreto.cartas[id].map((c) => ({ ...c })) };
  },
  recupera(rec) {
    const j = J(),
      queda = j.banco.map((n) => isla(j).hay - n),
      mazo = barajaEntera();
    const quita = (t: CartaIsla) => {
      const i = mazo.indexOf(t);
      if (i >= 0) mazo.splice(i, 1);
      return i >= 0;
    };
    j.usadas.forEach(quita);
    const faltan: Id[] = [];
    j.orden.forEach((id) => {
      const p = rec.get(id) as PrivadoBorondon | null | undefined,
        m = cinco(p?.mano);
      // tiene que cuadrar con lo que ya sabían todos: cuántas cartas tenía
      if (m && total(m) === j.nman[id] && llega(queda, m)) {
        secreto.manos[id] = m;
        m.forEach((n, i) => (queda[i] -= n));
      } else faltan.push(id);
      secreto.cartas[id] = [];
      if (Array.isArray(p?.cartas) && p.cartas.length === j.ncar[id])
        p.cartas.forEach((c) => {
          if (quita(c?.t)) secreto.cartas[id].push({ t: c.t, nueva: !!c.nueva });
        });
    });
    // lo que no tiene nadie era de quien se ha ido; si faltan varios, se reparte según cuántas tenía cada uno
    const bolsa = shuffle(queda.flatMap((n, r) => Array(n).fill(r) as number[]));
    faltan.forEach((id) => {
      secreto.manos[id] = cero();
      bolsa.splice(0, j.nman[id]).forEach((r) => secreto.manos[id][r]++);
    });
    secreto.mazo = shuffle(mazo);
    j.orden.forEach((id) => {
      while (secreto.cartas[id].length < j.ncar[id] && secreto.mazo.length)
        secreto.cartas[id].push({ t: secreto.mazo.pop(), nueva: false });
    });
    publica();
    if (j.f === "descarte") reloj(60);
    else tiempoTurno();
  },
};
/* para las pruebas: comprueba que no se crea ni se pierde nada */
export const recuento = () =>
  J().banco.map((n, i) => n + J().orden.reduce((s, id) => s + secreto.manos[id][i], 0));
