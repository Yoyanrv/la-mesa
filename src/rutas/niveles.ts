import type { InfoNivel, Ruta } from "../tipos";

export const NIVELES: InfoNivel[] = [
  null,
  { n: "Arucas", p: 10, c: "#c6d3e3" },
  { n: "Teror", p: 30, c: "#86d3f7" },
  { n: "Valleseco", p: 60, c: "#93e0a6" },
  { n: "Cruz de Tejeda", p: 85, c: "#ffb072" },
  { n: "Roque Nublo", p: 100, c: "#ffd138" },
];
export const PARADAS = ["Arucas", "Teror", "Valleseco", "Cruz de Tejeda", "Roque Nublo", "Tunte"];

/* las seis rutas, con sus paradas y sus sorpresas */
export const ROUTES: Ruta[] = [
  {
    id: "tunte",
    isla: "Gran Canaria",
    stops: ["Arucas", "Teror", "Valleseco", "Cruz de Tejeda", "Roque Nublo", "Tunte"],
    rey: ["⛰️", "Rey del Roque"],
    ev: {},
  },
  {
    id: "agaete",
    isla: "Gran Canaria",
    stops: ["Las Palmas", "Bañaderos", "Guía", "Gáldar", "Puerto de las Nieves", "Agaete"],
    rey: ["⚓", "Rey del Puerto"],
    ev: {
      chorizo: ["🧀", "Parada en Guía a por queso de flor"],
      curva: ["🌀", "Curvas del Andén Verde"],
      taller: ["🔧", "Taller en Gáldar"],
      pino: ["🌿", "Fiesta de la Rama"],
      cola: ["🚦", "Atasco en la GC-2"],
    },
  },
  {
    id: "teide",
    isla: "Tenerife",
    stops: ["La Laguna", "La Esperanza", "Izaña", "Las Cañadas", "Roques de García", "Teide"],
    rey: ["🌋", "Rey de los Roques"],
    ev: {
      chorizo: ["🍖", "Parada en La Esperanza a por carne fiesta"],
      curva: ["🌀", "Curvas de la TF-24"],
      taller: ["🔧", "Taller en La Laguna"],
      pino: ["🎉", "Romería de San Benito"],
      cola: ["🚦", "Atasco en la TF-5"],
    },
  },
  {
    id: "timanfaya",
    isla: "Lanzarote",
    stops: ["Arrecife", "San Bartolomé", "La Geria", "Yaiza", "Montañas del Fuego", "Timanfaya"],
    rey: ["🔥", "Rey del Fuego"],
    ev: {
      chorizo: ["🍷", "Parada en La Geria a por malvasía"],
      curva: ["🌀", "Curvas de Femés"],
      taller: ["🔧", "Taller en San Bartolomé"],
      pino: ["🎉", "Fiesta de San Ginés"],
      cola: ["🐪", "Camellos cruzando la carretera"],
    },
  },
  {
    id: "cofete",
    isla: "Fuerteventura",
    stops: ["Corralejo", "La Oliva", "Betancuria", "Pájara", "Morro Jable", "Cofete"],
    rey: ["🏄", "Rey de Jandía"],
    ev: {
      chorizo: ["🧀", "Parada en Betancuria a por queso majorero"],
      curva: ["🌀", "Pista de tierra de Cofete"],
      taller: ["🔧", "Taller en Pájara"],
      pino: ["🎉", "Fiesta de la Peña"],
      cola: ["🐐", "Cabras en la carretera"],
    },
  },
  {
    id: "muchachos",
    isla: "La Palma",
    stops: [
      "Santa Cruz",
      "Mirca",
      "Pico de la Nieve",
      "Los Andenes",
      "Observatorio",
      "Roque de los Muchachos",
    ],
    rey: ["🔭", "Rey de las Estrellas"],
    ev: {
      chorizo: ["🍬", "Parada a por rapadura"],
      curva: ["🌀", "Curvas de la LP-4"],
      taller: ["🔧", "Taller en Santa Cruz"],
      pino: ["🎉", "Bajada de la Virgen"],
      cola: ["🌫️", "Niebla en la LP-4"],
    },
  },
];
