[README.md](https://github.com/user-attachments/files/36596729/README.md)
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
- Una respuesta que **solo has dicho tú** te sube **100 m**. Cuantos más coincidan contigo, menos subes.
- Al acabar cada pregunta, **el que menos ha sumado pierde un motor**, o los dos que menos si quedan más de tres. Si hay empate abajo, nadie pierde motor.
- Si eres **el único** con una respuesta que nadie más ha dicho, **ganas un motor**, hasta un máximo de 3.
- Sin motores, quedas fuera.

### ☄️ Patata
- Se juega **por turnos**. Quien tiene el meteorito dice una respuesta que no haya salido todavía y se lo pasa al siguiente.
- **Si te estalla en las manos, pierdes un motor.**
- Cuando quedan **3 cohetes o menos**, la mecha es **sorpresa**: a partir de los 6 segundos puede estallar en cualquier momento.
- Cada cierto número de respuestas ganas un motor extra.
- La pregunta cambia tras dos explosiones o después de 16 respuestas seguidas.

### Respuestas que no valen
No hay un árbitro automático. Decide el grupo:
- En **Carrera**, al revelar las respuestas, cada jugador puede votar **«No vale»** en las de los demás. Con mayoría, esa respuesta cuenta 0.
- En **Patata**, se puede votar **«No vale»** en la última respuesta. Si se anula, el meteorito vuelve a quien la dijo.

### Niveles de altitud
| Nivel | Metros |
|---|---|
| Atmósfera | 10–29 |
| Órbita | 30–54 |
| Espacio profundo | 55–79 |
| Borde exterior | 80–99 |
| Luna | 100 |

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

El juego trae **171 preguntas** de serie, con un toque español y canario.

---

## Cómo funciona por dentro

- Todo el juego es **un único archivo `index.html`**, con HTML, CSS y JavaScript sin dependencias de compilación.
- Los jugadores se conectan **directamente entre navegadores** (WebRTC) con [PeerJS](https://peerjs.com/). Su servidor público gratuito solo sirve para que los navegadores se encuentren.
- El **anfitrión es la autoridad**: su navegador lleva la partida (tiempos, puntos y eliminaciones) y envía el estado a los demás.
- Las respuestas se comparan **normalizadas**: sin mayúsculas, tildes, artículos ni plurales simples. Así «Las guitarras» y «guitarra» cuentan como la misma.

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

Abre `index.html`, busca `const BANK=` y edita las listas de cada categoría. También puedes añadir categorías nuevas siguiendo el mismo formato:

```js
"Nombre de la categoría":["Pregunta 1","Pregunta 2", ...],
```

Guarda, sube el archivo y GitHub Pages se actualiza en un par de minutos.

---

## Créditos

- **Idea y mecánica original:** [One in a Moon](https://oneinamoon.com/). Todo el mérito del concepto es suyo.
- **Esta copia:** hecha por [Johan Rodríguez](https://github.com/Yoyanrv), sin ánimo de lucro y solo para jugar con amigos.
