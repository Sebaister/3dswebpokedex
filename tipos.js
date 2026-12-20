// Nombres de tipos compartidos por las dos páginas (ES5, compatible con 3DS)
var typeTranslations = {
    "es": {
        "normal": "Normal", "fuego": "Fuego", "agua": "Agua", "planta": "Planta",
        "electrico": "Eléctrico", "hielo": "Hielo", "lucha": "Lucha", "veneno": "Veneno",
        "tierra": "Tierra", "volador": "Volador", "psiquico": "Psíquico", "bicho": "Bicho",
        "roca": "Roca", "fantasma": "Fantasma", "dragon": "Dragón", "siniestro": "Siniestro",
        "acero": "Acero", "hada": "Hada"
    },
    "en": {
        "normal": "Normal", "fuego": "Fire", "agua": "Water", "planta": "Grass",
        "electrico": "Electric", "hielo": "Ice", "lucha": "Fighting", "veneno": "Poison",
        "tierra": "Ground", "volador": "Flying", "psiquico": "Psychic", "bicho": "Bug",
        "roca": "Rock", "fantasma": "Ghost", "dragon": "Dragon", "siniestro": "Dark",
        "acero": "Steel", "hada": "Fairy"
    }
};

// Español latino: copia del de España con sus diferencias
function copiarIdioma(base, cambios) {
    var copia = {};
    var clave;
    for (clave in base) copia[clave] = base[clave];
    for (clave in cambios) copia[clave] = cambios[clave];
    return copia;
}
typeTranslations.la = copiarIdioma(typeTranslations.es, { "lucha": "Pelea", "bicho": "Insecto" });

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

// "Dragón" -> "dragon", "Psiquico" -> "psiquico" (clave de types.json y clase CSS)
function normalizarTipo(tipo) {
    return String(tipo).toLowerCase()
        .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i')
        .replace(/ó/g, 'o').replace(/ú/g, 'u');
}

// Nombre del tipo en el idioma actual
function nombreTipo(tipo) {
    var clave = normalizarTipo(tipo);
    return typeTranslations[currentLang][clave] || tipo;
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

// Favoritos y equipo: listas de números guardadas en la consola
var memoriaListas = {};

function leerLista(clave) {
    try {
        var texto = localStorage.getItem(clave);
        if (texto) return JSON.parse(texto);
    } catch (e) {}
    return memoriaListas[clave] || [];
}

function guardarLista(clave, lista) {
    memoriaListas[clave] = lista;
    try {
        localStorage.setItem(clave, JSON.stringify(lista));
    } catch (e) {}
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
var CON_NOMBRES = ["kanto", "hoenn", "kalos", "alola"];

function nombreRegion(region) {
    var nombre = region.charAt(0).toUpperCase() + region.slice(1).toLowerCase();
    return nombre === "Unova" && currentLang !== "en" ? "Teselia" : nombre;
}

// Mapa de la región
function mapaDeRegion(region, conNombres) {
    if (REGIONES.indexOf(region) < 0) return "";
    var html = "<div class='mapa'><img src='mapas/" + region + ".jpg?v=2' alt='" + region + "'></div>" +
               "<div class='enlaces-mapa'>";
    if (CON_NOMBRES.indexOf(region) >= 0) {
        html += "<a href='mapas/" + region + "-n.jpg?v=2' class='evo-link'>" + conNombres + "</a>";
    }
    return html + "</div>";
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
