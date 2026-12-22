# Informe de los datos de Tunte

Son **59.796 respuestas** para **30 preguntas**, sacadas de fuentes abiertas. De ellas, 56.906 no estaban en las listas escritas a mano.

## Cómo se decide la puntuación

1. Cada respuesta trae un número real: habitantes, personas que se llaman así, hablantes, carreras corridas…
2. Cuanto mayor es ese número, más común es la respuesta y menos metros da. Los datos solo reparten 60, 85 y 100 m; los 10 y 30 m salen siempre de la lista escrita a mano.
3. Los dos cortes (de 60 a 85 y de 85 a 100) se eligen para que coincidan lo más posible con la lista a mano en las respuestas que están en los dos sitios. La mitad menos común se queda siempre en 100 m, salvo en Pokémon, que va por generaciones.
4. Si la medida no ordena bien (menos del 61 % en la columna «Orden»), no se usa para puntuar: todas las respuestas nuevas de esa pregunta valen 85 m.
5. Si una respuesta está en las dos, **manda la lista a mano**.

## Comprobación

- **Orden:** se cogen parejas de respuestas que están en los dos sitios y se mira si la medida y la lista a mano dicen lo mismo sobre cuál es más común. Al azar saldría un 50 %. Es la comprobación más limpia, porque no depende de los cortes.
- **Mismo nivel / un nivel de diferencia:** cuántas caen igual, o como mucho a un nivel. Los cortes se han ajustado con estas mismas respuestas, así que este número sale algo favorecido. Las de 10 y 30 m se cuentan como 60, que es lo más bajo que dan los datos.

| Pregunta | Respuestas | Nuevas | Medida | 60 m desde | 85 m desde | Orden | Mismo nivel | ±1 nivel | En ambas |
|---|--:|--:|---|---|---|--:|--:|--:|--:|
| Una ciudad de Italia | 3.107 | 3.030 | habitantes | 184.732 hab. | 39.260 hab. | 78 % | 62 % | 95 % | 77 |
| Una ciudad de Francia | 3.298 | 3.230 | habitantes | 185.972 hab. | 74.433 hab. | 78 % | 68 % | 93 % | 68 |
| Una ciudad de Alemania | 3.012 | 2.920 | habitantes | 252.668 hab. | 72.940 hab. | 89 % | 76 % | 97 % | 92 |
| Una ciudad de Portugal | 968 | 881 | habitantes | 70.347 hab. | 7.538 hab. | 64 % | 37 % | 98 % | 87 |
| Una ciudad de Reino Unido | 2.380 | 2.297 | habitantes | 323.632 hab. | 30.495 hab. | 74 % | 53 % | 99 % | 83 |
| Una ciudad de Estados Unidos | 3.855 | 3.768 | habitantes | 2.314.157 hab. | 304.391 hab. | 84 % | 69 % | 100 % | 87 |
| Una ciudad de América Latina | 2.474 | 2.375 | habitantes | 1.999.979 hab. | 141.251 hab. | 72 % | 47 % | 98 % | 99 |
| Una ciudad española que no sea capital de provincia | 3.096 | 3.005 | habitantes | 126.589 hab. | 53.049 hab. | 88 % | 79 % | 100 % | 91 |
| Una ciudad de Andalucía | 784 | 656 | habitantes | 29.289 hab. | 10.845 hab. | 87 % | 67 % | 98 % | 128 |
| Un pueblo o sitio de Tenerife | 536 | 457 | habitantes | 9.345 hab. | 1.500 hab. | 75 % | 57 % | 96 % | 79 |
| Un pueblo o barrio de Gran Canaria | 734 | 650 | habitantes | 1.713 hab. | 294 hab. | 71 % | 61 % | 86 % | 84 |
| Una playa de Canarias | 79 | 51 | veces que se nombra en textos en español (escala Zipf) | nivel fijo: 85 m |  | 60 % | 29 % | 100 % | 28 |
| Un río | 1.053 | 997 | veces que se nombra en textos en español (escala Zipf) | nivel fijo: 85 m |  | 58 % | 45 % | 100 % | 56 |
| Una isla | 291 | 251 | veces que se nombra en textos en español (escala Zipf) | frecuencia 3.66 | frecuencia 2.85 | 69 % | 65 % | 98 % | 40 |
| Un mar u océano | 76 | 30 | veces que se nombra en textos en español (escala Zipf) | frecuencia 4.4 | frecuencia 3.78 | 65 % | 48 % | 80 % | 46 |
| Una montaña o volcán | 627 | 596 | veces que se nombra en textos en español (escala Zipf) | frecuencia 2.53 | frecuencia 2.5 | 67 % | 68 % | 84 % | 31 |
| Un paisaje natural famoso | 222 | 215 | veces que se nombra en textos en español (escala Zipf) | frecuencia 3.4 | frecuencia 3.12 | 78 % | 57 % | 100 % | 7 |
| Un nombre de chica que empiece por A | 968 | 813 | personas que se llaman así | 11.458 personas | 76 personas | 83 % | 66 % | 99 % | 155 |
| Un nombre de chico que termine en O | 1.465 | 1.308 | personas que se llaman así | 35.253 personas | 1.386 personas | 81 % | 63 % | 99 % | 157 |
| Un nombre de abuelo o abuela | 1.254 | 1.129 | personas que se llaman así, con más de 55 años de media | 40.176 personas | 4.938 personas | 76 % | 68 % | 94 % | 125 |
| Un nombre de bebé de moda | 1.220 | 1.126 | personas que se llaman así, con menos de 20 años de media | 1.202 personas | 922 personas | 66 % | 63 % | 88 % | 94 |
| Un apellido español | 19.235 | 19.034 | personas que lo tienen de primer apellido | 50.221 personas | 29.033 personas | 99 % | 95 % | 100 % | 201 |
| Una palabra acabada en -ción | 2.275 | 2.120 | uso en textos en español (escala Zipf) | frecuencia 4.78 | frecuencia 3.48 | 81 % | 66 % | 98 % | 155 |
| Una palabra de 3 letras | 470 | 289 | uso en textos en español (escala Zipf) | frecuencia 3.8 | frecuencia 3.62 | 72 % | 69 % | 81 % | 181 |
| Una palabra que rime con «cohete» | 454 | 377 | uso en textos en español (escala Zipf) | frecuencia 1.92 | frecuencia 1.25 | 75 % | 61 % | 97 % | 77 |
| Un idioma | 549 | 415 | hablantes | 79.278.717 hablantes | 567.509 hablantes | 87 % | 71 % | 99 % | 134 |
| Un piloto de F1 o MotoGP | 862 | 808 | carreras corridas, con más peso a podios y victorias | 648 puntos | 117 puntos | 93 % | 89 % | 100 % | 54 |
| Un equipo de fútbol español | 123 | 51 | veces que se nombra en textos en español (escala Zipf) | frecuencia 3.89 | frecuencia 3.53 | 62 % | 40 % | 76 % | 72 |
| Un equipo de fútbol extranjero | 3.305 | 3.189 | veces que se nombra en textos en español (escala Zipf) | nivel fijo: 85 m |  | 47 % | 29 % | 100 % | 116 |
| Un Pokémon | 1.024 | 838 | generación en la que salió | generación 1 | generación 4 | 97 % | 37 % | 100 % | 186 |

**En total** (2.890 respuestas en los dos sitios): el orden coincide en el 82 % de las parejas (sin contar las de nivel fijo), el nivel es el mismo en el 62 % y difiere como mucho en uno en el 96 %.

Preguntas en las que la medida no sirve y se ha puesto nivel fijo: «Una playa de Canarias», «Un río», «Un equipo de fútbol extranjero».

## Ejemplos

| Pregunta | 60 m | 85 m | 100 m |
|---|---|---|---|
| Una ciudad de Italia | Roma, Bolonia, Trieste, Módena | Regio de Calabria, Ragusa, Pordenone, Mantua | Rieti, Sortino, Chiaramonte Gulfi, Sant'Agata sui Due Golfi |
| Una ciudad de Francia | París, Niza, Burdeos, El Havre | Cergy-Pontoise, Orleans, Poitiers, Calais | Béziers, Pézenas, La Ferté-Gaucher, Rosières-en-Santerre |
| Una ciudad de Alemania | Berlín, Bremen, Münster, Kiel | Altona, Schöneberg, Tübingen, Bayreuth | Steglitz, Clausthal-Zellerfeld, Ramstein-Miesenbach, Breitscheid |
| Una ciudad de Portugal | Oporto, Leiría, Queluz, Faro | Algueirão, Barcelos, Caneças, Ericeira | Bonjoia, Aguçadoura, Perelhal, Évora Monte |
| Una ciudad de Reino Unido | Londres, Leeds, Leicester, Nottingham | Islington, Purley, Ashton-under-Lyne, Stratford-upon-Avon | Winsford, Market Drayton, Chipping Norton, New Greens |
| Una ciudad de Estados Unidos | Nueva York, Los Ángeles, Chicago, Houston | Phoenix, Boston, Colorado Springs, Pittsburgh | Saint Paul, Dana Point, Fairview Heights, Del Aire |
| Una ciudad de América Latina | São Paulo, Caracas, Cali, Medellín | Curitiba, Campina Grande, La Romana, Potosí | Cangaiba, San Mateo Atenco, São Fidélis, Rivas |
| Una ciudad española que no sea capital de provincia | Vigo, Cartagena, Alcorcón, Algeciras | Santa Coloma de Gramenet, Fuengirola, Collado Villalba, Siero | Mollet del Vallès, Alaró, Abadín, Sorihuela del Guadalimar |
| Una ciudad de Andalucía | Sevilla, Chiclana de la Frontera, Puerto Real, Rota | Camas, Huércal-Overa, La Carolina, Garrucha | La Palma del Condado, Badolatosa, Jayena, Cumbres de Enmedio |
| Un pueblo o sitio de Tenerife | Santa Cruz de Tenerife, Candelaria, El Rosario, El Sauzal | La Matanza de Acentejo, Ravelo, Callao Salvaje, San Andrés | El Socorro, Asomada, Risco del Perro, Las Cañadas del Teide |
| Un pueblo o barrio de Gran Canaria | Las Palmas de Gran Canaria, Los Giles, Ojos de Garza, Pozo Izquierdo | Montaña los Vélez, Valle de los Nueve Bajo, Lomo Espino, Las Palmeras | Los Corralillos, El Angostillo, Lomo Corcobado, Cañón del Águila |
| Una playa de Canarias | — | El Inglés, Charco de San Lorenzo, Matagorda, El Tamaduste | — |
| Un río | — | Una, Ruki, Kwango, Tekapo | — |
| Una isla | Isla Sur, El Hierro, Isla San Félix, Madagascar | Isla Baker, Isla Burke, Timor, Bora Bora | Isla de Southampton, Isla Terceira, Kunashir, Eiao |
| Un mar u océano | Mar del Norte, Mar Blanco, Mar de Flores, Mar de China Oriental | Mar Amarillo, Océano Pacífico, Mar de Lincoln, Mar del Coral | Mar de China Meridional, Mar interior de Seto, Mar de Weddell, Mar de Savu |
| Una montaña o volcán | Cerro Grande, Cresta del Lago, Monte Eagle, Monte Etna | Pico Faure, Volcán Popocatépetl | Monte Lister, Monte Taranaki, Purog Kangri, Pico Olavtoppen |
| Un paisaje natural famoso | Entre Ríos, Desierto de Sonora, Anti-Atlas, Alpes | Delta del Nilo, Altiplano, Cordillera de Brooks, Himalaya | Delta del río Indo, Atlas sahariano, Montes Muchinga, Montañas Transantárticas |
| Un nombre de chica que empiece por A | Ana María, Aurora, Amelia, Amanda | Ana Rosa, Arianne, Ausencia, Assma | Amandine, Aude, Amma, Ayse |
| Un nombre de chico que termine en O | Antonio, Juan Antonio, Julio, Lorenzo | Eugenio, Marcelo, Humberto, Nacho | Casto, Publio, Biagio, Yaco |
| Un nombre de abuelo o abuela | José, Teresa, Consuelo, Asunción | Matilde, Benita, Isidora, Fulgencio | Iluminada, Eufrasia, Pabla, Quirico |
| Un nombre de bebé de moda | Paula, Jana, Izaro, Teo | Emanuel, Itsaso, Aniol, Nazareth | Johana, Atteneri, Guerau, Yoan |
| Un apellido español | García, Suárez, Peña, Crespo | Román, Otero, Mateo, Roca | Bermúdez, Arance, Eixarch, Oprescu |
| Una palabra acabada en -ción | información, comunicación, creación, generación | publicación, ampliación, implantación, remodelación | desviación, lapidación, descolocación, yodación |
| Una palabra de 3 letras | que, vos, ben, res | jan, efe, rob, too | dom, uta, rad, uju |
| Una palabra que rime con «cohete» | siete, taburete, zoquete, mollete | rosquete, soquete, jarrete, matete | purrete, corselete, jamete, zaguanete |
| Un idioma | inglés, portugués, telugu, coreano | filipino, santali, kangri, bretón | criollo caboverdiano, káingang, cheyene, zuñi |
| Un piloto de F1 o MotoGP | Lewis Hamilton, Max Verstappen, Fernando Alonso, Ayrton Senna | Rubens Barrichello, Jacques Villeneuve, Kevin Magnussen, Mika Salo | Philippe Alliot, John Love, Bobby Grim, Ian Stewart |
| Un equipo de fútbol español | Real Sociedad, Real Madrid Castilla, Levante UD, UD Almería | CF Extremadura, RCD La Coruña, UD Melilla, UD Ibiza | SD Compostela, AD Alcorcón, Xerez CD, Union Mutilvera |
| Un equipo de fútbol extranjero | — | Club Nacional, Aswan SC, SC Red Star Penzing, Al Wehdat | — |
| Un Pokémon | Bulbasaur, Dugtrio, Electrode, Mew | Chikorita, Wurmple, Registeel, Arceus | Victini, Florges, Toxel, Pecharunt |

## Puntos flojos

- En islas, mares, montañas, paisajes y equipos españoles la medida es cuánto aparece el nombre en textos en español. Si el nombre significa otra cosa (la isla Victoria, el Real Unión), parece más conocido de lo que es y da menos metros.
- En las ciudades cuentan los habitantes, no la fama. Un pueblo pequeño pero muy turístico puede dar 100 m si no estaba en la lista a mano.
- GeoNames mezcla con las ciudades algunos distritos de ciudades grandes (Steglitz, en Berlín). El juego los da por buenos.
- Los nombres propios del INE son de una recopilación de hace unos años, así que las modas muy recientes pueden salir como raras.

## Fuentes

| Fuente | Se usa en | Licencia |
|---|---|---|
| [GeoNames](https://www.geonames.org/), con [geonamescache](https://github.com/yaph/geonamescache) | ciudades de otros países | CC BY 4.0 |
| [Natural Earth](https://www.naturalearthdata.com/) | ríos, islas, mares, montañas, paisajes y nombres de ciudades en español | dominio público |
| INE, con [datos-referencia](https://github.com/cristianemek/datos-referencia) | municipios, pueblos y barrios | reutilización citando al INE; la recopilación, CC BY 4.0 |
| INE, con [spanish-names](https://github.com/marcboquet/spanish-names) | nombres y apellidos | reutilización citando al INE; la recopilación no indica licencia |
| AEMET, con datos-referencia | playas de Canarias | reutilización citando a AEMET |
| [wordfreq](https://github.com/rspeer/wordfreq) | cuánto se usa cada palabra | datos en CC BY-SA 4.0 |
| [an-array-of-spanish-words](https://www.npmjs.com/package/an-array-of-spanish-words) | palabras en -ción, de 3 letras y en -ete | MIT |
| [Unicode CLDR](https://cldr.unicode.org/) | idiomas y hablantes | licencia Unicode |
| [F1DB](https://github.com/f1db/f1db) | pilotos de F1 | CC BY 4.0 |
| [openfootball](https://github.com/openfootball/clubs) | equipos de fútbol | dominio público (CC0) |
| [PokéAPI](https://github.com/PokeAPI/pokeapi) | Pokémon | BSD de 3 cláusulas; los nombres son de Nintendo |

Las respuestas se han filtrado, se han pasado a niveles y se han unido los nombres repetidos.
