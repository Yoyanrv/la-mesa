# 🚀 Carrera a la Luna

**Carrera a la Luna** es un juego de respuestas raras para jugar en directo con tus colegas, cada uno desde su casa. Todos veis la misma pregunta abierta a la vez. Cuanto más rara es tu respuesta, más alto sube tu cohete, y gana el último que sigue volando.

**Jugar:** <https://yoyanrv.github.io/carrera-luna/>

Para jugar no hace falta cuenta ni instalar nada. Funciona en el navegador del ordenador y del móvil.

> [!IMPORTANT]
> **Este juego es una copia casera de [One in a Moon](https://oneinamoon.com/), un juego que ya existe. No es un juego original mío.**
>
> - Lo hice **solo para jugar con mis amigos**. Copia la idea y la mecánica de su modo «Carrera espacial», y lo adapté para poder jugar entre nosotros con más preguntas.
> - **No tiene ningún ánimo de lucro.** No tiene anuncios, pagos ni donaciones, ni recoge datos.
> - **No es oficial** ni tiene ninguna relación con los creadores de One in a Moon.
> - El nombre, el diseño, las preguntas y el código son propios. No he usado su marca, su logo ni su contenido.
> - Si te gusta la idea, **juega al original**: <https://oneinamoon.com/>
>
> Si los creadores de One in a Moon prefieren que este repositorio no esté publicado, lo retiraré sin problema.

---

## Cómo se juega

1. Abre la página, escribe tu nombre y pulsa **Crear sala**. Te sale un código de 4 letras.
2. Pulsa **Invitar** y pega el mensaje en el grupo. Lleva el enlace con el código ya puesto.
3. Tus colegas abren el enlace, escriben su nombre y pulsan **Entrar**. Caben de 2 a 8 cohetes.
4. El anfitrión elige el modo y los ajustes y pulsa **Despegar**.

## Modos

### 🏁 Carrera
- Cada uno da **una respuesta por ronda** dentro del tiempo.
- Cada respuesta sube **según lo rara que es** (ver [¿Cómo se sabe si una respuesta es rara?](#cómo-se-sabe-si-una-respuesta-es-rara)).
- Al acabar cada pregunta, **el que menos ha sumado pierde un motor**, o los dos que menos si quedan más de tres. Si hay empate abajo, nadie pierde motor.
- Si das una respuesta de nivel **Luna** y nadie más en la sala la ha dicho, **ganas un motor**, hasta un máximo de 3.
- Sin motores, quedas fuera.

### ☄️ Patata
- Se juega **por turnos**. Quien tiene el meteorito dice una respuesta que no haya salido todavía y se lo pasa al siguiente.
- **Si te estalla en las manos, pierdes un motor.**
- Cuando quedan **3 cohetes o menos**, la mecha es **sorpresa**: a partir de los 6 segundos puede estallar en cualquier momento.
- Cada respuesta suma metros según su rareza. Cada cierto número de respuestas ganas un motor extra, y otro con cada respuesta de nivel Luna.
- La pregunta cambia tras dos explosiones o después de 16 respuestas seguidas.

### Respuestas que no valen
No hay un árbitro automático. Decide el grupo:
- En **Carrera**, al revelar las respuestas, cada jugador puede votar **«No vale»** en las de los demás. Con mayoría, esa respuesta cuenta 0.
- En **Patata**, se puede votar **«No vale»** en la última respuesta. Si se anula, el meteorito vuelve a quien la dijo.

### ¿Cómo se sabe si una respuesta es rara?
Cada una de las 171 preguntas tiene una **lista de unas 25-30 respuestas válidas**, repartidas en 5 niveles según lo comunes que son en España:

| Nivel | Metros | Ejemplo para «Un animal que viva en el mar» |
|---|---|---|
| Atmósfera | 10 | tiburón, delfín, ballena |
| Órbita | 30 | pulpo, medusa, orca |
| Espacio profundo | 60 | cangrejo, caballito de mar, foca |
| Borde exterior | 85 | mantarraya, pez espada, morena |
| Luna | 100 | narval, cachalote, nautilo |
| Fuera de la lista | 85 | cualquier otra respuesta; el grupo puede anularla con «No vale» |

- Las listas **no salen de datos reales de jugadores**. Las preparé a mano como una estimación de lo que diría la mayoría y de lo que es raro pero correcto.
- Se toleran mayúsculas, tildes, artículos, plurales y **pequeñas erratas** («tiburn» cuenta como «tiburón»).
- Las **preguntas propias** que añade el anfitrión no tienen lista. En ellas se puntúa por coincidencias en la sala: si solo la dices tú, 100 m; cuantos más coincidan, menos.

---

## Ajustes de la sala

El anfitrión puede cambiar estos ajustes antes de despegar:

| Ajuste | Opciones |
|---|---|
| Tiempo por ronda (Carrera) | 10, 15, 20 o 30 s |
| Mecha por turno (Patata) | 10, 15 o 20 s |
| Motores al empezar | 1, 2 o 3 |
| Rondas por pregunta (Carrera) | 1, 2 o 3 |
| Motor extra cada (Patata) | 5, 8 o 12 respuestas |
| Categorías | Comida, Lugares, Cultura, Cosas, Animales, Palabras, Fiesta y colegas |
| Vuestras preguntas | Preguntas propias, una por línea |

El juego trae **171 preguntas** de serie, con un toque español y canario, y más de 4.600 respuestas clasificadas.

---

## Cómo funciona por dentro

- Todo el juego es **un único archivo `index.html`**, con HTML, CSS y JavaScript sin dependencias de compilación.
- Los jugadores se conectan **directamente entre navegadores** (WebRTC) con [PeerJS](https://peerjs.com/). Su servidor público gratuito solo sirve para que los navegadores se encuentren.
- El **anfitrión es la autoridad**: su navegador lleva la partida (tiempos, puntos y eliminaciones) y envía el estado a los demás.
- Las respuestas se comparan **normalizadas**: sin mayúsculas, tildes, artículos ni plurales. Además se buscan en la lista de la pregunta con tolerancia a erratas (distancia de Levenshtein).

### Limitaciones
- **El anfitrión no puede cerrar ni recargar la página** durante la partida. Si lo hace, la sala se acaba.
- En redes muy restrictivas (de empresa o de universidad) la conexión directa puede fallar. Con el wifi de casa o con datos móviles no suele haber problema.
- Quien entra con la partida empezada la ve como espectador.

---

## Estructura del repositorio

```
carrera-luna/
├── index.html   ← el juego completo
└── README.md
```

## Ejecutarlo en local

No hace falta instalar nada. Basta con servir la carpeta con cualquier servidor estático, por ejemplo:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

Ojo: si abres el archivo con doble clic (`file://`), algunos navegadores bloquean la conexión.

## Personalizar las preguntas

Las preguntas están en `index.html`, en dos sitios:

- `const BANK=`: la lista de preguntas de cada categoría.
- `const DATA=`: las respuestas de cada pregunta por niveles, de la más común (1) a la más rara (5):

```js
"Un animal que viva en el mar":["tiburón,delfín,ballena,pez","pulpo,medusa,...","...","...","narval,nautilo,..."],
```

Si añades una pregunta a `BANK` sin ponerla en `DATA`, se puntuará por coincidencias.

Guarda, sube el archivo y GitHub Pages se actualiza en un par de minutos.

---

## Créditos

- **Idea y mecánica original:** [One in a Moon](https://oneinamoon.com/). Todo el mérito del concepto es suyo.
- **Esta copia:** hecha por [Johan Rodríguez](https://github.com/Yoyanrv), sin ánimo de lucro y solo para jugar con amigos.
