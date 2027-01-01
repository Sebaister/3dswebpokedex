// Funciones compartidas por las tres páginas (ES5, compatible con la 3DS)

function copiarIdioma(base, cambios) {
    var copia = {};
    var clave;
    for (clave in base) copia[clave] = base[clave];
    for (clave in cambios) copia[clave] = cambios[clave];
    return copia;
}

// El latino es el idioma principal
function leerIdioma() {
    try {
        var guardado = localStorage.getItem("pokeLang2");
        if (guardado === "es" || guardado === "en") return guardado;
    } catch (e) {}
    return "la";
}

function guardarIdioma(idioma) {
    try { localStorage.setItem("pokeLang2", idioma); } catch (e) {}
}

var currentLang = leerIdioma();

// Textos de la página actual (<body data-pagina="...">) en los tres idiomas
var PAGINA = document.body.getAttribute("data-pagina");
var textosPagina = {
    es: TEXTOS[PAGINA].es,
    en: TEXTOS[PAGINA].en,
    la: copiarIdioma(TEXTOS[PAGINA].es, LATINO[PAGINA])
};
var nombresTipo = {
    es: TIPOS_NOMBRE.es,
    en: TIPOS_NOMBRE.en,
    la: copiarIdioma(TIPOS_NOMBRE.es, LATINO.tipos)
};

function getText(clave) {
    return textosPagina[currentLang][clave] || clave;
}

// Cada página define updatePageTexts() para redibujarse
function changeLang(idioma) {
    currentLang = idioma;
    guardarIdioma(idioma);
    marcarIdioma();
    updatePageTexts();
    return false;
}

// Para lectores de pantalla y traductores: en qué idioma está la página
function marcarIdioma() {
    document.documentElement.lang = { la: "es-419", es: "es-ES", en: "en" }[currentLang];
}
marcarIdioma();

// Pide un JSON. Si falla, llama con null y la clave del mensaje de error.
// La versión (?v=) de cada archivo permite que la consola lo guarde en caché.
var ESPERA_MAXIMA = 30000;   // con Wi-Fi débil la consola puede quedarse esperando sin avisar

function pedirJSON(url, alTerminar, segundoIntento) {
    var xhr = new XMLHttpRequest();
    var hecho = false;
    var reloj;
    function fin(datos, error) {
        if (hecho) return;
        hecho = true;
        clearTimeout(reloj);
        // Un corte suele ser momentáneo: se prueba una vez más antes de rendirse
        if (error === "error_connection" && !segundoIntento) {
            setTimeout(function() { pedirJSON(url, alTerminar, true); }, 1000);
            return;
        }
        alTerminar(datos, error);
    }
    xhr.open("GET", url, true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        if (xhr.status !== 200) return fin(null, xhr.status === 0 ? "error_connection" : "error_load_data");
        var datos = null;
        try { datos = JSON.parse(xhr.responseText); } catch (e) {}
        fin(datos, datos ? null : "error_load_data");
    };
    xhr.onerror = function() {
        fin(null, "error_connection");
    };
    reloj = setTimeout(function() {
        fin(null, "error_connection");
        xhr.abort();
    }, ESPERA_MAXIMA);
    xhr.send();
}

// ---------- Aviso de fallo de red, con botón para volver a intentarlo ----------

function avisarFallo(error) {
    var caja = document.getElementById("aviso-red");
    if (!caja) {
        caja = document.createElement("div");
        caja.id = "aviso-red";
        document.body.appendChild(caja);
    }
    caja.innerHTML = "<span>" + getText(error || "error_connection") + "</span> <a href='#' class='button-small azul' onclick='return reintentar();'>" +
                     getText("retry") + "</a>";
    caja.style.display = "block";
}

// Cada página vuelve a pedir lo que le falte (puede redefinir reintentarPagina)
var reintentarPagina = function() { updatePageTexts(); };

function reintentar() {
    var caja = document.getElementById("aviso-red");
    if (caja) caja.style.display = "none";
    reintentarPagina();
    return false;
}

// Pide varios JSON a la vez y avisa cuando han llegado todos, en el mismo orden
function pedirVarios(urls, alTerminar) {
    var datos = [], errores = [], faltan = urls.length;
    function pedir(i) {
        pedirJSON(urls[i], function(recibido, error) {
            datos[i] = recibido;
            errores[i] = error;
            if (!--faltan) alTerminar(datos, errores);
        });
    }
    for (var i = 0; i < urls.length; i++) pedir(i);
}

// "Dragón" -> "dragon", "Psiquico" -> "psiquico" (clave de types.json y clase CSS)
function normalizarTipo(tipo) {
    return String(tipo).toLowerCase()
        .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
        .replace(/ó/g, 'o').replace(/ú/g, 'u');
}

// Nombre del tipo en el idioma actual
function nombreTipo(tipo) {
    var clave = normalizarTipo(tipo);
    return nombresTipo[currentLang][clave] || tipo;
}

// ---------- Utilidades compartidas ----------

function determinarGeneracion(id) {
    id = parseInt(id, 10);
    var limites = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
    for (var i = 0; i < limites.length; i++) {
        if (id <= limites[i]) return (i + 1) + "gen";
    }
    return "unknown";
}

function rutaSprite(id) {
    // Los números desde 10001 son formas regionales, Mega, etc.
    if (id > 10000) return "sprites/formas/" + id + ".png";
    return "sprites/" + determinarGeneracion(id) + "/" + id + ".png";
}

// Favoritos y equipo: listas guardadas en la consola.
// Si no se puede escribir (memoria llena o bloqueada), valen mientras dure la página.
var memoriaListas = {};
var sinGuardar = {};

function leerLista(clave) {
    if (!sinGuardar[clave]) {
        try {
            var valor = JSON.parse(localStorage.getItem(clave));
            // Un dato dañado no debe romper la página. pokeBuild es un objeto; el resto, listas.
            if (valor && typeof valor === "object" && (clave === "pokeBuild" || valor instanceof Array)) return valor;
        } catch (e) {}
    }
    return memoriaListas[clave] || [];
}

function guardarLista(clave, lista) {
    memoriaListas[clave] = lista;
    try {
        localStorage.setItem(clave, JSON.stringify(lista));
        delete sinGuardar[clave];
    } catch (e) {
        sinGuardar[clave] = true;
    }
}

// Daño que recibe una combinación de tipos, según cada tipo atacante
function multiplicadores(tipos, tabla) {
    var defensa = {};
    var i, j, atacante, datos;
    for (atacante in tabla) defensa[atacante] = 1;
    for (i = 0; i < tipos.length; i++) {
        datos = tabla[normalizarTipo(tipos[i])];
        if (!datos) continue;
        for (j = 0; j < datos.weak.length; j++) defensa[datos.weak[j]] *= 2;
        for (j = 0; j < datos.resist.length; j++) defensa[datos.resist[j]] *= 0.5;
        for (j = 0; j < datos.immune.length; j++) defensa[datos.immune[j]] = 0;
    }
    return defensa;
}

// Tipos a los que se golpea súper eficaz con ataques de estos tipos
function fuerteContra(tipos, tabla) {
    var lista = [];
    for (var i = 0; i < tipos.length; i++) {
        var datos = tabla[normalizarTipo(tipos[i])];
        if (!datos) continue;
        for (var j = 0; j < datos.strong.length; j++) {
            if (lista.indexOf(datos.strong[j]) === -1) lista.push(datos.strong[j]);
        }
    }
    return lista;
}

function textoMultiplicador(m) {
    if (m === 0.5) return " x1/2";
    if (m === 0.25) return " x1/4";
    return m > 1 ? " x" + m : "";
}

function chipTipo(tipo, extra) {
    return '<span class="chip ' + normalizarTipo(tipo) + '">' + nombreTipo(tipo) + (extra || "") + '</span> ';
}

// ---------- Mapas ----------

var REGIONES = ["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos", "alola", "galar", "hisui", "paldea"];

function nombreRegion(region) {
    var nombre = region.charAt(0).toUpperCase() + region.slice(1).toLowerCase();
    return nombre === "Unova" && currentLang === "es" ? "Teselia" : nombre;   // en latino e inglés es Unova
}

// Mapa de la región
function mapaDeRegion(region) {
    if (REGIONES.indexOf(region) < 0) return "";
    return "<div class='mapa'><img src='mapas/" + region + ".jpg?v=4' alt='" + region + "'></div>";
}

// ---------- Posición de la página ----------
// En la 3DS pageYOffset marca el inicio de la pantalla INFERIOR: para ver el
// principio de la página en la superior hay que desplazarse 220px.
var PANTALLA_SUPERIOR = /Nintendo 3DS/.test(navigator.userAgent) ? 220 : 0;

function irArriba() {
    // Con contenido corto la página también debe poder llegar a esa posición
    if (PANTALLA_SUPERIOR) document.body.style.minHeight = (PANTALLA_SUPERIOR + window.innerHeight) + "px";
    window.scrollTo(0, PANTALLA_SUPERIOR);
}

// La consola abre cada página con su principio en la pantalla de abajo: al cargar se
// coloca sola. Se repite un momento porque puede volver a 0 al terminar de pintar,
// y se deja de insistir en cuanto se toca algo.
var yaTocado = false;
function marcarTocado() { yaTocado = true; }
document.addEventListener("mousedown", marcarTocado, false);
document.addEventListener("touchstart", marcarTocado, false);
document.addEventListener("keydown", marcarTocado, false);

function colocarAlAbrir() {
    function subir() {
        var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        if (PANTALLA_SUPERIOR && !yaTocado && y < PANTALLA_SUPERIOR) irArriba();
    }
    var esperas = [0, 100, 300, 700, 1500];
    for (var i = 0; i < esperas.length; i++) setTimeout(subir, esperas[i]);
}
window.addEventListener("load", colocarAlAbrir, false);
window.addEventListener("pageshow", colocarAlAbrir, false);   // al volver con "atrás"

// La parte de arriba acompaña el desplazamiento (position:fixed no sirve en la 3DS)
function seguirPantalla(id) {
    var anterior = null;
    function colocar() {
        var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        if (y === anterior) return;
        anterior = y;
        fijarPestanas();
        var caja = document.getElementById(id);
        if (caja) caja.style.top = (y > PANTALLA_SUPERIOR ? y - PANTALLA_SUPERIOR : 0) + "px";
    }
    window.addEventListener("load", colocar, false);
    window.addEventListener("scroll", colocar, false);
    setInterval(colocar, 200);   // por si la consola no avisa mientras se desplaza
}

// Las pestañas se quedan arriba de la pantalla táctil al bajar (220px = pantalla superior)
function datosPestanas() {
    var caja = document.getElementsByClassName("pestanas")[0];
    if (!caja || !caja.offsetHeight) return null;
    var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    var movido = parseInt(caja.style.top, 10) || 0;
    var alto = ES_MOVIL ? 0 : 220;   // en el teléfono las pestañas se pegan arriba del todo
    var natural = caja.getBoundingClientRect().top + y - movido;
    var falta = Math.round(y + alto - PANTALLA_SUPERIOR - natural);
    return { caja: caja, movido: movido, natural: natural, alto: alto, falta: falta > 0 ? falta : 0 };
}

function fijarPestanas() {
    var d = datosPestanas();
    if (d && d.falta !== d.movido) d.caja.style.top = d.falta + "px";
}

// Al cambiar de pestaña estando abajo, se vuelve al principio de la sección
function volverAPestanas() {
    var d = datosPestanas();
    if (d && d.movido > 0) window.scrollTo(0, Math.round(d.natural) - d.alto + PANTALLA_SUPERIOR);
    fijarPestanas();
}

// ---------- Juego que se está jugando ----------
// [clave, nombre, nombre en inglés, generación, región, versiones en zonas/comun.json]
var JUEGOS = [
    ["rby", "Rojo/Azul/Amarillo", "Red/Blue/Yellow", 1, "kanto", [1, 2, 3]],
    ["gsc", "Oro/Plata/Cristal", "Gold/Silver/Crystal", 2, "johto", [4, 5, 6]],
    ["rse", "Rubí/Zafiro/Esmeralda", "Ruby/Sapphire/Emerald", 3, "hoenn", [7, 8, 9]],
    ["frlg", "Rojo Fuego/Verde Hoja", "FireRed/LeafGreen", 3, "kanto", [10, 11]],
    ["dppt", "Diamante/Perla/Platino", "Diamond/Pearl/Platinum", 4, "sinnoh", [12, 13, 14]],
    ["hgss", "HeartGold/SoulSilver", "HeartGold/SoulSilver", 4, "johto", [15, 16]],
    ["bw", "Negro/Blanco", "Black/White", 5, "unova", [17, 18]],
    ["b2w2", "Negro 2/Blanco 2", "Black 2/White 2", 5, "unova", [21, 22]],
    ["xy", "X / Y", "X / Y", 6, "kalos", [23, 24]],
    ["oras", "Rubí Omega/Zafiro Alfa", "Omega Ruby/Alpha Sapphire", 6, "hoenn", [25, 26]],
    ["sm", "Sol/Luna", "Sun/Moon", 7, "alola", [27, 28]],
    ["usum", "Ultrasol/Ultraluna", "Ultra Sun/Ultra Moon", 7, "alola", [29, 30]],
    ["lgpe", "Let's Go", "Let's Go", 7, "kanto", [31, 32]],
    ["swsh", "Espada/Escudo", "Sword/Shield", 8, "galar", [33, 34, 35, 36, 50, 51]],
    ["bdsp", "Diamante B./Perla R.", "Brilliant D./Shining P.", 8, "sinnoh", []],
    ["pla", "Leyendas: Arceus", "Legends: Arceus", 8, "hisui", []],
    ["sv", "Escarlata/Púrpura", "Scarlet/Violet", 9, "paldea", []]
];

function miJuego() {
    var clave = leerLista("pokeJuego")[0];
    for (var i = 0; i < JUEGOS.length; i++) {
        if (JUEGOS[i][0] === clave) return JUEGOS[i];
    }
    return null;
}

function nombreJuego(juego) {
    return juego[currentLang === "en" ? 2 : 1];
}

// Al elegir juego se ajustan la generación y la versión de las zonas
function elegirMiJuego(clave) {
    guardarLista("pokeJuego", clave ? [clave] : []);
    var juego = miJuego();
    guardarLista("pokeGen", juego ? [juego[3]] : []);
    guardarLista("pokeGame", juego && juego[5].length ? [juego[5][0]] : []);
}

// ---------- Fuera de la consola ----------
// Solo cambia la presentación (estilos "html.movil"); la 3DS nunca entra aquí.
// (La New 3DS dice "like iPhone", por eso se busca "Nintendo 3DS".)
var ES_MOVIL = !/Nintendo 3DS/.test(navigator.userAgent);
if (ES_MOVIL) {
    document.documentElement.className += " movil";
    // En tablets, sin ampliar la página de 320px hasta llenar la pantalla
    if (Math.min(screen.width, screen.height) >= 600) {
        var vista320 = document.getElementsByName("viewport")[0];
        if (vista320) vista320.setAttribute("content", "width=device-width, initial-scale=1.0");
    } else {
        // En el teléfono se puede ampliar con los dedos
        var vistaTel = document.getElementsByName("viewport")[0];
        if (vistaTel) vistaTel.setAttribute("content", "width=320");
    }
    // Copia local para abrir la web sin conexión (la 3DS no lo admite)
    if (navigator.serviceWorker && window.location.protocol === "https:") {
        window.addEventListener("load", function() { navigator.serviceWorker.register("sw.js"); }, false);
    }
}

// ---------- Compartido por la ficha y Mi equipo ----------

// Número que identifica lo que se está viendo (especie o forma)
function claveDe(pokemon) {
    return pokemon.clave || pokemon.id;
}

// Descripción, habilidades, ataques, etc. se piden de 100 en 100 Pokémon
function bloqueDe(id) {
    return Math.floor((id - 1) / 100);
}

// Posición de cada idioma en los datos: España, inglés, latino
function indiceIdioma() {
    return currentLang === "en" ? 1 : (currentLang === "la" ? 2 : 0);
}
