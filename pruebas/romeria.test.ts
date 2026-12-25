import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { E, aspectos } from "../src/estado";
import { hostPriv } from "../src/red/conexion";
import { lobbyState, syncLobby } from "../src/reglas/partida";
import {
  CUANTOS_LIANTES,
  GENTE,
  apuntaRol,
  empiezaRecuperacion,
  empiezaRomeria,
  esLiante,
  privadoDe,
  relojRomeria,
  reparto,
  romAct,
  sigueSinAusentes,
} from "../src/reglas/romeria";
import type { Conexion, Rol } from "../src/tipos";

vi.mock("../src/vistas/dibujar", () => ({ render: () => {} }));

const IDS = ["ana", "leo", "eva", "dani", "nira", "yeray", "aday", "marta", "carla", "tomas"];
let enviado: Record<string, unknown[]>;
/* papeles en el mismo orden que los jugadores */
function mesa(...roles: Rol[]) {
  const ids = IDS.slice(0, roles.length);
  enviado = {};
  E.isHost = true;
  E.myPeer = ids[0];
  E.names = Object.fromEntries(ids.map((id) => [id, id]));
  E.conns = new Map(
    ids.slice(1).map((id) => {
      enviado[id] = [];
      return [
        id,
        { open: true, send: (m: unknown) => enviado[id].push(structuredClone(m)) } as unknown as Conexion,
      ];
    }),
  );
  ids.forEach((id, c) => (aspectos[id] = { c, a: "" }));
  E.sala = lobbyState();
  E.sala.juego = "romeria";
  syncLobby();
  empiezaRomeria(roles);
  ids.forEach((id) => romAct(id, { t: "rl" }));
  return ids;
}
const CINCO: Rol[] = ["abuela", "nieto", "vecino", "chivato", "suegra"];
const m = () => E.sala.rm;
const espera = () => {
  vi.setSystemTime(Date.now() + 11_000);
  relojRomeria(Date.now());
};
/* se propone un grupo y votan que sí los indicados */
function propon(eq: string[], si = E.sala.ord) {
  eq.forEach((to) => romAct(m().lider, { t: "req", to }));
  romAct(m().lider, { t: "rpr" });
  E.sala.ord.forEach((id) => romAct(id, { t: "rvo", v: si.includes(id) ? "si" : "no" }));
}
function encargo(eq: string[], malos: string[] = []) {
  propon(eq);
  espera();
  eq.forEach((id) => romAct(id, { t: "rca", v: malos.includes(id) ? "mal" : "ok" }));
  espera();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => {
  E.sala = null;
  E.isHost = false;
  vi.useRealTimers();
});

describe("reparto", () => {
  it("siempre salen tantos papeles como gente y los liantes que tocan", () => {
    for (let n = 5; n <= 10; n++)
      for (const rnieto of ["si", "no"] as const)
        for (const rcunado of ["si", "no"] as const)
          for (const rdespi of ["si", "no"] as const) {
            const r = reparto(n, { rnieto, rcunado, rdespi });
            expect(r).toHaveLength(n);
            expect(r.filter(esLiante)).toHaveLength(CUANTOS_LIANTES[n]);
            expect(r.filter((x) => x === "abuela")).toHaveLength(1);
            expect(r.filter((x) => x === "chivato")).toHaveLength(1);
            // el Nieto y la Suegra van siempre juntos
            expect(r.includes("nieto")).toBe(r.includes("suegra"));
            expect(Math.max(...GENTE[n])).toBeLessThan(n);
          }
  });
});

describe("secretos", () => {
  it("cada papel ve solo lo suyo", () => {
    mesa(
      "abuela",
      "nieto",
      "vecino",
      "vecino",
      "vecino",
      "vecino",
      "chivato",
      "suegra",
      "cunado",
      "despistado",
    );
    const ve = (id: string) => privadoDe(id).ve.map((x) => x.id);
    expect(ve("ana")).toEqual(["aday", "marta", "tomas"]); // no ve al Cuñado
    expect(ve("leo")).toEqual(["ana", "marta"]);
    expect(privadoDe("leo").ve.every((x) => x.c === "abuela?")).toBe(true);
    expect(ve("eva")).toEqual([]);
    expect(ve("aday")).toEqual(["marta", "carla"]); // no ve al Despistado
    expect(ve("tomas")).toEqual([]);
  });
  it("nada de lo que se envía a un jugador delata los papeles, votos o sabotajes de los demás", () => {
    mesa(...CINCO);
    encargo(["ana", "dani"], ["dani"]);
    propon(["ana", "leo", "eva"], ["ana"]);
    for (const L of Object.values(enviado))
      for (const msg of L as { s: { rm: Record<string, unknown> }; h: unknown; pr: unknown }[]) {
        const { roles, ...resto } = msg.s.rm;
        // la lista de papeles en juego es pública y va siempre en el mismo orden, no en el de los jugadores
        expect(roles).toEqual(["abuela", "nieto", "vecino", "chivato", "suegra"]);
        expect(JSON.stringify({ ...msg.s, rm: resto })).not.toMatch(
          /abuela"|"nieto"|"vecino"|"chivato"|"suegra"/,
        );
        expect(JSON.stringify(msg.h)).not.toMatch(/abuela|chivato|suegra/);
      }
    expect(JSON.stringify(hostPriv())).not.toMatch(/chivato/);
  });
  it("durante la votación no viaja qué ha votado cada uno", () => {
    mesa(...CINCO);
    ["ana", "leo"].forEach((to) => romAct(m().lider, { t: "req", to }));
    romAct(m().lider, { t: "rpr" });
    romAct("dani", { t: "rvo", v: "no" });
    const u = enviado.eva.at(-1) as { s: unknown; pr: { voto: unknown } };
    expect(m().listos).toEqual(["dani"]);
    expect(JSON.stringify(u.s)).not.toMatch(/votos|"voto":/);
    expect(u.pr.voto).toBeNull();
    expect(privadoDe("dani").voto).toBe(false);
  });
});

describe("partida", () => {
  it("solo propone quien tiene la vara, y con el número justo de gente", () => {
    mesa(...CINCO);
    const otro = E.sala.ord.find((x) => x !== m().lider);
    romAct(otro, { t: "req", to: "ana" });
    expect(m().eq).toEqual([]);
    ["ana", "leo", "eva"].forEach((to) => romAct(m().lider, { t: "req", to }));
    expect(m().eq).toEqual(["ana", "leo"]);
    romAct(m().lider, { t: "req", to: "leo" });
    romAct(m().lider, { t: "rpr" });
    expect(m().f).toBe("prop");
  });
  it("el empate rechaza el grupo y la vara pasa a la siguiente persona", () => {
    mesa("abuela", "nieto", "vecino", "vecino", "chivato", "suegra");
    const l = m().lider;
    propon(["ana", "leo"], ["ana", "leo", "eva"]);
    expect(m().hist[0].ok).toBe(false);
    espera();
    expect(m()).toMatchObject({ f: "prop", rech: 1, n: 0 });
    expect(m().lider).toBe(E.sala.ord[(E.sala.ord.indexOf(l) + 1) % 6]);
  });
  it("cinco rechazos seguidos dan la victoria a los liantes", () => {
    mesa(...CINCO);
    for (let i = 0; i < 5; i++) {
      propon(["ana", "leo"], []);
      espera();
    }
    expect(m().fin).toMatchObject({ gana: "liantes", motivo: "rechazos" });
  });
  it("un vecino no puede sabotear aunque lo intente", () => {
    mesa(...CINCO);
    encargo(["ana", "eva"], ["eva"]);
    expect(m().res).toEqual([{ ok: true, fallos: 0 }]);
  });
  it("tres sabotajes: ganan los liantes", () => {
    mesa(...CINCO);
    encargo(["ana", "dani"], ["dani"]);
    encargo(["ana", "leo", "dani"], ["dani"]);
    encargo(["ana", "dani"], ["dani"]);
    expect(m().fin).toMatchObject({ gana: "liantes", motivo: "encargos" });
  });
  it("con siete o más, el cuarto encargo aguanta un sabotaje", () => {
    mesa("abuela", "nieto", "vecino", "vecino", "chivato", "suegra", "liante");
    encargo(["ana", "leo"]);
    encargo(["ana", "leo", "nira"], ["nira"]);
    encargo(["ana", "leo", "nira"], ["nira"]);
    encargo(["ana", "leo", "eva", "nira"], ["nira"]);
    expect(m().res[3]).toEqual({ ok: true, fallos: 1 });
  });
  it.each([
    ["ana", "liantes"],
    ["eva", "pueblo"],
  ])("al final, si el Chivato señala a %s ganan: %s", (to, gana) => {
    mesa(...CINCO);
    encargo(["ana", "leo"]);
    encargo(["ana", "leo", "eva"]);
    encargo(["ana", "leo"]);
    expect(m()).toMatchObject({ f: "caza", cazador: "dani", liantes: ["dani", "nira"] });
    romAct("nira", { t: "rse", to }); // solo dispara el Chivato
    expect(m().f).toBe("caza");
    romAct("dani", { t: "rse", to });
    expect(m().fin.gana).toBe(gana);
  });
});

describe("si alguien se va", () => {
  it("se puede seguir sin quien falta", () => {
    mesa(...CINCO);
    E.sala.pl.eva.off = true;
    propon(["ana", "leo"]);
    expect(m().f).toBe("recuento");
    espera();
    E.sala.pl.leo.off = true;
    romAct("ana", { t: "rca", v: "ok" });
    expect(m().f).toBe("encargo");
    sigueSinAusentes();
    expect(m().f).toBe("saca");
  });
  it("quien coge la sala recompone los papeles y deduce el del que se fue", () => {
    mesa(...CINCO);
    E.sala.pl.leo.off = true;
    E.myPeer = "eva";
    empiezaRecuperacion("vecino");
    expect(m().f).toBe("recu");
    expect(privadoDe("ana")).toBeNull();
    apuntaRol("ana", "abuela");
    apuntaRol("dani", "chivato");
    apuntaRol("nira", "suegra");
    expect(m().f).toBe("prop");
    expect(privadoDe("leo").rol).toBe("nieto");
    expect(privadoDe("ana").ve.map((x) => x.id)).toEqual(["dani", "nira"]);
  });
  it("si alguien dice un papel que no cuadra, la partida se anula", () => {
    mesa(...CINCO);
    empiezaRecuperacion("vecino");
    apuntaRol("leo", "vecino");
    expect(E.sala.ph).toBe("lobby");
    expect(E.sala.aviso).toMatch(/no cuadran/);
  });
});
