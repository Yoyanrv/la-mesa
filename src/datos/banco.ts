import preguntas from "./preguntas.json";
import respuestas from "./respuestas.json";

/* preguntas por categoría */
export const BANK: Record<string, string[]> = preguntas;
/* respuestas de cada pregunta en cinco niveles, de la más común a la más rara */
export const DATA: Record<string, Record<string, string[]>> = respuestas;
export const CATEGORIAS = Object.keys(BANK);
