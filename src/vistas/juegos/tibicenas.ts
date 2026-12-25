import { pestanas } from "../movil";
import type { Id, PrivadoTibicenas, RolNoche, Tibicenas } from "../../tipos";
import { E, colorOf, personaDe, pname } from "../../estado";
import { act } from "../../red/conexion";
import { PERSONAJES, nocheTranquila, papelesNoche } from "../../juegos/tibicenas";
import { nombres } from "../../reglas/romeria";
import { esc } from "../../util";
import { sfx, tone } from "../../sonido/audio";
import { HOGUERA, HUELLA, LUNA, NOMBRE_NOCHE, PAPEL_NOCHE } from "../../dibujos/noche";
import { avisa } from "../aviso";
import { luego, tarda, volteo } from "../escena";
import { confetti } from "../reacciones";
import { render } from "../dibujar";
import { PANTALLAS, type Marco, botonMenu, juego, lista, quien } from "../mesa";

const J = () => E.sala.jg as Tibicenas;
const P = () => E.privJ as PrivadoTibicenas | null;
const vivo = () => J().vivos.includes(E.myPeer);

/* qué hace cada uno: en corto para elegirlo en la sala, y en largo en su carta */
const HACE: Record<RolNoche, [string, string]> = {
  tibicena: [
    "Se llevan a alguien cada noche",
    "Cada noche, los tibicenas os lleváis a alguien. De día, disimula y desvía las sospechas.",
  ],
  zahori: [
    "Descubre a una persona cada noche",
    "Cada noche descubres si una persona es tibicena. Úsalo sin delatarte: irán a por ti.",
  ],
  santiguadora: [
    "Protege a alguien cada noche",
    "Cada noche proteges a una persona, que puedes ser tú. No vale la misma dos noches seguidas.",
  ],
  cabrero: [
    "Si se va, se lleva a alguien",
    "Si te vas de la partida, te llevas a alguien contigo. Elige bien.",
  ],
  yerbera: [
    "Una noche puede echar a alguien",
    "Tienes una hierba mala. Una sola noche puedes usarla para echar a quien tú quieras. Guárdala hasta que lo tengas claro.",
  ],
  guanarteme: ["Su voto vale doble", "Eres el jefe del pueblo y nadie lo sabe: tu voto vale por dos."],
  comadre: [
    "Son dos y saben que son de fiar",
    "Tu comadre y tú os conocéis de siempre: sabéis que ninguna de las dos es tibicena.",
  ],
  vecino: [
    "Su olfato y su voto",
    "No tienes nada especial, solo tu olfato y tu voto. Escucha y descubre quién miente.",
  ],
};
const minus = (r: RolNoche) => NOMBRE_NOCHE[r].replace(/^./, (c) => c.toLowerCase());
const cara = (r: RolNoche) => `<span class="rolp r-${r}">${PAPEL_NOCHE[r]}</span>`;
/* los papeles que hay, en caras */
const reparto = (L: RolNoche[]) =>
  `<div class="reparto">${[...new Set(L)]
    .map((r) => {
      const n = L.filter((x) => x === r).length;
      return `<span title="${NOMBRE_NOCHE[r]}">${cara(r)}${n > 1 ? `<b>${n}</b>` : ""}<span class="vh">${n} ${NOMBRE_NOCHE[r]}</span></span>`;
    })
    .join("")}</div>`;

/* lo que se ha tocado en este móvil y aún no se ha confirmado */
const toque = { clave: "", id: "" as Id | "" };

/* la carta propia: solo se ve mientras se mantiene pulsada, y entonces se ve en grande */
function carta(grande: boolean) {
  const p = P();
  if (!p) return "";
  const malo = p.rol === "tibicena",
    sabe = [
      p.manada.length
        ? `<p class="sabe">${malo ? (p.manada.length > 1 ? "Los otros tibicenas son" : "También es tibicena") : "Tu comadre es"} <b>${lista(p.manada)}</b>.</p>`
        : "",
      ...p.vistos.map(
        ([id, t]) =>
          `<p class="sabe ${t ? "mal" : ""}">${quien(id)}: <b>${t ? "es tibicena" : "no es tibicena"}</b></p>`,
      ),
      p.gastada ? `<p class="sabe">Ya has usado tu hierba.</p>` : "",
    ].join("");
  return `<div class="carta tib ${grande ? "grande" : ""}"><button type="button" class="cara" data-carta aria-label="Mantén pulsado para ver tu papel">${LUNA}<em>${grande ? "Mantén pulsada" : "Mi carta"}</em></button><div class="revela ${malo ? "malo" : ""}">${PAPEL_NOCHE[p.rol]}<small>${malo ? "Contra el pueblo" : "Del pueblo"}</small><b>${NOMBRE_NOCHE[p.rol]}</b><p>${HACE[p.rol][1]}</p>${sabe}</div></div>`;
}

/* ---- la gente, en corro alrededor de la plaza; tú, abajo ---- */
interface Ficha {
  nota?: string;
  cls?: string;
  toca?: boolean;
  num?: number;
  lista?: boolean;
  de?: Id[];
}
const sitioDe = (id: Id) => {
  const L = E.sala.ord,
    yo = Math.max(0, L.indexOf(E.myPeer)),
    t = Math.PI / 2 + (2 * Math.PI * (L.indexOf(id) - yo)) / L.length;
  return { x: 50 + 41 * Math.cos(t), y: 48.5 + 40 * Math.sin(t) };
};
function corro(f: (id: Id) => Ficha = () => ({})) {
  const j = J(),
    sabe = j.todos || P()?.todos;
  return E.sala.ord
    .map((id) => {
      const x = f(id),
        { x: px, y: py } = sitioDe(id),
        fuera = j.fuera.find((v) => v.id === id),
        rol = sabe?.[id] || fuera?.rol,
        cls = `gen ${x.cls || ""} ${id === E.myPeer ? "yo" : ""} ${fuera ? "fuera" : ""} ${E.sala.pl[id].off ? "ido" : ""} ${toque.id === id ? "sel" : ""}`,
        dentro = `<span class="av">${personaDe(id)}${rol ? cara(rol) : ""}${x.num ? `<i class="num">${x.num}</i>` : ""}${x.lista ? '<i class="ok">✓</i>' : ""}${x.de?.length ? `<i class="pata">${HUELLA}</i>` : ""}</span><b>${quien(id)}</b>${x.nota || E.sala.pl[id].off ? `<small>${x.nota || "Se ha ido"}</small>` : ""}`,
        st = `style="left:${px.toFixed(1)}%;top:${py.toFixed(1)}%;--c:${colorOf(id)}"`;
      return x.toca && !fuera
        ? `<button type="button" class="${cls} toca" ${st} data-gen="${esc(id)}">${dentro}</button>`
        : `<div class="${cls}" ${st}>${dentro}</div>`;
    })
    .join("");
}
/* de quién a quién va cada voto */
function hilos() {
  const v = J().votos || {};
  return `<svg class="hilos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${E.sala.ord
    .filter((id) => v[id])
    .map((id) => {
      const a = sitioDe(id),
        b = sitioDe(v[id]);
      return `<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${(a.x + (b.x - a.x) * 0.86).toFixed(1)} ${(a.y + (b.y - a.y) * 0.86).toFixed(1)}" stroke="${colorOf(id)}"/>`;
    })
    .join("")}</svg>`;
}

/* ---- cada fase ---- */
interface Fase {
  titulo: string;
  centro: string;
  gente: string;
  pie?: string;
  sigue?: string;
}
const nota = (t: string) => `<p class="pie">${t}</p>`;
const mira = () =>
  juego()
    ? nota("Ya estás fuera. Lo ves todo, pero <b>no digas nada</b>.")
    : nota("Estás mirando la partida.");
const confirma = (texto: string, vacio: string) =>
  `<button type="button" class="pri big" data-vale ${toque.id ? "" : "disabled"}>${toque.id ? `${texto} ${toque.id === E.myPeer ? "a mí" : esc(pname(toque.id))}` : vacio}</button>`;
function noche(): Fase {
  const j = J(),
    p = P(),
    titulo = `Noche ${j.n}`,
    tranquila = nocheTranquila(j);
  if (!vivo() || !p)
    return { titulo, centro: `${HOGUERA}<p>Cada uno elige en su móvil.</p>`, gente: corro(), pie: mira() };
  const lobo = p.rol === "tibicena",
    hierba = p.rol === "yerbera" && !p.gastada && !tranquila,
    disimula = "Toca a quien más sospechas te dé. Es para disimular.",
    pide = lobo
      ? tranquila
        ? "Hoy solo os reconocéis. Toca a alguien para disimular."
        : p.manada.some((id) => j.vivos.includes(id))
          ? "¿A quién os lleváis? Tenéis que coincidir."
          : "¿A quién te llevas?"
      : p.rol === "zahori"
        ? "¿A quién quieres descubrir?"
        : p.rol === "santiguadora"
          ? "¿A quién proteges?"
          : hierba
            ? "¿Usas la hierba esta noche? Solo tienes una."
            : disimula,
    ya = p.elige != null,
    fijo = ya && (!lobo || tranquila);
  return {
    titulo,
    centro: `${HOGUERA}<p>${
      fijo
        ? p.rol === "zahori"
          ? "<b>Mantén pulsada tu carta</b> para ver qué es."
          : "Hecho. Silencio hasta que amanezca."
        : ya
          ? `Has elegido a <b>${lista([p.elige])}</b>. Falta que coincidáis todos.`
          : pide
    }</p>`,
    gente: corro((id) => {
      const van = Object.keys(p.ellos).filter((x) => p.ellos[x] === id),
        mio = p.manada.includes(id),
        puede = lobo && mio ? false : p.rol === "santiguadora" ? id !== p.ultima : id !== E.myPeer;
      return {
        toca: puede && !fijo,
        nota: mio
          ? lobo
            ? "Tibicena"
            : "Comadre"
          : van.length
            ? nombres(van)
            : p.rol === "santiguadora" && id === p.ultima
              ? "La última vez"
              : "",
        cls: `${mio && lobo ? "malo" : ""} ${p.elige === id ? "va" : ""}`,
        de: van,
      };
    }),
    pie: fijo
      ? ""
      : `${confirma({ tibicena: tranquila ? "Tocar a" : "Llevarnos a", zahori: "Descubrir", santiguadora: "Proteger", cabrero: "Sospecho de", vecino: "Sospecho de", guanarteme: "Sospecho de", comadre: "Sospecho de", yerbera: hierba ? "Echar a" : "Sospecho de" }[p.rol], ya ? "Toca para cambiar" : "Toca a alguien")}${hierba ? '<button type="button" data-nada="noche">Hoy no</button>' : ""}`,
  };
}
/* quién ha salido: su cara, y luego la carta se da la vuelta y se ve qué era */
const SALE = 1.1;
function salen(ids: Id[]) {
  return `<div class="salen ${ids.length > 1 ? "varios" : ""}">${ids
    .map((id, i) => {
      const r = J().fuera.find((x) => x.id === id)?.rol,
        t = SALE + i * 0.9,
        foto = `<span class="quienes">${personaDe(id)}<b>${quien(id)}</b></span>`;
      return r
        ? volteo(
            foto,
            `<span class="quienes ${r === "tibicena" ? "malo" : "bueno"}">${PAPEL_NOCHE[r]}<b>${NOMBRE_NOCHE[r]}</b></span>`,
            t,
            "gorda",
          )
        : `<span class="volteo gorda fija"><span class="vd">${foto}</span></span>`;
    })
    .join("")}</div>${tarda(
    `<p>${ids
      .map((id) => {
        const r = J().fuera.find((x) => x.id === id)?.rol;
        return r
          ? `<b>${quien(id)}</b> ${id === E.myPeer ? "eras" : "era"} ${minus(r)}`
          : `<b>${quien(id)}</b> ${id === E.myPeer ? "te vas" : "se va"}`;
      })
      .join(". ")}</p>`,
    SALE + ids.length * 0.9 - 0.3,
  )}`;
}
const cae = (id: Id) => (J().ult?.ids.includes(id) ? "cae" : "");
function fase(): Fase {
  const j = J(),
    yo = E.myPeer,
    p = P(),
    ids = j.ult?.ids || [],
    hecho = j.listos.includes(yo),
    a = (L: Id[]) => (L.length === 1 && L[0] === yo ? "ti" : nombres(L));
  switch (j.f) {
    case "carta":
      return {
        titulo: "Mira quién eres",
        centro: juego() ? carta(true) : "<p>Cada uno está mirando su carta.</p>",
        gente: corro((id) => ({ lista: j.listos.includes(id) })),
        pie: juego()
          ? hecho
            ? nota("Esperando a los demás…")
            : '<button type="button" class="pri big" data-ja="visto">Ya sé quién soy</button>'
          : mira(),
      };
    case "noche":
      return noche();
    case "amanecer":
      return {
        titulo: ids.length ? `Amanece y falta${ids.length > 1 ? "n" : ""}…` : "Amanece y no falta nadie",
        centro: ids.length
          ? salen(ids)
          : `<p>${nocheTranquila(j) ? "La primera noche ha sido tranquila, pero se han oído aullidos." : "Esta noche no han podido con nadie."}</p>`,
        gente: corro((id) => ({ cls: cae(id) })),
      };
    case "dia":
      return {
        titulo: `Día ${j.n}: ¿quién es tibicena?`,
        centro: `<p>Habladlo entre todos. Luego se vota.</p>${reparto(j.papeles)}`,
        gente: corro(),
        pie: vivo() ? "" : mira(),
        sigue: "Votar ya",
      };
    case "voto":
      return {
        titulo: "¿A quién echáis?",
        centro: `<p>${!vivo() ? "El pueblo está votando." : hecho ? (p?.voto ? `Has votado a <b>${lista([p.voto])}</b>.` : "Has votado que no se vaya nadie.") : "Toca a quien creas que es tibicena. Si hay empate, no se va nadie."}</p>`,
        gente: corro((id) => ({
          lista: j.listos.includes(id),
          cls: p?.voto === id ? "va" : "",
          toca: vivo() && !hecho && id !== yo,
        })),
        pie: !vivo()
          ? mira()
          : hecho
            ? nota("Esperando a los demás…")
            : `${confirma("Votar a", "Toca a alguien")}<button type="button" data-nada="voto">A nadie</button>`,
      };
    case "recuento": {
      const nadie = j.cuenta?.[""] || 0;
      return {
        titulo: ids.length ? "El pueblo ha decidido" : "Hoy no se va nadie",
        centro: `${ids.length ? salen(ids) : "<p>No ha habido acuerdo.</p>"}${nadie ? `<p class="nadie">A nadie: <b>${nadie}</b></p>` : ""}`,
        gente: hilos() + corro((id) => ({ num: j.cuenta?.[id], cls: cae(id) })),
      };
    }
    case "cabrero": {
      const mio = j.cab === yo;
      return {
        titulo: mio ? "Eras el Cabrero" : `${pname(j.cab)} era el Cabrero`,
        centro: `${cara("cabrero")}<p>${mio ? "Antes de irte, <b>llévate a alguien contigo</b>." : "Antes de irse, puede llevarse a alguien."}</p>`,
        gente: corro(() => ({ toca: mio })),
        pie: mio
          ? `${confirma("Llevarme a", "Toca a alguien")}<button type="button" data-nada="lleva">A nadie</button>`
          : "",
      };
    }
    case "disparo":
      return {
        titulo: ids.length ? `El Cabrero se lleva a ${a(ids)}` : "El Cabrero se va solo",
        centro: ids.length ? salen(ids) : "<p>No se ha llevado a nadie.</p>",
        gente: corro((id) => ({ cls: cae(id) })),
      };
    default: {
      const L = E.sala.ord.filter((id) => j.todos[id] === "tibicena");
      return {
        titulo: j.gana === "pueblo" ? "¡El pueblo se salva!" : "Ganan los tibicenas",
        centro: `${cara("tibicena")}<p>${L.length > 1 ? "Los tibicenas eran" : L[0] === yo ? "El tibicena eras" : "El tibicena era"} <b>${lista(L)}</b></p>`,
        gente: corro((id) => ({
          nota: NOMBRE_NOCHE[j.todos[id]],
          cls: j.todos[id] === "tibicena" ? "malo" : "",
        })),
        pie: "<!--mandos-->",
      };
    }
  }
}
const cronica = () =>
  J().fuera.length
    ? `<p class="lbl">Quién se ha ido</p><ol class="cronica">${J()
        .fuera.map(
          (f) =>
            `<li><b>${quien(f.id)}</b> ${{ noche: `Noche ${f.n}`, voto: `Día ${f.n}, por votación`, cabrero: `Día ${f.n}, con el Cabrero` }[f.como]}${f.rol ? `. Era ${minus(f.rol)}` : ""}</li>`,
        )
        .join("")}</ol>`
    : "";

function vista(): Marco {
  const j = J(),
    k = j.f + j.n;
  if (toque.clave !== k) Object.assign(toque, { clave: k, id: "" });
  if (toque.id && !j.vivos.includes(toque.id)) toque.id = "";
  const x = fase(),
    oscuro = j.f === "noche" || j.f === "carta" || (j.f === "fin" && j.gana === "tibicenas"),
    mia = juego() && vivo() && j.f !== "carta" && j.f !== "fin" ? carta(false) : "";
  return {
    meta: "",
    titulo: "",
    entera: true,
    sigue: x.sigue,
    cuerpo: `<div class="pueblo escena ${oscuro ? "oscuro" : ""} n${E.sala.ord.length}"><div class="arriba"><div class="letrero"><b>${esc(x.titulo)}</b>${j.en ? `<div class="bar" data-st="${j.st}" data-en="${j.en}"><b></b></div>` : ""}</div><!--falta--></div><div class="ruedo">${x.gente}<div class="centro">${x.centro}</div></div><div class="abajoT">${mia}<div class="hacer">${x.pie || ""}${x.sigue ? "<!--mandos-->" : ""}</div></div>${botonMenu()}</div>`,
    panel: `<p class="lbl">En esta partida</p>${reparto(j.papeles)}${cronica()}`,
  };
}
const aullido = () => {
  tone(330, 0.5, { g: 0.05 });
  tone(494, 0.9, { g: 0.05, at: 0.35 });
  tone(392, 0.7, { g: 0.035, at: 1.1 });
};

/* ---- en la sala: qué personajes entran ---- */
function eligePersonajes(dis: string) {
  const s = E.sala.set,
    n = Math.max(5, E.sala.ord.length),
    L = papelesNoche(n, s),
    fuera = PERSONAJES.filter((p) => s[p.set] === "si" && !L.includes(p.rol)),
    t = L.filter((x) => x === "tibicena").length;
  return pestanas("pj", [
    [
      "Quiénes",
      `<p class="lbl">Personajes <span class="cnt">toca para ponerlos o quitarlos</span></p><div class="elenco">${PERSONAJES.map(
        ({ set, rol, n: k }) => {
          const si = s[set] === "si";
          return `<button type="button" ${dis} data-set="${set}" data-v="${si ? "no" : "si"}" class="${si ? "sel" : ""}" aria-pressed="${si}">${cara(rol)}<b>${k > 1 ? "Las Comadres" : NOMBRE_NOCHE[rol]}</b><small>${HACE[rol][0]}</small><i>${si ? "✓" : ""}</i></button>`;
        },
      ).join("")}</div>`,
    ],
    [
      "Cuántos y reparto",
      `<p class="lbl">Tibicenas</p><div class="seg" role="group" aria-label="Cuántos tibicenas">${[
        ["0", "Según seáis"],
        ["1", "1"],
        ["2", "2"],
        ["3", "3"],
      ]
        .map(
          ([v, x]) =>
            `<button ${dis} data-set="tnum" data-v="${v}" class="${String(s.tnum || 0) === v ? "sel" : ""}">${x}</button>`,
        )
        .join(
          "",
        )}</div><div class="asi"><p>Con ${n} personas ${E.sala.ord.length < 5 ? "(el mínimo) " : ""}la partida queda así:</p>${reparto(L)}${fuera.length ? `<p class="aviso">No caben: ${fuera.map((p) => (p.n > 1 ? "las Comadres" : minus(p.rol))).join(", ")}. Hace falta más gente.</p>` : ""}${s.tnum > t ? `<p class="aviso">Con ${n} personas, como mucho ${t} tibicena${t > 1 ? "s" : ""}.</p>` : ""}</div>`,
    ],
  ]);
}

PANTALLAS.tibicenas = {
  charla: true,
  vista,
  antes: eligePersonajes,
  enlaza() {
    const q = (s: string, f: (b: HTMLElement) => void) =>
      document.querySelectorAll<HTMLElement>(".j-tibicenas " + s).forEach(f);
    const accion = { noche: "noche", voto: "voto", cabrero: "lleva" }[J().f];
    q("[data-gen]", (b) => {
      b.onclick = () => {
        toque.id = toque.id === b.dataset.gen ? "" : b.dataset.gen;
        render();
      };
    });
    q("[data-vale]", (b) => {
      b.onclick = () => {
        const to = toque.id;
        toque.id = "";
        act({ t: "jg", a: accion, to });
        render();
      };
    });
    q("[data-nada]", (b) => {
      b.onclick = () => act({ t: "jg", a: b.dataset.nada, to: "" });
    });
  },
  suena(f) {
    const j = J();
    if (f === "carta") sfx.go();
    if (f === "noche") {
      avisa("Cae la noche", vivo() ? "Toca a alguien en tu móvil" : "");
      aullido();
    }
    if (f === "amanecer" || f === "recuento" || f === "disparo") {
      if (!j.ult.ids.length) sfx.reveal();
      else {
        sfx.lose();
        luego(SALE + 0.3, j.ult.ids.includes(E.myPeer) ? sfx.out : sfx.reveal);
      }
    }
    if (f === "voto") avisa("¡A votar!", vivo() ? "¿A quién echáis?" : "");
    if (f === "cabrero") {
      if (j.cab === E.myPeer) avisa("¡Te toca!", "Llévate a alguien contigo");
      else sfx.evt();
    }
    if (f === "dia") sfx.pass();
    if (f === "fin") {
      if (!juego() || (j.todos[E.myPeer] === "tibicena") === (j.gana === "tibicenas")) {
        sfx.win();
        confetti();
      } else sfx.out();
    }
  },
  pasos: `<p>Los <b>tibicenas</b> son los perros demonio de las leyendas de Gran Canaria. Hay alguno entre vosotros, y solo ellos saben quiénes son.</p><ol class="pasos"><li><b>De noche,</b> todos tocáis a alguien en el móvil. Los tibicenas eligen a quién se llevan.</li><li><b>De día,</b> se ve quién falta y lo habláis: acusad, defendeos y mentid si hace falta.</li><li><b>Votáis.</b> Quien más votos tenga se va. Si hay empate, no se va nadie. Y vuelve la noche.</li></ol><p><b>Gana el pueblo</b> si echa a todos los tibicenas. <b>Ganan ellos</b> si llegan a ser tantos como los demás.</p>`,
  ajustes: (segL) => {
    const sn = [
      ["si", "Sí"],
      ["no", "No"],
    ];
    return `<p class="lbl">Primera noche tranquila <span class="cnt">no se llevan a nadie</span></p>${segL("tcal", sn, "Primera noche tranquila")}<p class="lbl">Enseñar el papel de quien se va</p>${segL("tver", sn, "Enseñar el papel de quien se va")}`;
  },
};
