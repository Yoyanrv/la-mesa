import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { E, anfi, aspectos } from "../src/estado";
import { launch, lobbyState } from "../src/reglas/partida";
import { explode, patataAnswer } from "../src/reglas/papa";
import { crAnswer, endCR } from "../src/reglas/contrarreloj";
import { LISTAS, NOMBRES } from "../src/respuestas/listas";
import type { Conexion, Modo } from "../src/tipos";

/* aquí se prueban las reglas, no el dibujo */
vi.mock("../src/vistas/dibujar", () => ({ render: () => {} }));

/* una sala con jugadores de mentira, sin red */
function sala(modo: Modo, ...ids: string[]) {
  E.isHost = true;
  E.myPeer = ids[0];
  E.names = Object.fromEntries(ids.map((id) => [id, id]));
  E.conns = new Map(ids.slice(1).map((id) => [id, { open: false } as Conexion]));
  ids.forEach((id, c) => (aspectos[id] = { c, a: "" }));
  E.sala = lobbyState();
  E.sala.mode = modo;
  E.sala.set.sor = "no";
  launch();
}
/* respuestas de la pregunta actual con un nivel dado */
const deNivel = (n: number) =>
  [...LISTAS[E.sala.qt]].filter(([, t]) => t === n).map(([k]) => NOMBRES[E.sala.qt].get(k));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  E.sala = null;
  vi.useRealTimers();
});

describe("papa caliente", () => {
  it("pasa la papa y suma los metros de la respuesta", () => {
    sala("patata", "ana", "leo", "eva");
    vi.setSystemTime(1_004_000);
    patataAnswer("ana", deNivel(1)[0]);
    expect(E.sala.pt.h).toBe("leo");
    expect(E.sala.pl.ana.tot).toBe(10);
  });
  it("no acepta a quien no tiene la papa ni respuestas repetidas", () => {
    sala("patata", "ana", "leo", "eva");
    vi.setSystemTime(1_004_000);
    const r = deNivel(1)[0];
    patataAnswer("leo", r);
    expect(E.sala.pt.said).toHaveLength(0);
    patataAnswer("ana", r);
    patataAnswer("leo", r);
    expect(E.sala.pt.h).toBe("leo");
  });
  it("al quemarse se pierde una rueda, y con dos quemadas cambia la pregunta", () => {
    sala("patata", "ana", "leo", "eva");
    explode();
    expect(E.sala.pl.ana.m).toBe(1);
    expect(E.sala.qn).toBe(1);
    explode();
    expect(E.sala.pl.leo.m).toBe(1);
    expect(E.sala.qn).toBe(2);
    expect(E.sala.pt.h).toBe("eva");
  });
  it("cada 500 m dan una rueda", () => {
    sala("patata", "ana", "leo", "eva");
    vi.setSystemTime(1_004_000);
    E.sala.pl.ana.carga = 495;
    patataAnswer("ana", deNivel(1)[0]);
    expect(E.sala.pl.ana).toMatchObject({ m: 3, carga: 5 });
  });
});

describe("contrarreloj", () => {
  it("queda fuera quien menos sube", () => {
    sala("crono", "ana", "leo", "eva");
    vi.setSystemTime(1_004_000);
    crAnswer("ana", deNivel(1)[0]);
    crAnswer("leo", deNivel(2)[0]);
    endCR();
    expect(E.sala.pl.eva.out).toBe(true);
    expect(E.sala.pl.ana.out).toBe(false);
  });
  it("si hay empate abajo no cae nadie", () => {
    sala("crono", "ana", "leo", "eva");
    endCR();
    expect(Object.values(E.sala.pl).some((p) => p.out)).toBe(false);
    expect(anfi.cra).toEqual({});
  });
});
