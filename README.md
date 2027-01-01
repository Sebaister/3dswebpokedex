# 📱 3DS Web Pokédex

**Website / Sitio web:** [sebaister.github.io/3dswebpokedex](https://sebaister.github.io/3dswebpokedex/)

## 🇪🇸 Español

### 📖 ¿Qué es esto?

Esta es una pequeña Pokédex web diseñada específicamente para ser compatible con el navegador de la **Nintendo 3DS**. Está pensada para ofrecer acceso rápido y sin distracciones a información esencial de Pokémon, directamente desde la consola, sin necesidad de depender de un teléfono móvil o una PC externa.

### 🎯 Objetivo

El objetivo principal de este proyecto es poder consultar información de Pokémon mientras juego desde mi 3DS. Como el navegador de esta consola tiene muchas limitaciones y las páginas modernas no son compatibles, decidí crear esta web optimizada especialmente para funcionar allí.

### 🔍 Características

- Diseñada para las dos pantallas: la información arriba y los botones abajo, en la táctil.
- Ficha de los 1025 Pokémon: tipos, debilidades, estadísticas, habilidades, evoluciones y zonas de aparición en el mapa.
- Datos según la generación (Gen 1 a 9), formas regionales, Mega, Gigamax y sprites shiny.
- Lista por generación o por región, favoritos, equipo, mapas y tablas de tipos.
- Español latino, español de España e inglés.
- Eliges el juego que estás jugando y la información se ajusta a su generación y región.
- En teléfonos, tablets y computadoras usa una vista adaptada; la de dos pantallas es solo para la consola.
- Búsqueda tolerante a erratas y navegación completa con la cruceta o el teclado.
- Si la red falla, avisa y permite reintentar. En teléfonos y computadoras se puede instalar y usar sin conexión.
- Ligera y sin publicidad.

### ⚙️ Tecnologías usadas

- HTML, CSS y JavaScript puro (ES5, compatible con el navegador de la 3DS).
- Datos adaptados desde la [PokéAPI](https://pokeapi.co/); mapas y nombres de lugares desde [WikiDex](https://www.wikidex.net/).
- Código en `/js` y `/css`, datos JSON en `/datos`, imágenes en `/sprites`, `/iconos` y `/mapas`.

### 🛠️ Desarrollo

Sin dependencias ni compilación: se sirve la carpeta tal cual.

```
py -m http.server 8765      # probar en http://localhost:8765
py pruebas/comprobar.py     # revisar antes de publicar
```

`comprobar.py` revisa que el código sea ES5, que los textos estén en todos los idiomas, que no falte ningún sprite, mapa o dato y que las tablas de tipos sean coherentes. GitHub lo ejecuta en cada subida.

### 📲 En la consola

Si aparece el error de certificado 032-1820, puedes continuar: la página carga igual.

### 🕹️ ¿Por qué en la 3DS?

Ninguna de las páginas web actuales que ofrecen información de Pokémon funciona correctamente en el navegador de la 3DS. Por eso, al jugar desde mi consola, necesitaba una solución que me permitiera:

1. **Minimizar el juego**,  
2. **Entrar al navegador**,  
3. **Consultar lo necesario**,  
4. **Volver al juego rápidamente.**

Esta web resuelve ese problema y mejora la experiencia al jugar títulos de Pokémon en Nintendo 3DS.

### 🚧 Estado del proyecto

Este proyecto está en desarrollo constante. Aunque fue creado inicialmente para uso personal, puede servirle a cualquier jugador que también quiera mejorar su experiencia con Pokémon en 3DS.


### 💡 Nota personal

No tengo experiencia formal ni conocimientos profundos en desarrollo web. Esta Pokédex fue creada con lo poco que sé
y con mucho apoyo de herramientas de inteligencia artificial como ChatGPT y Claude, que me guiaron paso a paso en el proceso.


### ⚖️ Aviso

Proyecto de aficionado, sin fines comerciales. Pokémon y sus nombres e imágenes pertenecen a Nintendo, Game Freak y Creatures. No está afiliado ni respaldado por ellos.

### 🙏 Agradecimientos

Gracias especiales a [@aylinzaratef](https://github.com/aylinzaratef) por su ayuda durante el desarrollo de este proyecto.

---

## 🇬🇧 English

### 📖 What is this?

This is a small web-based Pokédex specifically designed to be compatible with the **Nintendo 3DS browser**. It allows quick and distraction-free access to essential Pokémon information directly from the console, without relying on a phone or computer.

### 🎯 Purpose

The main goal of this project is to easily check Pokémon data while playing on my 3DS. Since the console's web browser is very limited and most modern websites are not compatible with it, I created this custom, lightweight site for that exact purpose.

### 🔍 Features

- Designed for both screens: information on top, buttons on the touch screen.
- Pages for all 1025 Pokémon: types, weaknesses, stats, abilities, evolutions and encounter locations on the map.
- Data by generation (Gen 1 to 9), regional forms, Mega Evolutions, Gigantamax and shiny sprites.
- List by generation or region, favorites, team, maps and type charts.
- Latin American Spanish, European Spanish and English.
- Pick the game you are playing and the data follows its generation and region.
- Phones, tablets and computers get an adapted view; the two-screen layout is for the console only.
- Typo-tolerant search and full D-pad / keyboard navigation.
- If the network fails it says so and lets you retry. On phones and computers it can be installed and used offline.
- Lightweight, with no ads.

### ⚙️ Technologies Used

- Pure HTML, CSS, and JavaScript (ES5, compatible with the 3DS browser).
- Data adapted from [PokéAPI](https://pokeapi.co/); maps and place names from [WikiDex](https://www.wikidex.net/).
- Code in `/js` and `/css`, JSON data in `/datos`, images in `/sprites`, `/iconos` and `/mapas`.

### 🛠️ Development

No dependencies and no build step: the folder is served as is.

```
py -m http.server 8765      # try it at http://localhost:8765
py pruebas/comprobar.py     # check before publishing
```

`comprobar.py` verifies that the code is ES5, that every text exists in all languages, that no sprite, map or data file is missing and that the type charts are consistent. GitHub runs it on every push.

### 📲 On the console

If certificate error 032-1820 shows up, you can continue: the page still loads.

### 🕹️ Why on the 3DS?

No current Pokémon info websites work properly on the Nintendo 3DS browser. While playing on the console, I needed a solution that would let me:

1. **Minimize the game**,  
2. **Open the browser**,  
3. **Check the info I need**,  
4. **Go back to the game quickly.**

This website solves that problem and improves the overall Pokémon experience on 3DS.

### 🚧 Project Status

This project is under ongoing development. Although it was made for personal use, it might be helpful for others looking to enhance their Pokémon experience on the 3DS.


### 💡 Personal Note

I have little to no formal knowledge of web development. This Pokédex was created with what little I know and with
a lot of help from AI tools like ChatGPT and Claude, which guided me step-by-step through the process.


### ⚖️ Disclaimer

Non-commercial fan project. Pokémon, its names and images belong to Nintendo, Game Freak and Creatures. Not affiliated with or endorsed by them.

### 🙏 Acknowledgments

Special thanks to [@aylinzaratef](https://github.com/aylinzaratef) for her help during the development of this project.
