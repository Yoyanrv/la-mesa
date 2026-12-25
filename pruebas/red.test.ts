import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { webcrypto } from "node:crypto";
import { paquete, separa } from "../src/red/mqtt";
import { E, salidos } from "../src/estado";
import { launch, lobbyState, syncLobby } from "../src/reglas/partida";
import type { Conexion } from "../src/tipos";

describe("puente", () => {
  it("un paquete partido en trozos se recompone, y varios juntos se separan", () => {
    const a = paquete(0x30, [new Uint8Array(300).fill(7)]),
      b = paquete(0xc0, []),
      todo = new Uint8Array([...a, ...b]);
    // 300 no cabe en un byte de longitud
    expect([...a.subarray(0, 3)]).toEqual([0x30, 0xac, 0x02]);
    const x = separa(todo.subarray(0, 100));
    expect(x.L).toHaveLength(0);
    const y = separa(new Uint8Array([...x.resto, ...todo.subarray(100)]));
    expect(y.L.map(([t, c]) => [t, c.length])).toEqual([
      [0x30, 300],
      [0xc0, 0],
    ]);
    expect(y.resto).toHaveLength(0);
  });
});

describe("asientos", () => {
  it("solo se puede sentar en un sitio quien tiene su clave", async () => {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
    const { asientoEn, esSuyo, miLlave, preparaAsiento } = await import("../src/red/asiento");
    await preparaAsiento();
    const id = asientoEn("ABCD");
    expect(await esSuyo(id, miLlave(), "ABCD")).toBe(true);
    expect(await esSuyo(id, "otra clave", "ABCD")).toBe(false);
    expect(await esSuyo(id, miLlave(), "WXYZ")).toBe(false);
    // el sitio es público: no puede contener la clave
    expect(id).not.toContain(miLlave());
  });
});

describe("salir un momento", () => {
  const cn = {} as Conexion;
  beforeEach(() => {
    E.isHost = true;
    E.myPeer = "yo";
    E.names = { yo: "Yo", ana: "Ana", leo: "Leo" };
    E.conns = new Map([
      ["ana", cn],
      ["leo", cn],
    ]);
    salidos.clear();
    E.sala = lobbyState();
    syncLobby();
  });
  afterEach(() => {
    E.sala = null;
    E.isHost = false;
    E.conns = new Map();
    salidos.clear();
  });
  const sale = (id: string, hace: number) => {
    E.conns.delete(id);
    salidos.set(id, Date.now() - hace);
    syncLobby();
  };
  it("en la sala se guarda el sitio y el orden", () => {
    sale("ana", 0);
    expect(E.sala.ord).toEqual(["yo", "ana", "leo"]);
    expect(E.sala.pl.ana.off).toBe(true);
    E.conns.set("ana", cn);
    salidos.delete("ana");
    syncLobby();
    expect(E.sala.ord).toEqual(["yo", "ana", "leo"]);
    expect(E.sala.pl.ana.off).toBe(false);
  });
  it("al empezar entra quien acaba de salir, pero no quien lleva rato fuera", () => {
    sale("ana", 5_000);
    sale("leo", 90_000);
    // sin pintar la pantalla
    E.isHost = false;
    launch();
    expect(E.sala.ph).not.toBe("lobby");
    expect(E.sala.ord).toEqual(["yo", "ana"]);
  });
});
