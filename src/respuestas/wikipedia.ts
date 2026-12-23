import type { Busqueda, Condicion, Hallazgo, Mapa, RespuestaWiki, Nivel } from "../tipos";
import { NIVELES } from "../rutas/niveles";
import { $, esc, ls, norm } from "../util";
import { E, alive, myAns, myKeys } from "../estado";
import { act } from "../red/conexion";
import { CONDICIONES, LISTAS, applyExtra, aprendidas, logReject, lookupBase, rejectMsg } from "./listas";
import { clavesDatos, descargas, indiceDatos } from "./datos";
import { aplicaCorreccion, comoSuena, corregidas, corrige, distanciaOSA } from "./corrector";
import { contadores, sfx } from "../sonido/audio";
import { render } from "../vistas/dibujar";

/* buscador en Wikipedia ----------
   Si una respuesta no está en la lista, se busca su artículo en la Wikipedia en español y se mira si la primera
   frase y las categorías encajan con la pregunta. Las visitas del último mes deciden el nivel de rareza.
   Lo que se acepta se guarda: la lista crece con cada partida. */
export const nz = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u200b/g, "");
export const wb = (a: string) => new RegExp("\\b(" + a + ")\\b");
export const BIO = wb(
  "especies?|subespecies?|generos?|familias?|orden|razas?|clase|suborden|infraorden|nombre comun|nombre vulgar|taxon|clado|animal|animales",
);
export const MAM =
  "mamiferos?|marsupial(?:es)?|primates?|felinos?|felidos?|canidos?|canidas?|roedor(?:es)?|cetaceos?|artiodactilos?|perisodactilos?|carnivoros?|bovidos?|cervidos?|mustelidos?|quiropteros?|lagomorfos?|pinnipedos?|macropodidos?|equidos?|ursidos?|murcielagos?|monos?|delfines|ballenas?|focidos?|antilopes?|soricomorfos?";
export const PEZ = "pez|peces|tiburon|tiburones|elasmobranquios?|actinopterigios?|teleosteos?|perciformes";
export const AVE =
  "ave|aves|pajaros?|paseriformes?|paserinas?|accipitriformes?|falconiformes?|psitaciformes?|estrigiformes?|anseriformes?";
export const REP =
  "reptil|reptiles|saurios?|sauropsidos?|serpientes?|ofidios?|lagartos?|lagartijas?|tortugas?|quelonios?|cocodrilos?|crocodilios?|escamosos?|iguanidos?|geconidos?";
export const ANF = "anfibios?|anuros?|ranas?|sapos?|salamandras?|caudados?|urodelos?";
export const INS =
  "insectos?|coleopteros?|lepidopteros?|himenopteros?|dipteros?|hemipteros?|ortopteros?|odonatos?|escarabajos?|mariposas?|polillas?|hormigas?|abejas?|avispas?|neopteros?|dictiopteros?";
export const INV =
  "crustaceos?|moluscos?|cefalopodos?|gasteropodos?|bivalvos?|aracnidos?|aranas?|arañas?|escorpiones?|artropodos?|cnidarios?|medusas?|equinodermos?|anelidos?|gusanos?|poriferos?|invertebrados?|miriapodos?";
export const ANI = wb(
  [MAM, PEZ, AVE, REP, ANF, INS, INV, "dinosaurios?", "vertebrados?", "animales", "fauna"].join("|"),
);
export const TOWN = wb(
  "ciudad|ciudades|municipios?|localidad|localidades|comunas?|villa|pueblo|poblacion|capital|metropoli|freguesia|distrito",
);
export const ESP = wb("espana|espanol|espanola|espanoles|espanolas");
export const PLANT = wb("planta|plantas|arbol|arbusto|flora");
export const PERS = wb("nacid[oa]s?|nacimientos?|fallecid[oa]s?");
export const LATAM = wb(
  "mexico|colombia|argentina|chile|peru|venezuela|ecuador|bolivia|paraguay|uruguay|costa rica|panama|nicaragua|honduras|el salvador|guatemala|cuba|republica dominicana|brasil|puerto rico",
);
export const ASIA = wb(
  "japon|japonesa?|japoneses|china|chinos?|corea|coreana?|coreanos?|tailandia|tailandesa?|vietnam|vietnamita|india|indios?|indonesia|indonesio|malasia|filipinas|filipino|taiwan|asia|asiatica|singapur|nepal|mongolia|laos|camboya",
);
export const DISH = wb(
  "platos?|comidas?|recetas?|preparacion|preparaciones|guisos?|estofados?|sopas?|postres?|dulces?|fideos?|gastronomia|bocadillos?|empanadillas?|ensaladas?|masas?",
);
export const FILM = wb("pelicula|peliculas|filme|largometraje|cortometraje");
export const SERIE = wb("serie|series|telenovela|miniserie|sitcom|comedia de situacion");
export const SING = wb(
  "cantantes?|cantautor|cantautora|cantautores|rapero|rapera|raperos|musicos?|artistas? musical(?:es)?|grupos? (?:de|musical)[a-z ]*|bandas? (?:de|musical)[a-z ]*|dj|disc jockey|duo musical|boy band",
);
export const CLUB = wb(
  "(?:club|clubes|equipos?|entidad|sociedad)(?: \\w+){0,4} (?:de futbol|futbolisticos?|futbolistica)",
);
export const DISNEY = wb("disney|pixar");
export const TV = wb("television|televisiva|televisivo|televisivos|tv");
/* pregunta: [lo que debe cumplirse, lo que no puede aparecer]. Cada condición mira la primera frase y las categorías */
export const REGLAS_WIKI: Mapa<[deben: RegExp[], no: RegExp | null]> = {};
{
  const w = (qs: string, yes: RegExp[], no?: RegExp) =>
    qs.split("|").forEach((q: string) => (REGLAS_WIKI[q] = [yes, no || null]));
  const pais = (q: string, re: string) => w(q, [TOWN, wb(re)], wb("futbolista|rio de|club de futbol"));
  w("Un insecto", [BIO, wb(INS)], PLANT);
  w("Un pájaro", [BIO, wb(AVE)], null);
  w("Un reptil", [BIO, wb(REP)]);
  w("Un pez", [BIO, wb(PEZ)]);
  w("Un dinosaurio", [wb("dinosaurios?")], FILM);
  w("Un mono o primate", [BIO, wb("primates?|monos?|simios?|lemures?|hominidos?|cercopitecidos?")]);
  w("Un ave rapaz", [
    BIO,
    wb(
      "rapaz|rapaces|accipitriformes?|accipitridae|falconiformes?|falconidae|estrigiformes?|strigiformes|strigidae|aguilas?|halcones?|halcon|buitres?|buhos?|lechuzas?",
    ),
  ]);
  w("Una raza de perro", [wb("razas?"), wb("perros?|canina|caninas")]);
  w("Una raza de gato", [wb("razas?"), wb("gatos?|felina|felinas")]);
  w("Un animal que empiece por M", [BIO, ANI], PLANT);
  w("Un animal que no sea mamífero ni pez", [BIO, ANI], wb(MAM + "|" + PEZ + "|planta|plantas"));
  w(
    "Un animal de Australia",
    [BIO, ANI, wb("australia|australiano|australiana|australianos|tasmania|oceania")],
    PLANT,
  );
  w(
    "Un animal de África",
    [BIO, ANI, wb("africa|africano|africana|africanos|madagascar|kenia|tanzania")],
    PLANT,
  );
  w(
    "Un animal de Sudamérica",
    [
      BIO,
      ANI,
      wb(
        "america del sur|sudamerica|sudamericano|suramerica|brasil|argentina|peru|colombia|chile|bolivia|ecuador|venezuela|amazonia|andes|neotropico",
      ),
    ],
    PLANT,
  );
  w("Un animal de Asia", [BIO, ANI, ASIA], PLANT);
  w(
    "Un animal extinguido que no sea un dinosaurio",
    [BIO, ANI, wb("extint[oa]s?|extinguid[oa]s?|prehistoric[oa]s?|fosil|fosiles")],
    wb("dinosaurios?"),
  );
  w(
    "Un animal que viva en el mar",
    [BIO, ANI, wb("marin[oa]s?|oceanos?|mares?|cetaceos?|arrecifes?")],
    PLANT,
  );
  w("Un animal con caparazón o concha", [
    BIO,
    wb(
      "tortugas?|quelonios?|bivalvos?|gasteropodos?|armadillos?|cangrejos?|decapodos?|galapagos?|caracol|caracoles",
    ),
  ]);
  w("Un animal que ponga huevos", [BIO, wb([PEZ, AVE, REP, ANF, INS, "monotremas?"].join("|"))], PLANT);
  pais("Una ciudad de Italia", "italia|italiana");
  pais("Una ciudad de Francia", "francia|francesa");
  pais("Una ciudad de Alemania", "alemania|alemana");
  pais("Una ciudad de Portugal", "portugal|portuguesa");
  pais("Una ciudad de Reino Unido", "reino unido|inglaterra|escocia|gales|irlanda del norte");
  pais("Una ciudad de Estados Unidos", "estados unidos|estadounidense");
  w("Una ciudad de América Latina", [TOWN, LATAM]);
  pais("Una ciudad de Andalucía", "andalucia|almeria|cadiz|cordoba|granada|huelva|jaen|malaga|sevilla");
  w(
    "Una ciudad española que no sea capital de provincia",
    [TOWN, ESP],
    wb("capital de la provincia|capitales de provincia[a-z ]*"),
  );
  w("Un municipio de Canarias", [wb("municipios?"), wb("canarias|las palmas|santa cruz de tenerife")]);
  w("Un pueblo o sitio de Tenerife", [wb("tenerife")], PERS);
  w(
    "Un pueblo o barrio de Gran Canaria",
    [
      wb("municipios?|barrio|barrios|localidad|localidades|entidad|entidades|pueblo|pago|caserio|nucleo"),
      wb("gran canaria"),
    ],
    PERS,
  );
  w("Una isla", [wb("isla|islas|islote|atolon")], PERS);
  w("Un río", [wb("rio|rios|afluente|afluentes")], TOWN);
  w(
    "Una montaña o volcán",
    [wb("montana|montanas|volcan|volcanes|cumbre|pico|picos|cerro|monte|estratovolcan|macizo|ochomiles")],
    TOWN,
  );
  w("Un mar u océano", [wb("mar|mares|oceano|oceanos")], wb("ciudad|municipio|pelicula|nacidos"));
  w(
    "Un monumento famoso",
    [
      wb(
        "monumentos?|templos?|catedral|catedrales|castillos?|palacios?|torres?|estatuas?|basilicas?|piramides?|arcos?|patrimonio de la humanidad|teatros?|puentes?|mausoleo",
      ),
    ],
    PERS,
  );
  w("Una playa de Canarias", [
    wb("playas?|cala"),
    wb("canarias|gran canaria|tenerife|lanzarote|fuerteventura|la palma|la gomera|el hierro|la graciosa"),
  ]);
  w("Una montaña, roque o volcán de Canarias", [
    wb("montanas?|roques?|volcan|volcanes|picos?|macizo|caldera"),
    wb("canarias|gran canaria|tenerife|lanzarote|fuerteventura|la palma|la gomera|el hierro"),
  ]);
  w("Una isla o islote de Canarias", [wb("islas?|islotes?"), wb("canarias")], PERS);
  const lug = (q: string, re: string) =>
    w(
      q,
      [
        wb(
          "parques?|plazas?|calles?|avenidas?|museos?|edificios?|rascacielos|estacion|barrios?|teatros?|puentes?|iglesias?|estadios?|monumentos?|palacios?|catedral|mercados?|jardines|distritos?|playas?|torres?",
        ),
        wb(re),
      ],
      PERS,
    );
  lug("Un sitio famoso de Madrid", "madrid");
  lug("Un sitio famoso de Nueva York", "nueva york|manhattan|brooklyn");
  lug("Un sitio famoso de Barcelona", "barcelona");
  lug("Un sitio famoso de París", "paris");
  w("Un parque de atracciones o parque temático", [
    wb("parques? (?:de atracciones|tematicos?|de diversiones|acuaticos?|de ocio)"),
  ]);
  w(
    "Un paisaje natural famoso",
    [
      wb(
        "parque nacional|parques nacionales|canon|glaciar|cataratas?|desierto|lago|valle|cascadas?|bahia|fiordo|reserva natural|patrimonio de la humanidad|formacion|cuevas?|salar",
      ),
    ],
    PERS,
  );
  w("Un futbolista español", [wb("futbolistas?"), ESP]);
  w(
    "Un futbolista extranjero",
    [wb("futbolistas?")],
    wb("futbolistas de espana|futbolista espanol|futbolistas de la seleccion de futbol de espana"),
  );
  w("Un jugador de la UD Las Palmas", [wb("futbolistas?"), wb("ud las palmas|union deportiva las palmas")]);
  w("Un entrenador de fútbol", [wb("entrenador(?:es)?|director tecnico"), wb("futbol")]);
  w("Un equipo de fútbol extranjero", [CLUB], ESP);
  w("Un equipo de fútbol español", [CLUB, ESP], wb("futbolista espanol"));
  w("Un equipo de baloncesto", [wb("equipos?|club|clubes|franquicia"), wb("baloncesto|nba")], PERS);
  w("Un jugador de baloncesto español", [wb("baloncestistas?|jugador de baloncesto"), ESP]);
  w("Un jugador de la NBA", [wb("baloncestistas?|jugador de baloncesto|exjugador"), wb("nba")]);
  w("Un tenista", [wb("tenistas?")]);
  w("Un ciclista", [wb("ciclistas?")]);
  w("Un piloto de F1 o MotoGP", [
    wb("pilotos?|motociclistas?|motociclismo"),
    wb("formula 1|motogp|motociclismo|500 cc"),
  ]);
  w(
    "Un deportista español que no sea futbolista",
    [
      PERS,
      ESP,
      wb(
        "deportistas?|atletas?|nadador|nadadora|tenista|ciclista|baloncestista|piloto|gimnasta|boxeador|jugadora?|patinador|patinadora|judoca|golfista|regatista|esquiador|motociclista|piraguista|yudoca|karateca|balonmanista",
      ),
    ],
    wb("futbolistas?"),
  );
  w("Una deportista española", [
    wb(
      "deportista|futbolista|atleta|nadadora|tenista|ciclista|baloncestista|gimnasta|jugadora|patinadora|judoca|golfista|regatista|piraguista|badminton",
    ),
    wb("espanola|deportistas femeninas de espana|futbolistas femeninas de espana|espanolas"),
  ]);
  w(
    "Un deportista canario",
    [
      wb(
        "deportistas?|futbolistas?|atleta|nadador|nadadora|tenista|ciclista|baloncestista|luchador|jugadora?|regatista|surfista|windsurfista",
      ),
      wb("las palmas|canari[oa]s?|gran canaria|tenerife|lanzarote|fuerteventura"),
    ],
    CLUB,
  );
  w("Un estadio de fútbol", [wb("estadios?"), wb("futbol")]);
  w(
    "Una competición o torneo deportivo",
    [wb("competicion|competiciones|torneos?|campeonatos?|copas?|liga|ligas|carrera|gran premio|maraton")],
    PERS,
  );
  w(
    "Un deporte de motor o con vehículo",
    [wb("automovilismo|motociclismo|deportes? de motor|modalidad automovilistica|ciclismo")],
    PERS,
  );
  const DEP = wb("deportes?|modalidad|modalidades|disciplina|disciplinas|juego"),
    dep = (q: string, re: string) => w(q, [DEP, wb(re)], PERS);
  dep("Un deporte de equipo", "equipos?|conjunto");
  dep("Un deporte con pelota", "pelota|balon|bola");
  dep("Un deporte acuático", "agua|acuatic[oa]s?|nautic[oa]s?|mar|olas|natacion");
  dep("Un deporte de contacto o de lucha", "lucha|combate|contacto|artes? marcial(?:es)?|marciales");
  dep("Un deporte de invierno", "nieve|hielo|invierno|esqui");
  w("Un deporte olímpico", [DEP, wb("olimpic[oa]s?")], PERS);
  w("Un cantante de reguetón", [SING, wb("regueton|reggaeton|trap latino|musica urbana")]);
  w("Un rapero o rapera española", [wb("raperos?|raperas?|rap|hip hop|trap"), ESP]);
  w("Un cantante o grupo español", [SING, ESP]);
  w("Un cantante o grupo extranjero", [SING], ESP);
  w("Un cantante o grupo canario", [
    SING,
    wb("canari[oa]s?|las palmas|tenerife|gran canaria|lanzarote|fuerteventura"),
  ]);
  w("Un grupo de música", [
    wb(
      "(?:grupos?|bandas?|duo|trio|boy band|girl group)(?: \\w+){0,4} (?:musica|rock|pop|punk|metal|heavy|rap|musical|musicales|indie|ska|reggae|folk|hip)",
    ),
  ]);
  w("Una canción o cantante de Eurovisión", [wb("eurovision")]);
  w("Una serie de Netflix", [SERIE, wb("netflix")]);
  w("Una película de Disney o Pixar", [FILM, DISNEY]);
  w("Una película de miedo", [FILM, wb("terror")]);
  w("Una película española", [FILM, ESP]);
  w("Una película de Navidad", [FILM, wb("navidad|navidenas?|navidenos?")]);
  w("Una serie española", [SERIE, ESP]);
  w("Un programa de la tele española", [
    wb("programas?|concurso|concursos|magacin|magazine|informativo|reality show|talk show"),
    TV,
    ESP,
  ]);
  w("Una saga de películas", [
    wb("sagas?|franquicias?|series? de peliculas|trilogias?|serie cinematografica"),
  ]);
  w("Una serie de dibujos de los 80 o 90", [
    SERIE,
    wb("animada|animacion|anime|dibujos"),
    wb("19[89]\\d|anos 1980|anos 1990"),
  ]);
  const per = (q: string, re: RegExp) => w(q, [wb("personajes?"), re], null);
  per("Un personaje de Harry Potter", wb("harry potter|rowling"));
  per("Un personaje de Star Wars", wb("star wars"));
  per("Un personaje de Disney", DISNEY);
  per("Un personaje de Los Simpson", wb("los simpson"));
  per("Un personaje de videojuego", wb("videojuegos?"));
  per("Un personaje de dibujos animados", wb("animad[oa]s?|animacion|anime|manga|dibujos"));
  per("Un superhéroe", wb("superheroes?|superheroinas?|marvel|dc comics"));
  per("Un villano de película", wb("villan[oa]s?|antagonistas?|asesinos? ficticios?"));
  w("Un Pokémon", [wb("pokemon")], FILM);
  w("Un anime o personaje de anime", [wb("anime|manga")], wb("actriz|seiyu"));
  w("Un videojuego", [wb("videojuegos?")], wb("personajes?|empresa|compania|desarrolladora|programador"));
  w("Un juego de mesa", [wb("juegos? de (?:mesa|tablero|cartas|dados)")]);
  w("Un juego de cartas", [wb("juegos? de (?:cartas|naipes)")]);
  w("Un youtuber o streamer", [
    wb("youtubers?|streamers?|youtube|twitch|influencers?|creador(?:a)? de contenido"),
    PERS,
  ]);
  w(
    "Un instrumento musical",
    [
      wb("instrumentos?"),
      wb("musical|musicales|percusion|viento|cuerda|membranofono|idiofono|cordofono|aerofono"),
    ],
    PERS,
  );
  w("Un baile o estilo de baile", [wb("bailes?|danzas?")], PERS);
  w(
    "Un género musical",
    [
      wb("generos? musicales?|generos?|estilos? musical(?:es)?|subgeneros?|formas? musical(?:es)?"),
      wb("musical|musicales|musica"),
    ],
    PERS,
  );
  w("Un pintor", [wb("pintor|pintora|pintores|pintoras")]);
  w("Un escritor o escritora", [
    wb("escritora?|escritores|escritoras|novelistas?|poetas?|dramaturg[oa]s?|cuentistas?|ensayistas?"),
  ]);
  w("Un científico o inventor", [
    PERS,
    wb(
      "cientific[oa]s?|inventora?|inventores|fisic[oa]s?|quimic[oa]s?|biolog[oa]s?|matematic[oa]s?|astronom[oa]s?|ingenier[oa]s?|medic[oa]s?|naturalistas?",
    ),
  ]);
  w(
    "Un personaje histórico",
    [
      wb(
        "fallecid[oa]s?|politic[oa]s?|militar|militares|rey|reina|emperador|emperatriz|faraon|filosof[oa]|explorador|navegante|conquistador|revolucionari[oa]|presidente",
      ),
    ],
    wb("personaje ficticio|pelicula|futbolista"),
  );
  w(
    "Un actor o actriz de Hollywood",
    [
      wb("actor|actriz|actores|actrices"),
      wb("estadounidenses?|estados unidos|britanic[oa]s?|canadienses?|australian[oa]s?|oscar|cine"),
    ],
    wb("actores de cine de espana|actrices de cine de espana"),
  );
  w("Un humorista o cómico español", [wb("humoristas?|comic[oa]s?|monologuistas?"), ESP]);
  w("Un presentador o presentadora de la tele", [
    wb("presentador(?:a|es|as)?|periodistas? de television|locutor|locutora"),
  ]);
  w(
    "Un dios o personaje mitológico",
    [wb("mitologia|dios|diosa|dioses|diosas|mitologic[oa]s?|deidad|deidades|titanes?|heroes?")],
    wb("pelicula|videojuego"),
  );
  w(
    "Un libro famoso",
    [wb("novelas?|libros?|obra literaria|ensayos?|poema epico|cuentos?|obras? de teatro|autobiografia")],
    PERS,
  );
  w(
    "Un personaje de cuento infantil",
    [wb("cuentos?|personajes?"), wb("cuentos?|infantil|infantiles|hermanos grimm|perrault|andersen|hadas")],
    PERS,
  );
  w(
    "Un cuadro o escultura famosa",
    [wb("cuadros?|pinturas?|esculturas?|oleo|fresco|estatuas?|lienzo|retrato|grabado")],
    PERS,
  );
  w("Una marca de coches", [
    wb("automoviles|automovil|coches|automotriz|automovilisticos?|vehiculos"),
    wb("fabricantes?|marcas?|empresas?|compania"),
  ]);
  w("Una marca de ropa", [
    wb("marcas?|empresas?|compania|firma|casa de moda|cadena"),
    wb("ropa|moda|calzado|textil|textiles|prendas"),
  ]);
  w("Una marca de ropa deportiva", [wb("marcas?|empresas?|compania|fabricante"), wb("deportiv[oa]s?")]);
  w("Una marca de cerveza", [
    wb("cervezas?|cerveceras?|cerveceria"),
    wb("marcas?|empresas?|compania|producida|elaborada|fabricada|cervecera|cerveceras"),
  ]);
  w("Una marca de móvil", [
    wb("telefonos?|smartphones?|moviles|telefonia"),
    wb("marcas?|empresas?|compania|fabricantes?"),
  ]);
  w("Una marca de tecnología", [
    wb("tecnologia|tecnologica|electronica|informatica|software|hardware|semiconductores"),
    wb("marcas?|empresas?|compania|multinacional|corporacion"),
  ]);
  w(
    "Una marca de refresco o zumo",
    [wb("refrescos?|bebidas?|gaseosas?|zumos?"), wb("marcas?|empresas?|bebidas? gaseosas?|refrescos?")],
    wb("alcoholicas?"),
  );
  w("Una marca de chocolate o chocolatina", [wb("chocolates?|chocolatinas?|chocolatera")], PERS);
  w("Una herramienta", [wb("herramientas?")], PERS);
  w("Un electrodoméstico", [wb("electrodomesticos?")]);
  w("Un mueble", [wb("muebles?|mobiliario|asiento")], PERS);
  w(
    "Un medio de transporte",
    [wb("vehiculos?|medios? de transporte|transporte|embarcacion|embarcaciones|aeronave|barco|carruajes?")],
    PERS,
  );
  w("Un juguete", [wb("juguetes?|munec[oa]s?")]);
  w(
    "Una profesión",
    [wb("profesion|profesiones|profesional|oficios?|ocupacion|ocupaciones|especialista")],
    PERS,
  );
  w("Un idioma", [wb("idiomas?|lenguas?|dialectos?")], wb("nacidos|pelicula|organo"));
  w("Una emoción", [wb("emocion|emociones|sentimientos?|estado emocional|estado afectivo")], FILM);
  w("Un queso|Un tipo de queso", [wb("quesos?")], PERS);
  w("Un tipo de pasta", [wb("pastas?"), wb("italia|italianas?|alimenticias?|harina|gastronomia")]);
  w("Una salsa", [wb("salsas?|aderezos?|condimentos?")], wb("genero musical|cantante|baile"));
  w("Un plato italiano", [DISH, wb("italia|italian[oa]s?|napolitan[oa]|sicilian[oa]|lombardia")], PERS);
  w("Un plato de comida mexicana", [DISH, wb("mexico|mexican[oa]s?")], PERS);
  w("Un plato de comida asiática", [DISH, ASIA], PERS);
  w(
    "Un plato típico español",
    [
      DISH,
      wb(
        "espana|espanol|espanola|andalucia|galicia|cataluna|valencia|valenciana|asturias|vasca|vasco|aragon|castilla|extremadura|murcia|canarias|madrid|navarra|cantabria",
      ),
    ],
    PERS,
  );
  w("Una comida típica canaria|Un dulce o postre canario", [DISH, wb("canarias|canaria|canario")], PERS);
  w("Un embutido", [wb("embutidos?|salchichas?|fiambres?|embutida")], PERS);
  w("Un postre", [wb("postres?|dulces?|pastel|pasteles|tartas?|reposteria|helados?|confiteria")], PERS);
  w("Un tipo de sopa o caldo", [wb("sopas?|caldos?|cremas? de|consome")], PERS);
  w("Un tipo de pan o bollo", [wb("pan|panes|bollos?|bolleria|panecillo")], PERS);
  w("Una especia o condimento", [wb("especias?|condimentos?|condimentar|aderezos?")], PERS);
  w("Una galleta o marca de galletas", [wb("galletas?")], PERS);
  w("Un marisco", [wb("crustaceos?|bivalvos?|moluscos?|decapodos?|mariscos?")]);
  w("Un pescado que se coma", [
    wb(PEZ),
    wb("comercial|gastronomia|pesca|consumo|culinari[oa]|comestibles?|carne"),
  ]);
  w("Una fruta tropical", [wb("frutos?|frutas?"), wb("tropical|tropicales|tropicos")]);
  w("Un fruto seco o semilla", [wb("frutos? secos?|semillas? comestibles?|nueces|nuez")]);
  w("Una consola de videojuegos", [wb("consolas?|videoconsolas?")], PERS);
  w(
    "Una plataforma de streaming",
    [wb("streaming|video bajo demanda|transmision|emision en continuo")],
    PERS,
  );
  w("Una página web famosa", [wb("sitios? web|paginas? web|portal|buscador|red social|plataforma")], PERS);
  w("Una red social o app", [wb("red social|redes sociales|aplicacion|aplicaciones|mensajeria|app")], PERS);
  w(
    "Una app que no sea una red social",
    [wb("aplicacion|aplicaciones|app|software")],
    wb("red social|redes sociales|nacidos"),
  );
  w(
    "Una palabra de informática o internet",
    [
      wb(
        "informatic[oa]s?|internet|computacion|computadoras?|ordenador|ordenadores|software|web|programacion",
      ),
    ],
    PERS,
  );
  w("Una carrera universitaria", [wb("ciencia|disciplina|estudio|ingenieria|profesion|rama")], PERS);
}
/* preguntas de vocabulario: se miran en el Wikcionario */
export const REGLAS_DICCIONARIO: Mapa<Condicion> = {
  "Una palabra acabada en -ción": (a: string) => /^[a-z]{2,}cion$/.test(nz(a)),
  "Una palabra de 3 letras": (a: string) =>
    /^[a-zñ]{3}$/i.test(a.normalize("NFC").replace(/[áéíóúü]/gi, "a")),
  "Una palabra que rime con «cohete»": (a: string) => /^[a-z]*[a-z]ete$/.test(nz(a)),
};
export const cacheWiki = new Map<string, Hallazgo | null>();
export let busqueda: Busqueda = null;
export const canWiki = (q: string) =>
  E.sala?.set?.wiki !== "no" && !!(REGLAS_WIKI[q] || REGLAS_DICCIONARIO[q]) && navigator.onLine !== false;
export async function getJ(host: string, p: Mapa<string>): Promise<RespuestaWiki> {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(
      `https://${host}/w/api.php?` +
        new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", ...p }),
      { signal: c.signal, referrerPolicy: "origin" },
    );
    if (!r.ok) throw 0;
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}
export const bare = (t: string) => String(t).replace(/\s*\(.*\)\s*$/, "");
export const same = (a: string, b: string) => {
  const x = norm(a).replace(/ /g, ""),
    y = norm(b).replace(/ /g, "");
  return (
    !!x &&
    (x === y ||
      (x.length >= 4 && comoSuena(x) === comoSuena(y)) ||
      (x.length >= 6 && distanciaOSA(x, y, 1) <= 1))
  );
};
/* juzga lo que devuelve Wikipedia: null si nada encaja */
export function wikiJudge(q: string, ans: string, j: RespuestaWiki): Hallazgo | null {
  const R = REGLAS_WIKI[q],
    Q = j?.query;
  if (!R || !Q?.pages) return null;
  const from: Mapa<string[]> = {};
  for (const r of [...(Q.redirects || []), ...(Q.normalized || [])]) (from[r.to] ??= []).push(r.from);
  let best: Hallazgo | null = null;
  for (const p of Q.pages) {
    if (p.missing || (p.pageprops && "disambiguation" in p.pageprops)) continue;
    const names = [p.title, ...(from[p.title] || [])];
    const nm = names
      .map(bare)
      .filter((n) => same(n, ans))
      .sort((a, b) => Number(norm(b) === norm(ans)) - Number(norm(a) === norm(ans)))[0];
    if (!nm) continue;
    const T = nz(
      (p.extract || "").slice(0, 700) +
        " | " +
        (p.categories || []).map((c) => String(c.title).replace(/^[^:]*:/, "")).join(" | "),
    );
    if (
      (R[0][0] === BIO && (FILM.test(T) || SERIE.test(T))) ||
      !R[0].every((r) => r.test(T)) ||
      (R[1] && R[1].test(T))
    )
      continue;
    const pv = p.pageviews ? Object.values(p.pageviews).reduce<number>((a, b) => a + (+b || 0), 0) : null,
      t = pv == null ? 4 : pv >= 45000 ? 3 : pv >= 6000 ? 4 : 5;
    if (!best || (pv || 0) > best.v) best = { t, title: p.title, nm, v: pv || 0 };
  }
  return best;
}
export async function wikiFind(q: string, ans: string): Promise<Hallazgo | null> {
  const key = q + "|" + norm(ans);
  if (cacheWiki.has(key)) return cacheWiki.get(key);
  if (CONDICIONES[q] && !CONDICIONES[q](ans)) return null;
  let r: Hallazgo | null = null;
  if (REGLAS_DICCIONARIO[q]) {
    const w = ans.trim().toLowerCase();
    if (!REGLAS_DICCIONARIO[q](w)) {
      cacheWiki.set(key, null);
      return null;
    }
    const j = await getJ("es.wiktionary.org", {
      titles: w,
      prop: "categories",
      cllimit: "100",
      redirects: "1",
    });
    if (
      (j?.query?.pages || []).some(
        (p) => !p.missing && (p.categories || []).some((c) => /:(ES:|Español)/.test(c.title)),
      )
    )
      r = { t: 4, title: w };
  } else {
    const P = {
      redirects: "1",
      prop: "extracts|categories|pageprops|pageviews",
      exintro: "1",
      explaintext: "1",
      exsentences: "2",
      exlimit: "max",
      cllimit: "max",
      clshow: "!hidden",
      ppprop: "disambiguation",
      pvipdays: "30",
    };
    r = wikiJudge(
      q,
      ans,
      await getJ("es.wikipedia.org", {
        ...P,
        generator: "prefixsearch",
        gpssearch: ans,
        gpslimit: "8",
        gpsnamespace: "0",
      }),
    );
    // por si está escrito con otra forma o una errata
    if (!r && norm(ans).length >= 5)
      r = wikiJudge(
        q,
        ans,
        await getJ("es.wikipedia.org", {
          ...P,
          generator: "search",
          gsrsearch: ans,
          gsrlimit: "5",
          gsrnamespace: "0",
        }),
      );
  }
  cacheWiki.set(key, r);
  return r;
}
/* aprende una respuesta con su nivel. Se guarda en este móvil */
export function learn(q: string, a: string, t: string | number) {
  a = String(a).trim().replace(/\t/g, " ").slice(0, 40);
  t = [3, 4, 5].includes(+t) ? +t : 3;
  if (!LISTAS[q] || !norm(a)) return false;
  const L = (aprendidas[q] ??= []);
  if (!LISTAS[q].has(norm(a)) && L.length < 300) {
    L.push(a + "\t" + t);
    ls.set("carrera.extra", aprendidas);
  }
  applyExtra({ [q]: [a + "\t" + t] });
  return true;
}
/* respuesta fuera de la lista: buscar, y si no se puede comprobar, ofrecer el voto del grupo */
/* descargas por las que ya se ha esperado una vez */
const esperadas = new WeakSet<Promise<void>>();
export function offList(v: string, form: string, extra: string) {
  const q = E.sala.qt,
    again = busqueda && busqueda.said === norm(v) && busqueda.q === q;
  if (descargas[q] != null && !clavesDatos[q] && indiceDatos?.[q] && !esperadas.has(descargas[q])) {
    const p = descargas[q],
      run = (busqueda = { q, run: v, form, msg: "Comprobando «" + v + "»…" });
    esperadas.add(p);
    avisoBusqueda();
    void Promise.race([p, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (busqueda !== run) return;
      busqueda = null;
      avisoBusqueda();
      if (E.sala?.qt === q && $<HTMLFormElement>(form)) {
        $("#ans").value = v;
        $<HTMLFormElement>(form).requestSubmit();
      }
    });
    return;
  }
  const fx = corrige(q, v),
    sg = fx?.t;
  if (fx?.sure && !again) {
    aplicaCorreccion(v, sg, form);
    return;
  }
  const fail = () => {
    if (sg && !again) {
      contadores.rj++;
      rejectMsg(v, sg, extra);
      if (E.sala.ph === "q") {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sug alt";
        b.textContent = "No, es otra cosa";
        b.onclick = () => {
          E.sugerencia = null;
          busqueda = { said: norm(v), q };
          $("#ans").value = v;
          $<HTMLFormElement>(form).requestSubmit();
        };
        $("#fb").append(" ", b);
      }
      sfx.no();
      return;
    }
    contadores.rj++;
    logReject(q, v);
    busqueda = { said: norm(v), q, no: true };
    rejectMsg(v, null, extra);
    if (E.sala.ph === "q" && alive().length > 1) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sug";
      b.textContent = "Que vote el grupo";
      b.onclick = () => sendVote(v);
      const f = $("#fb");
      f.append(" ", b);
    }
    sfx.no();
  };
  if (!canWiki(q)) return fail();
  const run = (busqueda = { q, run: v, form }),
    same0 = () => busqueda === run && E.sala && E.sala.qt === q && $<HTMLFormElement>(form);
  avisoBusqueda();
  void wikiFind(q, v)
    .catch((): undefined => undefined)
    .then((r) => {
      if (!same0()) {
        if (busqueda === run) busqueda = null;
        return;
      }
      busqueda = null;
      avisoBusqueda();
      if (r) {
        const nm = String(r.nm || "")
            .replace(/[\t,]/g, " ")
            .trim(),
          v2 =
            nm && nm.length <= 40 && norm(nm) !== norm(v) && (!CONDICIONES[q] || CONDICIONES[q](nm)) ? nm : v;
        if (!lookupBase(q, v2)?.t) learn(q, v2, r.t);
        nivelPendiente = { k: norm(v2), t: r.t };
        if (v2 !== v) {
          corregidas.set(q + "|" + norm(v2), v);
          E.ultimaCorreccion = [v, v2];
        }
        const i = $("#ans");
        i.value = v2;
        $<HTMLFormElement>(form).requestSubmit();
      } else {
        $("#ans").value = v;
        fail();
      }
    });
}
export let nivelPendiente: { k: string; t: Nivel } = null;
export const nivelWiki = (v: string) => {
  let t = nivelPendiente && nivelPendiente.k === norm(v) ? nivelPendiente.t : 0;
  nivelPendiente = null;
  if (!t && clavesDatos[E.sala.qt]) {
    const r = lookupBase(E.sala.qt, v);
    if (r?.t && clavesDatos[E.sala.qt].has(r.k)) t = r.t;
  }
  return t;
};
export function avisoBusqueda() {
  const i = $("#ans"),
    fb = $("#fb");
  if (!i || !fb) return;
  const on = !!busqueda?.run;
  i.readOnly = on;
  const b = i.form.querySelector<HTMLElement>(".pri");
  if (b) (b as HTMLButtonElement).disabled = on;
  if (on) {
    i.value = busqueda.run;
    fb.className = "wk";
    fb.textContent = busqueda.msg || "Buscando «" + busqueda.run + "» en Wikipedia…";
  } else if (fb.className === "wk") {
    fb.className = "fbh";
    fb.textContent = "";
  }
}
export function sendVote(v: string) {
  if (E.sala?.ph !== "q") return;
  const k = E.sala.qn + "-" + E.sala.q.r,
    key = norm(v);
  if ((myKeys[E.sala.qn] ??= []).includes(key) || (E.sala.used || []).some((u) => u[0] === key)) return;
  myKeys[E.sala.qn].push(key);
  myAns[k] = v;
  busqueda = null;
  act({ t: "ans", k, a: v, pv: 1, rj: contadores.rj, sg: contadores.sg });
  contadores.rj = 0;
  contadores.sg = 0;
  sfx.ok();
  render();
}
/* página de comprobación: abre el juego con ?prueba al final de la dirección */
export const PRUEBAS = [
  ["Un animal de Australia", "quokka", 1],
  ["Un pez", "pez luna", 1],
  ["Un pez", "Madrid", 0],
  ["Una ciudad de Italia", "Matera", 1],
  ["Una ciudad de Italia", "Lyon", 0],
  ["Un río", "Guadalhorce", 1],
  ["Un futbolista español", "Joaquín Caparrós Camino", 0],
  ["Un futbolista español", "Quini", 1],
  ["Un pintor", "Joaquín Sorolla", 1],
  ["Un instrumento musical", "theremín", 1],
  ["Una película de miedo", "Hereditary", 1],
  ["Una película española", "Celda 211", 1],
  ["Un dinosaurio", "carnotaurus", 1],
  ["Un tipo de queso", "queso Idiazabal", 1],
  ["Un dios o personaje mitológico", "Tezcatlipoca", 1],
  ["Una palabra acabada en -ción", "abdicación", 1],
  ["Una palabra acabada en -ción", "blablación", 0],
  ["Una isla", "Tristán de Acuña", 1],
  ["Un videojuego", "Hollow Knight", 1],
  ["Un tenista", "una lavadora", 0],
];
export async function prueba() {
  const el = $("#app");
  el.innerHTML =
    '<div class="panel" style="max-width:640px;margin:0 auto"><h2 class="h2">Prueba del buscador</h2><p id="prs" class="note">Buscando en Wikipedia…</p><div class="rl" id="prl"></div></div>';
  let ok = 0,
    err = 0,
    ms = 0;
  for (const [q, a, w] of PRUEBAS) {
    const t = performance.now();
    let r,
      f = false;
    try {
      r = await wikiFind(String(q), String(a));
    } catch {
      f = true;
      err++;
    }
    ms += performance.now() - t;
    const good = !f && !!r === !!w;
    if (good) ok++;
    const d = document.createElement("div");
    d.className = "ri";
    d.style.gridTemplateColumns = "1.6em minmax(0,1fr) auto";
    d.innerHTML = `<b style="color:var(--${good ? "green" : "red"})">${good ? "✓" : "✗"}</b><span><b>${esc(a)}</b><br><small>${esc(q)}</small></span><small>${f ? "sin conexión" : r ? esc(NIVELES[r.t].n) : "rechazada"}</small>`;
    $("#prl").append(d);
  }
  $("#prs").innerHTML =
    `<b>${ok} de ${PRUEBAS.length} bien</b>${err ? `, ${err} sin conexión` : ""}. Media: ${(ms / PRUEBAS.length / 1000).toFixed(1).replace(".", ",")} s por búsqueda.`;
}
