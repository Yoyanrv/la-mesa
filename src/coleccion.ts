import type { Juego } from "./tipos";

/* Nombre de la colección: se cambia aquí (y en el título de index.html) */
export const COLECCION = "La Mesa";

export interface FichaJuego {
  id: Juego;
  n: string;
  d: string;
  min: number;
  /* portada: rótulo y de qué va, en una frase */
  lema: string;
  vestir: string;
}
export const JUEGOS: FichaJuego[] = [
  {
    id: "guaguas",
    n: "Tunte",
    d: "Carrera de respuestas raras. De 2 a 10.",
    min: 2,
    lema: "Di lo que nadie más diría: cuanto más rara la respuesta, más lejos llega tu guagua.",
    vestir: "Tunear mi guagua",
  },
  {
    id: "romeria",
    n: "La Romería",
    d: "Descubrir a los traidores. De 5 a 10.",
    min: 5,
    lema: "Entre vosotros hay liantes que quieren aguar la fiesta. Descubridlos antes de que sea tarde.",
    vestir: "Elegir mi cara",
  },
];
export const fichaDe = (j: Juego | undefined) => JUEGOS.find((x) => x.id === j) || JUEGOS[0];
