import type { Id, PrivadoTibicenas, RolNoche, Tibicenas } from "../../tipos";
import { E, pname } from "../../estado";
import { cuantosTibicenas, nocheTranquila } from "../../juegos/tibicenas";
import { nombres } from "../../reglas/romeria";
import { sfx, tone } from "../../sonido/audio";
import { LUNA, NOMBRE_NOCHE, PAPEL_NOCHE } from "../../dibujos/noche";
import { confetti } from "../reacciones";
import { PANTALLAS, type Marco, espera, gente, juego, lista, quien, tiempo } from "../mesa";

const J = () => E.sala.jg as Tibicenas;
const P = () => E.privJ as PrivadoTibicenas | null;
const vivo = () => J().vivos.includes(E.myPeer);

const HACE: Record<RolNoche, string> = {
  tibicena: "Cada noche, los tibicenas os lleváis a alguien. De día, disimula y desvía las sospechas.",
  zahori: "Cada noche descubres si una persona es tibicena. Úsalo sin delatarte: irán a por ti.",
  santiguadora: "Cada noche proteges a una persona, que puedes ser tú. No vale la misma dos noches seguidas.",
  cabrero: "Si te vas de la partida, te llevas a alguien contigo. Elige bien.",
  vecino: "No tienes nada especial, solo tu olfato y tu voto. Escucha y descubre quién miente.",
};
function carta(grande: boolean) {
  const p = P();
  if (!p) return "";
  const malo = p.rol === "tibicena",
    sabe = [
      p.manada.length
        ? `<p class="sabe">${p.manada.length > 1 ? "Los otros tibicenas son" : "También es tibicena"} <b>${lista(p.manada)}</b>.</p>`
        : "",
      ...p.vistos.map(
        ([id, t]) => `<p class="sabe">${quien(id)}: <b>${t ? "es tibicena" : "no es tibicena"}</b></p>`,
      ),
    ].join("");
  return `<div class="carta ${grande ? "grande" : ""}"><button type="button" class="cara" data-carta aria-label="Mantén pulsado para ver tu papel"><span class="dorso">${LUNA}<em>Mantén pulsado</em></span><span class="frente ${malo ? "malo" : ""}">${PAPEL_NOCHE[p.rol]}<span class="tx"><small>${malo ? "Contra el pueblo" : "Del pueblo"}</small><b>${NOMBRE_NOCHE[p.rol]}</b></span></span></button><div class="dice"><p>${HACE[p.rol]}</p>${sabe}</div><p class="tapado">${grande ? "Mantén pulsada la carta para ver quién eres. Que no la vea nadie." : p.vistos.length ? "Mantén pulsada para ver tu papel y lo que has descubierto." : "Mantén pulsada para volver a ver tu papel."}</p></div>`;
}
const enJuego = () => {
  const L = J().papeles,
    n = (r: RolNoche) => L.filter((x) => x === r).length,
    t = n("tibicena"),
    v = n("vecino");
  return `<p class="note enjuego"><b>En esta partida:</b> ${nombresDe([
    `${t} ${t === 1 ? "tibicena" : "tibicenas"}`,
    "el Zahorí",
    "la Santiguadora",
    ...(n("cabrero") ? ["el Cabrero"] : []),
    `${v} ${v === 1 ? "vecino" : "vecinos"}`,
  ])}.</p>`;
};
const nombresDe = (L: string[]) => L.slice(0, -1).join(", ") + " y " + L.at(-1);
/* todo el mundo; quien ya no está sale apagado, y quien está fuera ve los papeles */
function pueblo(f: (id: Id) => { nota?: string; cls?: string; toca?: string } = () => ({})) {
  const j = J(),
    sabe = j.todos || P()?.todos;
  return gente((id) => {
    const fuera = j.fuera.find((x) => x.id === id),
      rol = sabe?.[id] || fuera?.rol,
      x = f(id);
    return {
      toca: fuera ? "" : x.toca,
      nota: x.nota || (rol ? NOMBRE_NOCHE[rol] : fuera ? "Fuera" : ""),
      cls: `${x.cls || ""} ${fuera ? "apagado" : ""} ${rol === "tibicena" ? "malo" : ""}`,
    };
  });
}
const mira = () =>
  juego()
    ? "Ya no estás en la partida. Lo ves todo, pero <b>no digas nada</b>."
    : "Estás mirando la partida.";
const conRol = (id: Id) => {
  const r = J().fuera.find((x) => x.id === id)?.rol;
  return r
    ? ` ${id === E.myPeer ? "Eras" : "Era"} <b>${r === "tibicena" || r === "vecino" ? NOMBRE_NOCHE[r].toLowerCase() : NOMBRE_NOCHE[r].replace(/^./, (c) => c.toLowerCase())}</b>.`
    : "";
};

function noche(): Marco {
  const j = J(),
    p = P(),
    meta = `Noche ${j.n}`,
    tranquila = nocheTranquila(j);
  if (!vivo() || !p)
    return {
      meta,
      titulo: "Cae la noche",
      cuerpo: `${tiempo()}<p>${mira()} Cada uno está eligiendo en su móvil.</p>`,
      panel: pueblo(),
    };
  const lobo = p.rol === "tibicena",
    pide = {
      tibicena: tranquila
        ? "Esta noche solo os reconocéis: toca a alguien para disimular."
        : p.manada.some((id) => j.vivos.includes(id))
          ? "Elegid a quién os lleváis. Tenéis que tocar <b>a la misma persona</b>."
          : "Elige a quién te llevas.",
      zahori: "Toca a quien quieras descubrir.",
      santiguadora: "Toca a quien quieras proteger.",
      cabrero: "Toca a quien más sospechas te dé. No pasa nada, es para disimular.",
      vecino: "Toca a quien más sospechas te dé. No pasa nada, es para disimular.",
    }[p.rol],
    ya = p.elige != null,
    ve = p.rol === "zahori" && ya ? " Mantén pulsada tu carta para ver qué es." : "";
  return {
    meta,
    titulo: "Cae la noche",
    cuerpo: `${tiempo()}<p>${ya && (!lobo || tranquila) ? `Has tocado a ${p.elige === E.myPeer ? "ti" : lista([p.elige])}.${ve} Espera a que amanezca, sin hablar.` : pide}</p>${carta(false)}`,
    panel: pueblo((id) => {
      const van = Object.keys(p.ellos).filter((x) => p.ellos[x] === id),
        mio = p.manada.includes(id),
        puede = lobo ? !mio && id !== E.myPeer : p.rol === "santiguadora" ? id !== p.ultima : id !== E.myPeer;
      return {
        toca: puede && (!ya || (lobo && !tranquila)) ? "noche" : "",
        nota: mio
          ? "Tibicena"
          : van.length
            ? nombres(van)
            : p.rol === "santiguadora" && id === p.ultima
              ? "La última vez"
              : "",
        cls: `${mio ? "malo" : ""} ${p.elige === id || van.length ? "va" : ""}`,
      };
    }),
  };
}
function votos() {
  const j = J();
  const nadie = E.sala.ord.filter((id) => j.votos?.[id] === "").length;
  return `${pueblo((id) => {
    const n = Object.values(j.votos || {}).filter((v) => v === id).length;
    return { nota: n ? `${n} ${n === 1 ? "voto" : "votos"}` : "", cls: j.ult?.id === id ? "dedo" : "" };
  })}<p class="note votaron">${[
    ...E.sala.ord.filter((id) => j.votos?.[id]).map((id) => `${quien(id)} → ${quien(j.votos[id])}`),
    ...(nadie ? [`A nadie: ${nadie}`] : []),
  ].join(", ")}</p>`;
}
function vista(): Marco {
  const j = J(),
    yo = E.myPeer,
    p = P(),
    u = j.ult,
    dia = `Día ${j.n}. Quedan ${j.vivos.length}`,
    hecho = j.listos.includes(yo),
    mia = vivo() ? carta(false) : `<p class="note">${mira()}</p>`;
  switch (j.f) {
    case "carta":
      return {
        meta: "Antes de empezar",
        titulo: "Mira quién eres",
        cuerpo: juego()
          ? `${carta(true)}${hecho ? espera("Hecho.") : `<button class="pri big" data-ja="visto">Ya lo sé</button>`}`
          : espera("Cada uno está viendo su papel en su móvil."),
        panel: `${gente((id) => ({ nota: j.listos.includes(id) ? "Listo" : "Leyendo" }))}${enJuego()}`,
      };
    case "noche":
      return noche();
    case "amanecer":
      return {
        meta: `Amanece el día ${j.n}`,
        titulo: !u.id
          ? "No falta nadie"
          : u.id === yo
            ? "Los tibicenas te han llevado"
            : `Se han llevado a ${pname(u.id)}`,
        cuerpo: `<p>${u.id ? `Esta noche han bajado del barranco.${conRol(u.id)}` : nocheTranquila(j) ? "La primera noche ha sido tranquila. Pero se han oído aullidos." : "Esta noche no han podido con nadie."}</p>`,
        panel: pueblo((id) => ({ cls: id === u.id ? "dedo" : "" })),
      };
    case "dia":
      return {
        meta: dia,
        titulo: "¿Quién es tibicena?",
        cuerpo: `${tiempo()}<p>Habladlo entre todos: quién miente, quién calla, quién señala demasiado rápido. Luego se vota.</p>${mia}`,
        panel: `${pueblo()}${enJuego()}`,
        sigue: "Votar ya",
      };
    case "voto":
      return {
        meta: dia,
        titulo: "¿A quién echáis?",
        cuerpo: `${tiempo()}${
          !vivo()
            ? espera("El pueblo está votando.")
            : hecho
              ? espera(p?.voto ? `Has votado a ${lista([p.voto])}.` : "Has votado que no se vaya nadie.")
              : `<p>Toca a quien creas que es tibicena. Si hay empate, no se va nadie.</p><button class="seg2" data-ja="voto" data-to="">Que no se vaya nadie</button>`
        }${mia}`,
        panel: pueblo((id) => ({
          nota: j.vivos.includes(id) ? (j.listos.includes(id) ? "Ha votado" : "Pensando…") : "",
          cls: p?.voto === id ? "va" : "",
          toca: vivo() && !hecho && id !== yo ? "voto" : "",
        })),
      };
    case "recuento":
      return {
        meta: dia,
        titulo: !u.id
          ? "Hoy no se va nadie"
          : u.id === yo
            ? "El pueblo te ha echado"
            : `Se va ${pname(u.id)}`,
        cuerpo: `<p>${u.id ? `El pueblo lo ha decidido.${conRol(u.id)}` : "No ha habido acuerdo. Los tibicenas respiran tranquilos."}</p>`,
        panel: votos(),
      };
    case "cabrero":
      return {
        meta: dia,
        titulo: u.id === yo ? "Eras el Cabrero" : `${pname(u.id)} era el Cabrero`,
        cuerpo: `${tiempo()}<p>${u.id === yo ? "Antes de irte, <b>llévate a alguien contigo</b>. Tócalo." : "Antes de irse, puede llevarse a alguien."}</p>${u.id === yo ? `<button class="seg2" data-ja="lleva" data-to="">No llevarme a nadie</button>` : ""}`,
        panel: pueblo(() => ({ toca: u.id === yo ? "lleva" : "" })),
      };
    case "disparo":
      return {
        meta: dia,
        titulo: !u.id
          ? "El Cabrero se va solo"
          : u.id === yo
            ? "El Cabrero te lleva con él"
            : `El Cabrero se lleva a ${pname(u.id)}`,
        cuerpo: `<p>${u.id ? conRol(u.id) || "Uno menos en el pueblo." : "No se ha llevado a nadie."}</p>`,
        panel: pueblo((id) => ({ cls: id === u.id ? "dedo" : "" })),
      };
    default: {
      const L = E.sala.ord.filter((id) => j.todos[id] === "tibicena");
      return {
        meta: `Fin de la partida, tras ${j.n === 1 ? "una noche" : `${j.n} noches`}`,
        titulo: j.gana === "pueblo" ? "¡El pueblo se salva!" : "Ganan los tibicenas",
        cuerpo: `<p>${L.length > 1 ? "Los tibicenas eran" : L[0] === yo ? "El tibicena eras" : "El tibicena era"} <b>${lista(L)}</b>. ${j.gana === "pueblo" ? "Vuelven al barranco y esta noche se duerme bien." : "Ya son tantos como los demás, y el pueblo es suyo."}</p><p class="lbl">Cómo fue</p><ol class="cronica">${j.fuera
          .map(
            (f) =>
              `<li><b>${quien(f.id)}</b> ${{ noche: `Noche ${f.n}: los tibicenas`, voto: `Día ${f.n}: por votación`, cabrero: `Día ${f.n}: con el Cabrero` }[f.como]}</li>`,
          )
          .join("")}</ol>`,
        panel: gente((id) => ({
          nota: NOMBRE_NOCHE[j.todos[id]],
          cls: `${j.todos[id] === "tibicena" ? "malo" : "bueno"} ${j.vivos.includes(id) ? "" : "apagado"}`,
        })),
      };
    }
  }
}
const aullido = () => {
  tone(330, 0.5, { g: 0.05 });
  tone(494, 0.9, { g: 0.05, at: 0.35 });
  tone(392, 0.7, { g: 0.035, at: 1.1 });
};

PANTALLAS.tibicenas = {
  charla: true,
  vista,
  suena(f) {
    const j = J();
    if (f === "carta") sfx.go();
    if (f === "noche") aullido();
    if (f === "amanecer" || f === "recuento" || f === "disparo") {
      if (j.ult.id === E.myPeer) sfx.out();
      else if (j.ult.id) sfx.lose();
      else sfx.reveal();
    }
    if (f === "voto" || f === "cabrero") sfx.evt();
    if (f === "dia") sfx.pass();
    if (f === "fin") {
      if (!juego() || (j.todos[E.myPeer] === "tibicena") === (j.gana === "tibicenas")) {
        sfx.win();
        confetti();
      } else sfx.out();
    }
  },
  pasos: `<p>Los <b>tibicenas</b> son los perros demonio de las leyendas de Gran Canaria. Hay alguno entre vosotros, y solo ellos saben quiénes son.</p><ol class="pasos"><li><b>De noche,</b> todos tocáis a alguien en el móvil. Los tibicenas eligen a quién se llevan.</li><li><b>De día,</b> se ve quién falta y lo habláis: acusad, defendeos y mentid si hace falta.</li><li><b>Votáis.</b> Quien más votos tenga se va. Si hay empate, no se va nadie. Y vuelve la noche.</li></ol><p><b>Gana el pueblo</b> si echa a todos los tibicenas. <b>Ganan ellos</b> si llegan a ser tantos como los demás.</p><p><b>Papeles especiales:</b> el Zahorí descubre a una persona cada noche, la Santiguadora protege a otra y el Cabrero, si se va, se lleva a alguien. Hay ${cuantosTibicenas(5)} tibicena de 5 a 6 personas, ${cuantosTibicenas(7)} de 7 a 9 y ${cuantosTibicenas(10)} con 10.</p>`,
  ajustes: (segL) => {
    const sn = [
      ["si", "Sí"],
      ["no", "No"],
    ];
    return `<p class="lbl">Primera noche tranquila <span class="cnt">no se llevan a nadie</span></p>${segL("tcal", sn, "Primera noche tranquila")}<p class="lbl">Enseñar el papel de quien se va</p>${segL("tver", sn, "Enseñar el papel de quien se va")}<p class="lbl">Jugar con el Cabrero</p>${segL("tcab", sn, "Jugar con el Cabrero")}`;
  },
};
