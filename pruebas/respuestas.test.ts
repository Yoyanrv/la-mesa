import { describe, expect, it } from "vitest";
import { BANK, DATA } from "../src/datos/banco";
import { comoSuena, corrige, distanciaOSA } from "../src/respuestas/corrector";
import { mezclaDatos } from "../src/respuestas/datos";
import { LISTAS, lookupBase } from "../src/respuestas/listas";
import { wikiJudge } from "../src/respuestas/wikipedia";
import { esc, norm } from "../src/util";

describe("texto", () => {
  it("ignora tildes, mayúsculas, artículos y plurales", () => {
    expect(norm("Los Plátanos")).toBe(norm("platano"));
  });
  it("escapa lo que escribe un jugador", () => {
    expect(esc('<img src=x onerror="alert(1)">')).not.toMatch(/[<>"]/);
  });
});

describe("listas", () => {
  it("cada pregunta tiene su lista con los cinco niveles", () => {
    for (const [categoria, preguntas] of Object.entries(BANK))
      for (const q of preguntas) {
        const niveles = DATA[categoria]?.[q];
        expect(niveles, q).toHaveLength(5);
        expect(
          niveles.every((n) => n.length > 0),
          q,
        ).toBe(true);
      }
  });
  it("reconoce una respuesta aunque se escriba con más palabras", () => {
    expect(lookupBase("Un río", "río Tajo")?.t).toBeGreaterThan(0);
  });
  it("rechaza lo que no encaja", () => {
    expect(lookupBase("Una ciudad de Italia", "Marsella")?.t).toBe(0);
  });
});

describe("corrector", () => {
  it("compara cómo suena", () => {
    expect(comoSuena("tivuron")).toBe(comoSuena("tiburon"));
    expect(comoSuena("guasap")).toBe(comoSuena("wasap"));
  });
  it("cambiar dos letras de sitio es un solo fallo", () => {
    expect(distanciaOSA("narnaja", "naranja", 3)).toBe(1);
  });
  it.each([
    ["Un monumento famoso", "torre ifel", "torre eiffel"],
    ["Un animal que viva en el mar", "tivuron", "tiburon"],
    ["Una ciudad de Italia", "florensia", "florencia"],
  ])("%s: «%s» se corrige solo", (q, escrito, clave) => {
    expect(corrige(q, escrito)).toMatchObject({ k: norm(clave), sure: true });
  });
  it("no corrige una palabra que es respuesta de otra pregunta", () => {
    expect(corrige("Un animal que viva en el mar", "mesa")?.sure ?? false).toBe(false);
  });
});

describe("datos aparte", () => {
  it("la lista a mano manda y los otros nombres cuentan como el mismo", () => {
    const q = "Una ciudad de Italia";
    const antes = LISTAS[q].get(norm("Florencia"));
    mezclaDatos(q, { q, t: { "3": "", "4": "", "5": "Florencia|Firenze,Villainventada" } });
    expect(lookupBase(q, "Firenze")).toMatchObject({ t: antes, k: norm("Florencia") });
    expect(lookupBase(q, "Villainventada")?.t).toBe(5);
  });
});

describe("Wikipedia", () => {
  const pagina = (extract: string, titulo = "Quokka") => ({
    query: {
      pages: [
        { title: titulo, extract, categories: [{ title: "Categoría:Marsupiales" }], pageviews: { a: 10 } },
      ],
    },
  });
  it("acepta un animal y descarta una película con el mismo nombre", () => {
    const q = "Un animal que viva en el mar";
    expect(wikiJudge(q, "Quokka", pagina("Quokka es una película de 2020 dirigida por alguien."))).toBeNull();
    const pez = "Quokka es un pez marino de la familia de los góbidos.";
    expect(wikiJudge(q, "Quokka", pagina(pez))?.t).toBe(5);
  });
});
