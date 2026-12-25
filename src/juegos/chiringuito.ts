import type { Chiringuito, Id, Mapa, Mensaje, PrivadoChiringuito } from "../tipos";
import PALABRAS from "../datos/palabras.json";
import PISTAS from "../datos/parecidas.json";
import { E } from "../estado";
import { emitState } from "../red/conexion";
import { alAzar, azar, shuffle } from "../util";
import { MOTORES, base, limpio, reloj, sinReloj, suma } from "./base";
import { parecidas } from "./texto";

/* El Chiringuito: todos saben la palabra menos el impostor, que disimula */
const J = () => E.sala.jg as Chiringuito;
const secreto = { pal: "", cat: "", pista: "", imp: [] as Id[], votos: {} as Mapa<Id> };
const usadas = new Set<string>();
export const cuantosImpostores = (n: number) => (E.sala.set.imp === "2" && n >= 6 ? 2 : 1);

/* lo que ve el impostor en vez de la palabra: otra del mismo estilo, sin decirle que se parece */
const pistaDe = (pal: string) => alAzar((PISTAS as Mapa<string[]>)[pal]);

function reparte() {
  const todas = Object.entries(PALABRAS as Mapa<string[]>).flatMap(([c, L]) => L.map((p) => [c, p]));
  let libres = todas.filter(([, p]) => !usadas.has(p));
  if (!libres.length) {
    usadas.clear();
    libres = todas;
  }
  // primero la categoría, para que las cortas salgan tanto como las largas
  const cats = [...new Set(libres.map((x) => x[0]))],
    cat = alAzar(cats),
    L = libres.filter((x) => x[0] === cat);
  secreto.cat = cat;
  secreto.pal = alAzar(L)[1];
  secreto.pista = pistaDe(secreto.pal);
  usadas.add(secreto.pal);
  secreto.imp = shuffle(E.sala.ord).slice(0, cuantosImpostores(E.sala.ord.length));
  secreto.votos = {};
  const ini = azar(E.sala.ord.length),
    pts = E.sala.jg?.pts || {};
  E.sala.jg = {
    ...base("carta"),
    pts,
    ron: ((J() as Chiringuito | undefined)?.ron || 0) + 1,
    orden: [...E.sala.ord.slice(ini), ...E.sala.ord.slice(0, ini)],
    vueltas: E.sala.set.iv,
    turno: 0,
    pistas: [],
    nimp: secreto.imp.length,
  } as Chiringuito;
}
const turnos = () => J().orden.length * J().vueltas;
export const deTurno = (j: Chiringuito): Id => j.orden[j.turno % j.orden.length];
function aVotar() {
  J().f = "voto";
  J().listos = [];
  secreto.votos = {};
  reloj(60);
}
function pasa() {
  J().turno++;
  if (J().turno >= turnos()) aVotar();
}
function cuenta() {
  const j = J(),
    n: Mapa<number> = {};
  Object.values(secreto.votos).forEach((v) => (n[v] = (n[v] || 0) + 1));
  const max = Math.max(0, ...Object.values(n)),
    top = Object.keys(n).filter((k) => n[k] === max);
  j.votos = { ...secreto.votos };
  j.caz = top.length === 1 ? top[0] : null;
  if (j.caz && secreto.imp.includes(j.caz)) {
    j.f = "adivina";
    reloj(45);
  } else resuelve("");
}
function resuelve(intento: string) {
  const j = J(),
    pillado = !!j.caz && secreto.imp.includes(j.caz),
    acierta = pillado && !!intento && parecidas(intento, secreto.pal);
  j.delta = {};
  E.sala.ord.forEach((id) => {
    const imp = secreto.imp.includes(id);
    if (imp && !pillado) suma(id, 2);
    if (imp && acierta) suma(id, 1);
    if (!imp && pillado && !acierta) suma(id, 1);
    if (!imp && secreto.imp.includes(secreto.votos[id])) suma(id, 1);
  });
  Object.assign(j, {
    f: "res",
    imp: secreto.imp.slice(),
    pal: secreto.pal,
    cat: secreto.cat,
    pista: E.sala.set.ipista === "parecida" ? secreto.pista : "",
    intento,
    gana: pillado && !acierta ? "mesa" : "impostor",
  });
  sinReloj();
}
function comprueba() {
  const todos = E.sala.ord.every((id) => J().listos.includes(id));
  if (todos && J().f === "carta") {
    J().f = "pistas";
    J().listos = [];
  } else if (todos && J().f === "voto") cuenta();
}

MOTORES.chiringuito = {
  empieza: reparte,
  olvida() {
    secreto.pal = secreto.cat = secreto.pista = "";
    secreto.imp = [];
    secreto.votos = {};
  },
  acabada: () => J().f === "res",
  act(id: Id, d: Mensaje) {
    const j = J();
    if (d.a === "visto" && j.f === "carta" && !j.listos.includes(id)) {
      j.listos.push(id);
      comprueba();
    } else if (d.a === "pista" && j.f === "pistas" && deTurno(j) === id) {
      const v = limpio(d.v, 30);
      j.pistas.push([id, v]);
      pasa();
    } else if (d.a === "voto" && j.f === "voto" && d.to !== id && E.sala.pl[d.to] && !j.listos.includes(id)) {
      secreto.votos[id] = d.to;
      j.listos.push(id);
      comprueba();
    } else if (d.a === "adivina" && j.f === "adivina" && id === j.caz) resuelve(limpio(d.v, 40));
    else return;
    emitState();
  },
  vence() {
    if (J().f === "voto") cuenta();
    else if (J().f === "adivina") resuelve("");
  },
  sigue() {
    if (J().f === "pistas") aVotar();
    else if (J().f === "res") reparte();
  },
  pendientes() {
    const j = J();
    if (j.f === "carta" || j.f === "voto") return E.sala.ord.filter((id) => !j.listos.includes(id));
    if (j.f === "pistas") return [deTurno(j)];
    if (j.f === "adivina") return [j.caz];
    return [];
  },
  sinEllos(fuera) {
    if (J().f === "pistas") pasa();
    else if (J().f === "adivina") resuelve("");
    else {
      J().listos.push(...fuera);
      comprueba();
    }
  },
  privado(id): PrivadoChiringuito | null {
    if (!secreto.pal || !E.sala.pl[id]) return null;
    const imp = secreto.imp.includes(id);
    return {
      imp,
      pal: imp ? null : secreto.pal,
      cat: imp && E.sala.set.ipista !== "si" ? null : secreto.cat,
      pista: imp && E.sala.set.ipista === "parecida" ? secreto.pista : null,
      comp: imp ? secreto.imp.filter((x) => x !== id) : [],
      voto: secreto.votos[id] || null,
    };
  },
  recupera(rec) {
    const R = [...rec].map(([id, x]) => [id, x as PrivadoChiringuito | null] as const).filter(([, x]) => x),
      sabe = R.find(([, x]) => typeof x.pal === "string"),
      falta = E.sala.ord.filter((id) => !R.some(([r]) => r === id)),
      imp = R.filter(([, x]) => x.imp).map(([id]) => id);
    // si nadie dice ser el impostor, lo era quien se ha ido
    while (imp.length < J().nimp && falta.length) imp.push(falta.shift());
    const cat =
      sabe && Object.keys(PALABRAS).find((c) => (PALABRAS as Mapa<string[]>)[c].includes(sabe[1].pal));
    if (!cat || imp.length !== J().nimp) return reparte();
    secreto.pal = sabe[1].pal;
    secreto.cat = cat;
    secreto.pista = R.find(([, x]) => x.pista)?.[1].pista || pistaDe(secreto.pal);
    secreto.imp = imp;
    if (J().f === "voto") aVotar();
    if (J().f === "adivina") reloj(45);
  },
};
