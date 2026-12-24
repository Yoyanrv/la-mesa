import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { E, aspectos } from "../src/estado";
import { lobbyState, syncLobby } from "../src/reglas/partida";
import { actJuego, empiezaJuego, empiezaRelevo, motor, relojJuego } from "../src/juegos/base";
import "../src/juegos/chiringuito";
import { esVerdad } from "../src/juegos/radio";
import { ALTO, ANCHO, cadenaDe, limpiaDibujo, pasosDe } from "../src/juegos/recado";
import "../src/juegos/silbo";
import { parecidas } from "../src/juegos/texto";
import { azar } from "../src/util";
import BULOS from "../src/datos/bulos.json";
import PALABRAS from "../src/datos/palabras.json";
import type {
  Ajustes,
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
      expect(b.m).toHaveLength(2);
      expect(parecidas(b.m[0], b.m[1])).toBe(false);
      for (const m of b.m) expect(esVerdad(b, m), `${b.q} ${m}`).toBe(false);
    }
    expect(new Set(BULOS.map((b) => b.q)).size).toBe(BULOS.length);
  });
  it("no hay palabras repetidas", () => {
    const L = Object.values(PALABRAS).flat();
    expect(new Set(L).size).toBe(L.length);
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
  it("no se puede escribir la verdad, ni se cuenta cuál es", () => {
    const ids = sala("radio", 3);
    hace("leo", "bulo", { v: bulo().v });
    expect(priv<PrivadoRadio>("leo")).toMatchObject({ mia: null, aviso: true });
    expect(j().listos).toEqual([]);
    ids.forEach((id) => hace(id, "bulo", { v: "zz" + id }));
    expect(j().f).toBe("vota");
    expect(j().ops).toHaveLength(4);
    expect(j().ops).toContain(bulo().v);
    // las opciones viajan sin decir cuál es buena ni de quién son
    for (const s of publico()) expect(s).not.toMatch(/"v":true|"de":\[/);
  });
  it("puntúa acertar y colar bulos, y nadie vota el suyo", () => {
    const ids = sala("radio", 3);
    ids.forEach((id) => hace(id, "bulo", { v: "zz" + id }));
    const op = (t: string) => ({ v: String(j().ops.indexOf(t)) });
    hace("ana", "voto", op("zzana"));
    expect(j().listos).toEqual([]);
    hace("ana", "voto", op(bulo().v));
    hace("leo", "voto", op("zzana"));
    hace("eva", "voto", op("zzana"));
    expect(j().f).toBe("res");
    expect(j().pts).toEqual({ ana: 4, leo: 0, eva: 0 });
  });
  it("quien no llega a tiempo no bloquea la partida", () => {
    sala("radio", 3);
    hace("ana", "bulo", { v: "una cosa" });
    tarde(80);
    expect(j().f).toBe("vota");
    expect(j().ops).toHaveLength(4);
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
