import type { Juego } from "./tipos";

/* Nombre de la colección: se cambia aquí (y en el título de index.html) */
export const COLECCION = "La Mesa";

export interface FichaJuego {
  id: Juego;
  n: string;
  /* a qué se parece, para reconocerlo a la primera */
  d: string;
  min: number;
  max?: number;
  /* de qué va, en una frase */
  lema: string;
  empezar: string;
}
export const JUEGOS: FichaJuego[] = [
  {
    id: "guaguas",
    n: "Tunte",
    d: "Respuestas raras",
    min: 2,
    lema: "Di lo que nadie más diría: cuanto más rara la respuesta, más lejos llega tu guagua.",
    empezar: "¡Arrancamos!",
  },
  {
    id: "chiringuito",
    n: "El Chiringuito",
    d: "El impostor",
    min: 3,
    lema: "Todos sabéis la palabra menos uno, que disimula. Pilladlo por las pistas que da.",
    empezar: "Repartir comandas",
  },
  {
    id: "radio",
    n: "Radio Macuto",
    d: "Mentiras y verdades",
    min: 3,
    lema: "Un dato rarísimo pero cierto y un montón de bulos vuestros. ¿Quién da con la verdad?",
    empezar: "Empezar la emisión",
  },
  {
    id: "recado",
    n: "El Recado",
    d: "Dibujar y adivinar",
    min: 3,
    lema: "Una frase, un dibujo, otra frase… y al final el recado no se parece en nada.",
    empezar: "Repartir papel",
  },
  {
    id: "silbo",
    n: "El Silbo",
    d: "Palabras clave",
    min: 4,
    lema: "Dos bandos y un barranco: con una sola palabra tienes que hacer que acierten varias.",
    empezar: "Hacer los bandos",
  },
  {
    id: "romeria",
    n: "La Romería",
    d: "Papeles secretos",
    min: 5,
    lema: "Entre vosotros hay liantes que quieren aguar la fiesta. Descubridlos antes de que sea tarde.",
    empezar: "Repartir papeles",
  },
  {
    id: "tibicenas",
    n: "Tibicenas",
    d: "Hombres lobo",
    min: 5,
    lema: "De noche, los perros demonio se llevan a alguien. De día, el pueblo busca quiénes son.",
    empezar: "Repartir papeles",
  },
  {
    id: "borondon",
    n: "San Borondón",
    d: "Poblar la isla",
    min: 2,
    max: 6,
    lema: "Ha aparecido la octava isla: construye, comercia y puéblala antes que nadie.",
    empezar: "Desembarcar",
  },
];
export const fichaDe = (j: Juego | undefined) => JUEGOS.find((x) => x.id === j) || JUEGOS[0];
