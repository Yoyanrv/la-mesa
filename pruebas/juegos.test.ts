import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { E, aspectos } from "../src/estado";
import { lobbyState, syncLobby } from "../src/reglas/partida";
import { actJuego, empiezaJuego, empiezaRelevo, motor, relojJuego } from "../src/juegos/base";
import "../src/juegos/chiringuito";
import { cartel, esVerdad, valeBulo } from "../src/juegos/radio";
import { ALTO, ANCHO, cadenaDe, limpiaDibujo, pasosDe } from "../src/juegos/recado";
import "../src/juegos/silbo";
import { type AjustesNoche, cuantosTibicenas, papelesNoche } from "../src/juegos/tibicenas";
import { puntos, recuento, turnoDe } from "../src/juegos/borondon";
import {
  COSTE,
  DESIERTO,
  TAMANOS,
  isla,
  cambios,
  caminos,
  cruces,
  cuantas,
  llega,
  pistaLarga,
  reparteIsla,
  valeCasa,
  valePista,
  valePueblo,
} from "../src/juegos/isla";
import { parecidas } from "../src/juegos/texto";
import { alAzar, azar } from "../src/util";
import BULOS from "../src/datos/bulos.json";
import PALABRAS from "../src/datos/palabras.json";
import PARECIDAS from "../src/datos/parecidas.json";
import type {
  Ajustes,
  Borondon,
  PrivadoBorondon,
  PrivadoTibicenas,
  RolNoche,
  Tibicenas,
  Chiringuito,
  Conexion,
  Id,
  Juego,
  PrivadoChiringuito,
  PrivadoRadio,
  PrivadoRecado,
  PrivadoSilbo,
  Radio,
  Recado,
  Silbo,
} from "../src/tipos";

vi.mock("../src/vistas/dibujar", () => ({ render: () => {} }));

const IDS = ["ana", "leo", "eva", "dani", "nira", "yeray", "aday", "marta", "carla", "tomas"];
let enviado: Record<Id, { s: unknown; pj: unknown }[]>;
function sala(juego: Juego, n: number, set: Partial<Ajustes> = {}) {
  const ids = IDS.slice(0, n);
  enviado = {};
  E.isHost = true;
  E.myPeer = ids[0];
  E.names = Object.fromEntries(ids.map((id) => [id, id]));
  E.conns = new Map(
    ids.slice(1).map((id) => {
      enviado[id] = [];
      return [
        id,
        {
          open: true,
          send: (m: { s: unknown; pj: unknown }) => enviado[id].push(structuredClone(m)),
        } as unknown as Conexion,
      ];
    }),
  );
  ids.forEach((id, c) => (aspectos[id] = { c, a: "" }));
  E.sala = lobbyState();
  E.sala.juego = juego;
  Object.assign(E.sala.set, set);
  syncLobby();
  empiezaJuego();
  return ids;
}
const hace = (id: Id, a: string, x: object = {}) => actJuego(id, { t: "jg", a, ...x });
const priv = <T>(id: Id) => motor().privado(id) as T;
const tarde = (s: number) => {
  vi.setSystemTime(Date.now() + s * 1000);
  relojJuego(Date.now());
};
const publico = () => Object.values(enviado).flatMap((L) => L.map((m) => JSON.stringify(m.s)));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  E.sala = null;
  E.isHost = false;
  vi.useRealTimers();
});

describe("azar", () => {
  it("reparte por igual y nunca se sale", () => {
    const n = Array(7).fill(0);
    for (let i = 0; i < 14000; i++) n[azar(7)]++;
    expect(n.reduce((a, b) => a + b)).toBe(14000);
    for (const x of n) expect(Math.abs(x - 2000)).toBeLessThan(300);
  });
});

describe("contenidos", () => {
  it("cada dato tiene un hueco, y sus bulos de la casa no son verdad ni se repiten", () => {
    for (const b of BULOS) {
      expect(b.q.split("____")).toHaveLength(2);
      expect(b.m.length).toBeGreaterThanOrEqual(4);
      b.m.forEach((m, i) => {
        expect(esVerdad(b, m), `${b.q} ${m}`).toBe(false);
        b.m.slice(i + 1).forEach((x) => expect(parecidas(m, x), `${m} ${x}`).toBe(false));
        expect(valeBulo(b.p, m)).toBe(m);
      });
      expect(valeBulo(b.p, b.v)).toBe(b.v);
    }
    expect(new Set(BULOS.map((b) => b.q)).size).toBe(BULOS.length);
  });
  it("no hay palabras repetidas", () => {
    const L = Object.values(PALABRAS).flat();
    expect(new Set(L).size).toBe(L.length);
  });
  it("cada palabra tiene dos parecidas que no la cantan", () => {
    const M = PARECIDAS as Record<string, string[]>;
    expect(Object.keys(M).sort((a, b) => a.localeCompare(b))).toEqual(
      Object.values(PALABRAS)
        .flat()
        .sort((a, b) => a.localeCompare(b)),
    );
    for (const [pal, L] of Object.entries(M)) {
      expect(new Set(L).size).toBe(2);
      for (const x of L) expect(parecidas(x, pal)).toBe(false);
    }
  });
  it("compara sin tildes, artículos, plurales ni una errata", () => {
    expect(parecidas("los Unicornios", "unicornio")).toBe(true);
    expect(parecidas("unicronio", "unicornio")).toBe(true);
    expect(parecidas("gato", "pato")).toBe(false);
    expect(parecidas("", "gato")).toBe(false);
  });
});

describe("El Chiringuito", () => {
  const j = () => E.sala.jg as Chiringuito;
  const P = (id: Id) => priv<PrivadoChiringuito>(id);
  function hastaVoto(ids: Id[]) {
    ids.forEach((id) => hace(id, "visto"));
    while (j().f === "pistas") hace(j().orden[j().turno % ids.length], "pista", { v: "algo" });
  }
  it("la palabra solo le llega a quien la puede saber", () => {
    const ids = sala("chiringuito", 5),
      imp = ids.filter((id) => P(id).imp),
      pal = P(ids.find((id) => !P(id).imp)).pal;
    expect(imp).toHaveLength(1);
    hastaVoto(ids);
    expect(j().f).toBe("voto");
    hace(ids[0], "voto", { to: ids[1] });
    for (const s of publico()) {
      expect(s).not.toContain(`"${pal}"`);
      expect(s).not.toContain('"imp":[');
      expect(s).not.toContain('"votos":');
    }
    for (const m of enviado[imp[0]] || []) expect(JSON.stringify(m.pj)).not.toContain(`"${pal}"`);
  });
  it("el impostor ve una palabra parecida, y nadie más sabe cuál", () => {
    const ids = sala("chiringuito", 5),
      imp = ids.find((id) => P(id).imp),
      otro = ids.find((id) => id !== imp),
      { pal } = P(otro),
      { pista } = P(imp);
    expect((PARECIDAS as Record<string, string[]>)[pal]).toContain(pista);
    expect(P(imp)).toMatchObject({ pal: null, cat: null });
    ids.filter((id) => id !== imp).forEach((id) => expect(P(id).pista).toBeNull());
    hastaVoto(ids);
    for (const s of publico()) expect(s).not.toContain(`"${pista}"`);
    ids.forEach((id) => hace(id, "voto", { to: id === imp ? otro : imp }));
    hace(imp, "adivina", { v: pista });
    expect(j()).toMatchObject({ f: "res", gana: "mesa", pista });
  });
  it("si no debe saber la categoría, tampoco le llega", () => {
    const ids = sala("chiringuito", 4, { ipista: "no" });
    for (const id of ids) expect(P(id).cat === null).toBe(P(id).imp);
  });
  it("hay dos impostores solo a partir de seis, y se conocen", () => {
    expect(sala("chiringuito", 5, { imp: "2" }).filter((id) => P(id).imp)).toHaveLength(1);
    const ids = sala("chiringuito", 6, { imp: "2" }),
      imp = ids.filter((id) => P(id).imp);
    expect(imp).toHaveLength(2);
    expect(P(imp[0]).comp).toEqual([imp[1]]);
  });
  it.each([
    [true, "impostor"],
    [false, "mesa"],
  ])("pillado: si adivina la palabra (%s) gana: %s", (sabe, gana) => {
    const ids = sala("chiringuito", 4),
      imp = ids.find((id) => P(id).imp),
      otro = ids.find((id) => id !== imp),
      pal = P(otro).pal;
    hastaVoto(ids);
    ids.forEach((id) => hace(id, "voto", { to: id === imp ? otro : imp }));
    expect(j()).toMatchObject({ f: "adivina", caz: imp });
    expect(publico().at(-1)).not.toContain(`"${pal}"`);
    hace(otro, "adivina", { v: pal }); // solo puede el impostor
    expect(j().f).toBe("adivina");
    hace(imp, "adivina", { v: sabe ? pal.toUpperCase() : "ni idea" });
    expect(j()).toMatchObject({ f: "res", gana });
    expect(j().pts[otro]).toBe(sabe ? 1 : 2);
    expect(j().pts[imp] || 0).toBe(sabe ? 1 : 0);
  });
  it("con empate no se acusa a nadie", () => {
    const ids = sala("chiringuito", 4);
    hastaVoto(ids);
    ids.forEach((id, i) => hace(id, "voto", { to: ids[(i + 1) % 4] }));
    expect(j()).toMatchObject({ f: "res", caz: null, gana: "impostor" });
  });
});

describe("Radio Macuto", () => {
  const j = () => E.sala.jg as Radio;
  const bulo = () => BULOS.find((b) => b.q === j().q);
  /* una mentira distinta para cada uno, del tipo que se pida */
  const falso = (id: Id) =>
    j().pide.startsWith("un año") || j().pide === "un número"
      ? String(1111 + E.sala.ord.indexOf(id))
      : "zz" + id;
  it("en la votación no se distingue cómo está escrita cada una", () => {
    expect(["las patas", "PATAS.", "Patas"].map(cartel)).toEqual(["PATAS", "PATAS", "PATAS"]);
    expect(cartel("un camión pequeño")).toBe("CAMION PEQUENO".replace("NO", "ÑO"));
    expect(cartel("Mr. Potato")).toBe("MR POTATO");
    expect(cartel("Los Ángeles")).toBe("ANGELES");
  });
  it("si se pide un año o un número, solo valen cifras", () => {
    expect(valeBulo("un año", "1.950")).toBe("1950");
    expect(["hace mucho", "95", "3000"].map((x) => valeBulo("un año", x))).toEqual(["", "", ""]);
    expect(valeBulo("un número", "tres")).toBe("");
    expect(valeBulo("un animal", "...")).toBe("");
  });
  it("no se puede escribir la verdad, ni se cuenta cuál es", () => {
    const ids = sala("radio", 3);
    hace("leo", "bulo", { v: bulo().v });
    expect(priv<PrivadoRadio>("leo")).toMatchObject({ mia: null, aviso: true });
    expect(j().listos).toEqual([]);
    ids.forEach((id) => hace(id, "bulo", { v: falso(id) }));
    expect(j().f).toBe("vota");
    expect(j().ops).toHaveLength(5);
    expect(j().ops).toContain(cartel(bulo().v));
    // las opciones viajan sin decir cuál es buena ni de quién son
    for (const s of publico()) expect(s).not.toMatch(/"v":true|"de":\[/);
  });
  it("puntúa acertar y colar bulos, y nadie vota el suyo", () => {
    const ids = sala("radio", 3);
    ids.forEach((id) => hace(id, "bulo", { v: falso(id) }));
    const op = (t: string) => ({ v: String(j().ops.indexOf(t)) });
    hace("ana", "voto", op(cartel(falso("ana"))));
    expect(j().listos).toEqual([]);
    hace("ana", "voto", op(cartel(bulo().v)));
    hace("leo", "voto", op(cartel(falso("ana"))));
    hace("eva", "voto", op(cartel(falso("ana"))));
    expect(j().f).toBe("res");
    expect(j().pts).toEqual({ ana: 4, leo: 0, eva: 0 });
  });
  it("quien no llega a tiempo no bloquea la partida", () => {
    sala("radio", 3);
    hace("ana", "bulo", { v: falso("ana") });
    tarde(80);
    expect(j().f).toBe("vota");
    expect(j().ops).toHaveLength(5);
    tarde(60);
    expect(j().f).toBe("res");
  });
  it("sin límite de tiempo, espera", () => {
    sala("radio", 3, { jt: "no" });
    tarde(9999);
    expect(j().f).toBe("escribe");
  });
});

describe("El Recado", () => {
  const j = () => E.sala.jg as Recado;
  const linea = [{ c: 0, g: 1, p: [1, 2, 30, 40] }];
  const manda = (id: Id) =>
    hace(id, "pag", { v: String(j().p), d: { k: j().tipo, v: j().tipo === "t" ? `${id} ${j().p}` : linea } });
  it("nadie toca dos veces el mismo recado y siempre se acaba en frase", () => {
    for (let n = 3; n <= 10; n++) {
      const P = pasosDe(n);
      expect(P % 2).toBe(1);
      for (let i = 0; i < n; i++)
        expect(new Set(Array.from({ length: P }, (_, p) => cadenaDe(i, p, n))).size).toBe(P);
    }
  });
  it("cada uno recibe solo la página anterior del recado que le toca", () => {
    const ids = sala("recado", 5);
    ids.forEach(manda);
    expect(j()).toMatchObject({ f: "paso", p: 1, tipo: "d" });
    const vistos = ids.map((id) => priv<PrivadoRecado>(id).prev);
    expect(new Set(vistos.map((x) => x.v)).size).toBe(5);
    ids.forEach((id, i) => expect(vistos[i].id).not.toBe(id));
    for (const s of publico()) expect(s).not.toMatch(/ana 0|leo 0/);
    while (j().f === "paso") ids.forEach(manda);
    expect(j().pags).toHaveLength(1);
    for (let i = 0; i < 5 * 5; i++) motor().sigue();
    expect(j().f).toBe("fin");
  });
  it("si a alguien no le da tiempo, su hoja sale en blanco y el álbum llega al final", () => {
    sala("recado", 3);
    for (let k = 0; k < 3; k++) {
      manda("ana");
      tarde(120);
    }
    expect(j().f).toBe("album");
    for (let i = 0; i < 9; i++) {
      expect(j().pags.at(-1)).not.toBeUndefined();
      motor().sigue();
    }
    expect(j().f).toBe("fin");
  });
  it("de un dibujo solo se aceptan números dentro del papel", () => {
    const malo = [
      { c: 99, g: -3, p: [-50, 9999, "<img onerror=1>", null, 5] },
      { c: "x", g: 2, p: "no" },
      null,
      { c: 1, g: 1, p: Array(9000).fill(3) },
    ];
    const L = limpiaDibujo(malo);
    expect(L[0]).toEqual({ c: 9, g: 0, p: [0, ALTO, 0, 0] });
    expect(L).toHaveLength(2);
    expect(L[1].p).toHaveLength(4000);
    expect(L.flatMap((t) => t.p).every((n) => Number.isInteger(n) && n >= 0 && n <= ANCHO)).toBe(true);
    expect(limpiaDibujo("hola")).toEqual([]);
  });
  it("si se va quien lleva la sala, los recados se rehacen con lo que guarda cada móvil", () => {
    const ids = sala("recado", 5),
      mem: Record<Id, [number, number, unknown][]> = Object.fromEntries(
        ids.map((id): [Id, never[]] => [id, []]),
      );
    const apunta = () =>
      ids.forEach((id) => {
        const p = priv<PrivadoRecado>(id);
        if (p.prev) mem[id].push([p.c, p.p - 1, p.prev]);
        mem[id].push([p.c, p.p, { k: j().tipo, id, v: j().tipo === "t" ? `${id} ${j().p}` : linea }]);
      });
    for (let k = 0; k < 2; k++) {
      apunta();
      ids.forEach(manda);
    }
    const antes = ids.map((id) => JSON.stringify(priv(id)));
    E.sala.pl.ana.off = true;
    E.myPeer = "leo";
    // en este paso los demás ya habían recibido la página anterior
    ids.forEach((id) => {
      const p = priv<PrivadoRecado>(id);
      mem[id].push([p.c, p.p - 1, p.prev]);
    });
    empiezaRelevo(mem.leo);
    ["eva", "dani", "nira"].forEach((id) => hace(id, "rec", { d: mem[id] }));
    expect(j()).toMatchObject({ f: "paso", p: 2 });
    ids.slice(1).forEach((id) => expect(JSON.stringify(priv(id))).toBe(antes[ids.indexOf(id)]));
  });
});

describe("El Silbo", () => {
  const j = () => E.sala.jg as Silbo;
  const clave = () => priv<PrivadoSilbo>(j().sil[0]).clave;
  const toca = (i: number) => {
    const id = E.sala.ord.find((x) => j().tm[x] === j().turno && !j().sil.includes(x));
    hace(id, "toca", { v: String(i) });
    hace(id, "toca", { v: String(i) });
  };
  const silba = (n = 2) => hace(j().sil[j().turno], "pista", { v: "zzz", n });
  const de = (t: number) => clave().flatMap((k, i) => (k === t && j().ver[i] == null ? [i] : []));
  it("solo quienes silban conocen la clave", () => {
    const ids = sala("silbo", 6);
    motor().sigue();
    expect(new Set(ids.filter((id) => priv(id)))).toEqual(new Set(j().sil));
    expect([0, 1, 2, 3].map((k) => clave().filter((x) => x === k).length).slice(2)).toEqual([7, 1]);
    expect(clave().filter((x) => x === j().turno)).toHaveLength(9);
    E.sala.now = 1;
    silba();
    for (const s of publico()) expect(s).not.toContain('"clave"');
  });
  it("no empieza si un bando tiene menos de dos", () => {
    const ids = sala("silbo", 4);
    hace(
      ids.find((id) => j().tm[id] === 0),
      "bando",
    );
    motor().sigue();
    expect(j().f).toBe("equipos");
  });
  it("no vale una pista del tablero ni de dos palabras", () => {
    sala("silbo", 4);
    motor().sigue();
    const s = j().sil[j().turno];
    hace(s, "pista", { v: j().pal[0].toUpperCase(), n: 1 });
    hace(s, "pista", { v: "dos palabras", n: 1 });
    expect(j().f).toBe("pista");
  });
  it("se puede destapar una más de las dichas; fallar pasa el turno", () => {
    sala("silbo", 4);
    motor().sigue();
    const t = j().turno;
    silba(2);
    de(t)
      .slice(0, 3)
      .forEach((i) => toca(i));
    expect(j()).toMatchObject({ f: "pista", turno: 1 - t });
    expect(j().quedan[t]).toBe(6);
    silba(1);
    toca(de(2)[0]);
    expect(j()).toMatchObject({ f: "pista", turno: t });
  });
  it("quien destapa el barranco pierde", () => {
    sala("silbo", 4);
    motor().sigue();
    const t = j().turno;
    silba();
    toca(de(3)[0]);
    expect(j()).toMatchObject({ f: "fin", gana: 1 - t, motivo: "barranco" });
  });
  it("tras un relevo, la clave la devuelve quien silbaba; una inventada no cuela", () => {
    const ids = sala("silbo", 4);
    motor().sigue();
    const buena = clave().slice(),
      [a, b] = j().sil,
      t = j().turno;
    silba();
    toca(de(t)[0]);
    E.sala.pl[a].off = true;
    E.myPeer = b;
    empiezaRelevo({ clave: Array(25).fill(1 - t) });
    ids.filter((id) => id !== a && id !== b).forEach((id) => hace(id, "rec", { d: { clave: buena } }));
    expect(j().f).toBe("toca");
    expect(priv<PrivadoSilbo>(b).clave).toEqual(buena);
  });
});

describe("Tibicenas", () => {
  const DE_SERIE = { tzah: "si", tsan: "si", tcab: "si" } as const;
  const j = () => E.sala.jg as Tibicenas;
  const P = (id: Id) => priv<PrivadoTibicenas>(id);
  const con = (rol: RolNoche) => E.sala.ord.filter((id) => P(id).rol === rol);
  function empieza(n: number, set: Partial<Ajustes> = {}) {
    const ids = sala("tibicenas", n, { tcal: "no", ...set });
    ids.forEach((id) => hace(id, "visto"));
    expect(j().f).toBe("noche");
    return ids;
  }
  /* todos tocan a alguien; los tibicenas, a la presa */
  function noche(presa: Id, cura?: Id) {
    for (const id of j().vivos.slice()) {
      const r = P(id).rol,
        otro = j().vivos.find((x) => x !== id && P(x).rol !== "tibicena");
      hace(id, "noche", {
        to:
          r === "tibicena"
            ? presa
            : r === "santiguadora"
              ? cura || (P(id).ultima === id ? con("tibicena")[0] : id)
              : otro,
      });
    }
  }
  const votan = (to: Id | "") =>
    j()
      .vivos.slice()
      .forEach((id) => hace(id, "voto", { to: to === id ? "" : to }));
  const pasa = () => tarde(10);

  it("salen los papeles que tocan", () => {
    for (let n = 5; n <= 10; n++) {
      const L = papelesNoche(n, DE_SERIE);
      expect(L).toHaveLength(n);
      expect(L.filter((x) => x === "tibicena")).toHaveLength(cuantosTibicenas(n));
      expect(cuantosTibicenas(n) * 2).toBeLessThan(n);
    }
  });
  it("a nadie le llega nada de los demás", () => {
    empieza(8);
    const [a, b] = con("tibicena"),
      z = con("zahori")[0];
    expect(P(a).manada).toEqual([b]);
    hace(z, "noche", { to: a });
    hace(a, "noche", { to: z });
    expect(P(z).vistos).toEqual([[a, true]]);
    expect(P(b).ellos[a]).toBe(z);
    for (const id of E.sala.ord) {
      const p = P(id);
      if (p.rol !== "tibicena") expect([p.manada, p.ellos]).toEqual([[], {}]);
      if (id !== z) expect(p.vistos).toEqual([]);
      expect(p.todos).toBeNull();
    }
    for (const s of publico()) {
      const jg = JSON.parse(s).jg;
      delete jg.papeles;
      expect(JSON.stringify(jg)).not.toMatch(/tibicena|zahori|santiguadora|cabrero|vistos|elige/);
    }
  });
  it("la lista pública de papeles va siempre en el mismo orden", () => {
    empieza(7);
    expect(j().papeles).toEqual(papelesNoche(7, DE_SERIE));
  });
  it("quien atacan se va, y desde fuera lo ve todo", () => {
    empieza(6, { tcab: "no" });
    const v = con("vecino")[0];
    noche(v);
    expect(j()).toMatchObject({ f: "amanecer", ult: { ids: [v], como: "noche" } });
    expect(P(v).todos[con("tibicena")[0]]).toBe("tibicena");
    pasa();
    expect(j().f).toBe("dia");
    hace(v, "voto", { to: con("zahori")[0] });
    expect(j().listos).toEqual([]);
  });
  it("la Santiguadora salva, pero no dos noches seguidas a la misma persona", () => {
    empieza(7, { tcab: "no" });
    const v = con("vecino")[0],
      s = con("santiguadora")[0];
    noche(v, v);
    expect(j().ult.ids).toEqual([]);
    expect(j().vivos).toHaveLength(7);
    pasa();
    motor().sigue();
    votan("");
    expect(j()).toMatchObject({ f: "recuento", ult: { ids: [] } });
    pasa();
    expect(j()).toMatchObject({ f: "noche", n: 2 });
    hace(s, "noche", { to: v });
    expect(P(s).elige).toBeNull();
  });
  it("los tibicenas tienen que coincidir, y pueden cambiar hasta entonces", () => {
    empieza(8);
    const [a, b] = con("tibicena"),
      [x, y] = con("vecino");
    j().vivos.forEach((id) => {
      if (P(id).rol !== "tibicena") hace(id, "noche", { to: id === x ? y : x });
    });
    hace(a, "noche", { to: x });
    hace(b, "noche", { to: y });
    expect(j().f).toBe("noche");
    hace(b, "noche", { to: a });
    expect(P(b).elige).toBe(y);
    hace(b, "noche", { to: x });
    expect(j().f).toBe("amanecer");
  });
  it("la primera noche tranquila no cae nadie", () => {
    empieza(7, { tcal: "si" });
    noche(con("vecino")[0]);
    expect(j()).toMatchObject({ f: "amanecer", ult: { ids: [] } });
    expect(j().vivos).toHaveLength(7);
  });
  it("el Cabrero se lleva a alguien por delante", () => {
    empieza(7);
    const c = con("cabrero")[0],
      [t] = con("tibicena");
    noche(c);
    pasa();
    expect(j().f).toBe("cabrero");
    expect(P(c).todos).toBeNull(); // aún no puede saber quién es quién
    hace(t, "lleva", { to: con("vecino")[0] }); // solo elige el Cabrero
    expect(j().f).toBe("cabrero");
    hace(c, "lleva", { to: t });
    expect(j()).toMatchObject({ f: "disparo", ult: { ids: [t], como: "cabrero" } });
    pasa();
    expect(j().f).toBe("dia");
  });
  it("gana el pueblo al echar al último, y los tibicenas al igualarse", () => {
    empieza(5, { tcab: "no" });
    noche(con("vecino")[0]);
    pasa();
    motor().sigue();
    votan(con("tibicena")[0]);
    pasa();
    expect(j()).toMatchObject({ f: "fin", gana: "pueblo" });
    empieza(5, { tcab: "no" });
    noche(con("vecino")[0]);
    pasa();
    motor().sigue();
    votan(con("zahori")[0]);
    pasa();
    noche(con("vecino").find((x) => j().vivos.includes(x)));
    pasa();
    expect(j()).toMatchObject({ f: "fin", gana: "tibicenas" });
  });
  it("se eligen los personajes y cuántos tibicenas, sin pasarse", () => {
    const cuenta = (n: number, s: AjustesNoche) => {
      const c: Record<string, number> = {};
      papelesNoche(n, s).forEach((x) => (c[x] = (c[x] || 0) + 1));
      return c;
    };
    expect(cuenta(6, {})).toEqual({ tibicena: 1, vecino: 5 });
    expect(cuenta(8, { tyer: "si", tgua: "si", tcom: "si", tnum: 3 })).toEqual({
      tibicena: 3,
      yerbera: 1,
      guanarteme: 1,
      comadre: 2,
      vecino: 1,
    });
    expect(cuenta(5, { tnum: 3 }).tibicena).toBe(2);
    // si no caben todos, entran por orden y nadie se queda sin papel
    const todos = { ...DE_SERIE, tyer: "si", tgua: "si", tcom: "si" } as const;
    for (let n = 5; n <= 10; n++) expect(papelesNoche(n, todos)).toHaveLength(n);
    expect(cuenta(5, todos)).toEqual({ tibicena: 1, zahori: 1, santiguadora: 1, cabrero: 1, yerbera: 1 });
  });
  it("la Yerbera gasta su hierba una vez, y pueden irse dos la misma noche", () => {
    empieza(8, { tcab: "no", tyer: "si" });
    const y = con("yerbera")[0],
      [v, w] = con("vecino");
    j().vivos.forEach((id) => {
      if (![y, ...con("tibicena")].includes(id))
        hace(id, "noche", { to: con("santiguadora")[0] === id ? id : y });
    });
    con("tibicena").forEach((id) => hace(id, "noche", { to: v }));
    expect(j().f).toBe("noche");
    hace(y, "noche", { to: w });
    expect(j().f).toBe("amanecer");
    expect(j().ult.ids.sort((a, b) => a.localeCompare(b))).toEqual([v, w].sort((a, b) => a.localeCompare(b)));
    expect(P(y).gastada).toBe(true);
    pasa();
    motor().sigue();
    votan("");
    pasa();
    expect(j()).toMatchObject({ f: "noche", n: 2 });
    const antes = j().vivos.length;
    j()
      .vivos.slice()
      .forEach((id) => {
        const x = P(id);
        if (x.rol === "yerbera") hace(id, "noche", { to: con("zahori")[0] });
        else if (x.rol === "tibicena") hace(id, "noche", { to: y });
        else hace(id, "noche", { to: y });
      });
    // la hierba ya no vale y la Santiguadora ha protegido a la Yerbera
    expect(j()).toMatchObject({ f: "amanecer", ult: { ids: [] } });
    expect(j().vivos).toHaveLength(antes);
  });
  it("la Yerbera puede guardarse la hierba", () => {
    empieza(6, { tcab: "no", tyer: "si" });
    const y = con("yerbera")[0];
    hace(y, "noche", { to: "" });
    expect(P(y)).toMatchObject({ elige: "", gastada: false });
    hace(con("zahori")[0], "noche", { to: "" });
    expect(P(con("zahori")[0]).elige).toBeNull();
  });
  it("el voto del Guanarteme vale doble y las Comadres se conocen", () => {
    empieza(8, { tgua: "si", tcom: "si", tcab: "no", tzah: "no" });
    const [a, b] = con("comadre"),
      g = con("guanarteme")[0],
      v = con("vecino")[0];
    expect(P(a).manada).toEqual([b]);
    expect(P(g).manada).toEqual([]);
    noche(v, v);
    pasa();
    motor().sigue();
    // dos votos contra a, y uno que vale doble y otro suelto contra b
    const otros = j().vivos.filter((x) => ![a, b, g].includes(x));
    hace(g, "voto", { to: b });
    hace(otros[0], "voto", { to: b });
    hace(otros[1], "voto", { to: a });
    hace(otros[2], "voto", { to: a });
    [a, b, ...otros.slice(3)].forEach((id) => hace(id, "voto", { to: "" }));
    expect(j().cuenta[b]).toBe(3);
    expect(j().ult.ids).toEqual(j().cuenta[""] > 3 ? [] : j().cuenta[""] === 3 ? [] : [b]);
    expect(publico().at(-1)).not.toMatch(/guanarteme":/);
  });
  it("si no se enseña el papel, tampoco viaja", () => {
    empieza(6, { tcab: "no", tver: "no" });
    noche(con("vecino")[0]);
    expect(j().fuera[0].rol).toBeNull();
  });
  it("tras un relevo cada uno conserva su papel y el que falta se deduce", () => {
    const ids = empieza(7),
      antes = Object.fromEntries(ids.map((id) => [id, structuredClone(P(id))]));
    E.sala.pl.ana.off = true;
    E.myPeer = "leo";
    empiezaRelevo(antes.leo);
    ids.slice(2).forEach((id) => hace(id, "rec", { d: antes[id] }));
    expect(j().f).toBe("noche");
    ids.forEach((id) => expect(P(id).rol).toBe(antes[id].rol));
  });
});

describe("San Borondón", () => {
  const j = () => E.sala.jg as Borondon;
  const P = (id: Id) => priv<PrivadoBorondon>(id);
  const yo = () => turnoDe(j());
  const suma5 = (m: number[]) => m.reduce((a, b) => a + b, 0);
  const uno = (r: number, n = 1) => [0, 0, 0, 0, 0].map((_, i) => (i === r ? n : 0));
  function funda() {
    while (j().f === "fundar") {
      const id = yo();
      if (j().ultima == null)
        hace(id, "casa", { v: String(alAzar(cruces(j(), (v) => valeCasa(j(), id, v, true)))) });
      else hace(id, "pista", { v: String(alAzar(caminos(j(), (e) => valePista(j(), id, e, j().ultima)))) });
    }
  }
  /* un jugador de prueba: hace algo legal al azar y, cuando no puede, pasa */
  function mueve() {
    const s = j(),
      id = yo(),
      m = P(id).mano;
    if (s.f === "tirar") return hace(id, "tira");
    if (s.f === "descarte") {
      for (const x of Object.keys(s.tira)) {
        if (j().f !== "descarte" || j().listos.includes(x)) continue;
        const c = [0, 0, 0, 0, 0],
          mm = P(x).mano;
        while (suma5(c) < s.tira[x]) {
          const r = azar(5);
          if (c[r] < mm[r]) c[r]++;
        }
        hace(x, "descarta", { d: c });
      }
      return;
    }
    if (s.f === "calima")
      return hace(id, "calima", { v: String((s.calima + 1 + azar(s.hex.length - 1)) % s.hex.length) });
    if (s.f === "robo") return hace(id, "roba", { to: alAzar(s.robar) });
    const hay = cuantas(s, id),
      pu = hay.pueblo < 4 ? cruces(j(), (v) => valePueblo(s, id, v)) : [],
      ca = hay.casa < 5 ? cruces(j(), (v) => valeCasa(s, id, v, false)) : [],
      pi = hay.pista < 15 ? caminos(j(), (e) => valePista(s, id, e)) : [],
      carta = P(id).cartas.find((c) => !c.nueva && c.t !== "tesoro");
    if (carta && !s.jugada) {
      const d = carta.t === "cosecha" ? uno(azar(5), 2) : uno(azar(5));
      hace(id, "usa", { v: carta.t, d });
      if (j().jugada) return;
    }
    if (s.gratis && pi.length) return hace(id, "pista", { v: String(alAzar(pi)) });
    if (pu.length && llega(m, COSTE.pueblo)) return hace(id, "pueblo", { v: String(pu[0]) });
    if (ca.length && llega(m, COSTE.casa)) return hace(id, "casa", { v: String(alAzar(ca)) });
    if (llega(m, COSTE.carta) && s.quedan && azar(2)) return hace(id, "compra");
    if (pi.length && !ca.length && llega(m, COSTE.pista)) return hace(id, "pista", { v: String(alAzar(pi)) });
    const k = cambios(s, id),
      sobra = m.findIndex((n, r) => n >= k[r] + 1),
      falta = m.indexOf(0);
    if (sobra >= 0 && falta >= 0)
      return hace(id, "banca", { d: { da: uno(sobra, k[sobra]), pide: uno(falta) } });
    hace(id, "pasa");
  }

  it("las dos islas tienen la forma que deben", () => {
    const mide = (t: "normal" | "grande") => {
      const { HEX, CRUCES, CAMINOS } = TAMANOS[t];
      return [HEX.length, CRUCES.length, CAMINOS.length, CAMINOS.filter((c) => c.hex.length === 1).length];
    };
    expect(mide("normal")).toEqual([19, 54, 72, 30]);
    // en un mapa sin agujeros, cruces − caminos + terrenos = 1
    const [h, v, e] = mide("grande");
    expect(h).toBe(30);
    expect(v - e + h).toBe(1);
    for (const t of ["normal", "grande"] as const) {
      const g = TAMANOS[t];
      expect(g.terrenos.reduce((a, b) => a + b, 0)).toBe(g.HEX.length);
      expect(g.numeros.length).toBe(g.HEX.length - g.terrenos[DESIERTO]);
      g.CRUCES.forEach((c) => {
        expect(c.vec.length).toBe(c.cam.length);
        expect(c.vec.length).toBeGreaterThanOrEqual(2);
      });
      for (let i = 0; i < 40; i++) {
        const s = reparteIsla(t);
        expect(isla(s)).toBe(g);
        expect(s.hex.filter((x) => x.t === DESIERTO && x.n === 0)).toHaveLength(g.terrenos[DESIERTO]);
        const muelles = s.puertos.flatMap((p) => [g.CAMINOS[p.e].a, g.CAMINOS[p.e].b]);
        expect(new Set(muelles).size).toBe(g.puertos.length * 2);
        g.CAMINOS.forEach((c) => {
          expect(c.hex.filter((x) => [6, 8].includes(s.hex[x].n)).length).toBeLessThan(2);
        });
      }
    }
  });
  it("con 5 o 6 el mapa es el grande, y con menos se puede elegir", () => {
    const mapa = (n: number, set: Partial<Ajustes> = {}) => {
      sala("borondon", n, set);
      return [j().hex.length, j().banco[0], j().quedan];
    };
    expect(mapa(4)).toEqual([19, 19, 25]);
    expect(mapa(3, { smapa: "grande" })).toEqual([30, 24, 34]);
    expect(mapa(5)).toEqual([30, 24, 34]);
    expect(mapa(6)).toEqual([30, 24, 34]);
  });
  it("al fundar va y vuelve, y la segunda casa cobra", () => {
    const ids = sala("borondon", 3),
      orden: Id[] = [];
    while (j().f === "fundar") {
      const id = yo();
      orden.push(id);
      const v = alAzar(cruces(j(), (x) => valeCasa(j(), id, x, true)));
      hace(
        ids.find((x) => x !== id),
        "casa",
        { v: String(v) },
      ); // no es su turno
      expect(j().casas[v]).toBeUndefined();
      hace(id, "casa", { v: String(v) });
      hace(id, "casa", { v: String(alAzar(cruces(j(), (x) => valeCasa(j(), id, x, true)))) }); // toca pista
      hace(id, "pista", { v: String(alAzar(caminos(j(), (e) => valePista(j(), id, e, v)))) });
    }
    const [a, b, c] = j().orden;
    expect(orden).toEqual([a, b, c, c, b, a]);
    expect(Object.keys(j().casas)).toHaveLength(6);
    expect(j().f).toBe("tirar");
    expect(suma5(ids.map((id) => suma5(P(id).mano)))).toBe(suma5(j().banco.map((n) => isla(j()).hay - n)));
  });
  it("las partidas enteras acaban, no se crea ni se pierde nada y no se filtra ninguna mano", () => {
    for (let k = 0; k < 10; k++) {
      sala("borondon", 2 + (k % 5), { jt: "no" });
      funda();
      let n = 0;
      while (j().f !== "fin" && n++ < 9000) {
        mueve();
        expect(recuento()).toEqual(Array(5).fill(isla(j()).hay));
        j().orden.forEach((id) => {
          expect(P(id).mano.every((x) => x >= 0)).toBe(true);
          expect(j().nman[id]).toBe(suma5(P(id).mano));
        });
      }
      expect(j().f).toBe("fin");
      expect(puntos(j(), j().gana) + j().tesoros[j().gana]).toBeGreaterThanOrEqual(10);
      expect(publico().some((s) => /"mano"|"cartas"|"mazo"/.test(s))).toBe(false);
    }
  }, 60000);
  it("no deja construir sin pagar ni pegado a otra casa", () => {
    sala("borondon", 2, { jt: "no" });
    funda();
    const id = yo();
    j().f = "juega";
    hace(id, "pueblo", { v: Object.keys(j().casas).find((v) => j().casas[+v][0] === id) });
    expect(Object.values(j().casas).every((c) => c[1] === 1)).toBe(true);
    const v = +Object.keys(j().casas)[0];
    isla(j()).CRUCES[v].vec.forEach((x) => expect(valeCasa(j(), id, x, true)).toBe(false));
  });
  it("una oferta solo se cierra con quien la acepta y puede pagarla", () => {
    sala("borondon", 3, { jt: "no" });
    funda();
    let n = 0;
    // se juega hasta que alguien tenga algo que cambiar por algo distinto de otro
    const trato = () => {
      if (j().f !== "juega") return null;
      const a = yo(),
        r = P(a).mano.findIndex((x) => x > 0);
      for (const b of j().orden)
        if (b !== a) {
          const s = P(b).mano.findIndex((x, i) => x > 0 && i !== r);
          if (r >= 0 && s >= 0) return { a, b, r, s };
        }
      return null;
    };
    while (!trato() && n++ < 500) mueve();
    const { a, b, r, s } = trato(),
      c = j().orden.find((x) => x !== a && x !== b),
      antes = [P(a).mano, P(b).mano];
    hace(a, "ofrece", { d: { da: uno(r), pide: uno(r) } });
    expect(j().oferta).toBeUndefined();
    hace(a, "ofrece", { d: { da: uno(r, 19), pide: uno(s) } });
    expect(j().oferta).toBeUndefined();
    hace(a, "ofrece", { d: { da: uno(r), pide: uno(s) } });
    hace(a, "cierra", { to: b });
    expect(P(a).mano).toEqual(antes[0]);
    hace(b, "acepta");
    hace(c, "no");
    hace(a, "cierra", { to: c });
    expect(P(a).mano).toEqual(antes[0]);
    hace(a, "cierra", { to: b });
    expect(P(a).mano).toEqual(antes[0].map((x, i) => x - +(i === r) + +(i === s)));
    expect(P(b).mano).toEqual(antes[1].map((x, i) => x + +(i === r) - +(i === s)));
  });
  it("se construye con la oferta en el aire, y se cae si ya no se puede pagar", () => {
    sala("borondon", 3, { jt: "no" });
    funda();
    let n = 0;
    const sitio = () => isla(j()).CAMINOS.findIndex((_, e) => valePista(j(), yo(), e));
    const vale = () => j().f === "juega" && P(yo()).mano[0] && P(yo()).mano[1] && sitio() >= 0;
    while (!vale() && n++ < 900) mueve();
    const a = yo(),
      m = P(a).mano,
      e = sitio();
    hace(a, "ofrece", { d: { da: uno(0, m[0]), pide: uno(4) } });
    expect(j().oferta).toBeDefined();
    hace(a, "pista", { v: e });
    expect(j().pistas[e]).toBe(a);
    expect(j().oferta).toBeUndefined();
  });
  it("la pista larga no repite tramos y la corta la casa de otro", () => {
    sala("borondon", 2);
    const [a, b] = j().orden,
      v = isla(j()).HEX[9].v;
    const lado = (i: number) =>
      isla(j()).CAMINOS.findIndex(
        (c) => (c.a === v[i] && c.b === v[(i + 1) % 6]) || (c.b === v[i] && c.a === v[(i + 1) % 6]),
      );
    for (let i = 0; i < 6; i++) j().pistas[lado(i)] = a;
    expect(pistaLarga(j(), a)).toBe(6);
    delete j().pistas[lado(5)];
    expect(pistaLarga(j(), a)).toBe(5);
    j().casas[v[2]] = [b, 1];
    expect(pistaLarga(j(), a)).toBe(3);
    expect(pistaLarga(j(), b)).toBe(0);
  });
  it("si se acaba el tiempo o alguien se va, la partida sigue", () => {
    sala("borondon", 3);
    for (let i = 0; i < 20; i++) tarde(155);
    expect(j().tiradas).toBeGreaterThan(1);
    const id = yo();
    E.sala.pl[id].off = true;
    motor().sinEllos([id]);
    if (j().f !== "descarte") expect(yo()).not.toBe(id);
    expect(recuento()).toEqual(Array(5).fill(isla(j()).hay));
  });
  it("tras un relevo, la mano de quien se fue sale por descarte", () => {
    const ids = sala("borondon", 4, { jt: "no" });
    funda();
    for (let i = 0; i < 60 && j().f !== "fin"; i++) mueve();
    const antes = Object.fromEntries(ids.map((id) => [id, structuredClone(P(id))]));
    E.sala.pl.ana.off = true;
    E.myPeer = "leo";
    empiezaRelevo(antes.leo);
    hace("eva", "rec", { d: antes.eva });
    hace("dani", "rec", { d: antes.dani });
    ids.forEach((id) => expect(P(id).mano).toEqual(antes[id].mano));
    ["leo", "eva", "dani"].forEach((id) => expect(P(id).cartas).toEqual(antes[id].cartas));
    expect(recuento()).toEqual(Array(5).fill(isla(j()).hay));
  });
});
