/* Solo en el modo de pruebas (vite build --mode prueba): deja a mano el interior del juego */
import * as banco from "./datos/banco";
import { E, anfi, now } from "./estado";
import { emitState } from "./red/conexion";
import * as corrector from "./respuestas/corrector";
import * as datos from "./respuestas/datos";
import * as listas from "./respuestas/listas";
import * as wiki from "./respuestas/wikipedia";
import { norm } from "./util";
import * as romeria from "./reglas/romeria";
import bulos from "./datos/bulos.json";
import { recibeTecleo } from "./vistas/papa";

Object.assign(window, {
  __T: {
    H: anfi,
    ty: recibeTecleo,
    CAND: corrector.cacheCandidatas,
    loadD: datos.cargaDatos,
    fixT: corrector.corrige,
    phon: corrector.comoSuena,
    ALI: datos.alias,
    DK: datos.clavesDatos,
    DISP: listas.NOMBRES,
    FXD: corrector.corregidas,
    DIX: () => datos.indiceDatos,
    wikiJudge: wiki.wikiJudge,
    wikiFind: wiki.wikiFind,
    EXTRA: listas.aprendidas,
    LIST: listas.LISTAS,
    norm,
    lookupBase: listas.lookupBase,
    BANK: banco.BANK,
    CATS: banco.CATEGORIAS,
    S: () => E.sala,
    E,
    priv: () => E.priv,
    pj: () => E.privJ,
    verdad: (q: string) => bulos.find((b) => b.q === q)?.v,
    rom: romeria,
    emit: () => emitState(),
    now: () => now(),
    route: (id: string) => {
      E.sala.set.ruta = id;
    },
  },
});
