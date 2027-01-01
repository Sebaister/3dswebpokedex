// Ataques, naturalezas y objetos: datos que comparten la ficha y Mi equipo (ES5, compatible con 3DS)

var movs = null;          // datos/ataques/movimientos.json: id -> [tipo, clase, potencia, precisión, PP, es, en, latino]
var naturalezas = null;   // datos/naturalezas.json: id -> [sube, baja, es, en, latino]
var cacheJSON = {};       // archivos ya descargados (un {} vacío es "no hay datos de esto")
var esperando = {};

var URL_MOVS = "datos/ataques/movimientos.json?v=1";
var URL_NAT = "datos/naturalezas.json?v=1";
var URL_OBJ = "datos/objetos.json?v=1";

// Descarga un archivo una sola vez, aunque lo pidan varios a la vez
function pedirUnaVez(url, alTerminar) {
    if (cacheJSON[url]) return alTerminar(cacheJSON[url], null);
    if (esperando[url]) {
        esperando[url].push(alTerminar);
        return;
    }
    esperando[url] = [alTerminar];
    pedirJSON(url, function(datos, error) {
        var lista = esperando[url];
        delete esperando[url];
        // Si el archivo no existe, se recuerda para no pedirlo de nuevo
        if (datos) cacheJSON[url] = datos;
        else if (error === "error_load_data") cacheJSON[url] = {};
        else avisarFallo(error);
        for (var i = 0; i < lista.length; i++) lista[i](datos || cacheJSON[url] || null, error);
    });
}

// Devuelve true si el dato ya estaba; si no, lo pide y avisa al terminar
function cargarDato(url, asignar, alTerminar) {
    if (cacheJSON[url]) {
        asignar(cacheJSON[url]);
        return true;
    }
    pedirUnaVez(url, function(datos) {
        if (!datos) return;
        asignar(datos);
        if (alTerminar) alTerminar();
    });
    return false;
}

function cargarMovimientos(alTerminar) {
    return cargarDato(URL_MOVS, function(d) { movs = d; }, alTerminar);
}

function cargarNaturalezas(alTerminar) {
    return cargarDato(URL_NAT, function(d) { naturalezas = d; }, alTerminar);
}

// ---------- Juego del que se muestran los ataques ----------

function claveJuegoAtaques() {
    var elegido = leerLista("pokeMovJuego")[0];
    if (elegido) return elegido;
    var mio = miJuego();
    return mio ? mio[0] : "sv";
}

function juegoPorClave(clave) {
    for (var i = 0; i < JUEGOS.length; i++) {
        if (JUEGOS[i][0] === clave) return JUEGOS[i];
    }
    return JUEGOS[JUEGOS.length - 1];
}

function urlAprendizaje(pokemon) {
    return "datos/ataques/" + claveJuegoAtaques() + "-" + bloqueDe(pokemon.id) + ".json?v=1";
}

// true cuando ya se puede leer lo que aprende; si no, lo pide
function cargarAprendizaje(pokemon, alTerminar) {
    return cargarDato(urlAprendizaje(pokemon), function() {}, alTerminar);
}

// { n: niveles*1000+ataque, m: MT, e: huevo, t: tutor } o null si no está en ese juego
function aprendizajeDe(pokemon) {
    var bloque = cacheJSON[urlAprendizaje(pokemon)];
    if (!bloque) return null;
    return bloque[String(claveDe(pokemon))] || bloque[String(pokemon.id)] || null;
}

function elegirJuegoAtaques(clave) {
    guardarLista("pokeMovJuego", clave ? [clave] : []);
    repintarAtaques();
    return false;
}

// ---------- Presentación ----------

function nombreAtaque(id) {
    var m = movs && movs[id];
    return m ? m[5 + indiceIdioma()] : "?";
}

function chipIcono(tipo) {
    return "<span class='chip icono " + tipo + "' title='" + nombreTipo(tipo) + "'>" + (ES_MOVIL ? nombreTipo(tipo) : "") + "</span>";
}

// 1 estado, 2 físico, 3 especial
function claseAtaque(clase) {
    return "<span class='clase c" + clase + "'>" + getText(["", "cls_stat", "cls_phys", "cls_spec"][clase]) + "</span>";
}

var STATS_CORTOS = {
    es: ["PS", "Ata", "Def", "AtE", "DeE", "Vel"],
    en: ["HP", "Atk", "Def", "SpA", "SpD", "Spe"]
};

function statCorto(i) {
    return STATS_CORTOS[currentLang === "en" ? "en" : "es"][i];
}

// "Osada (+Def -Ata)"
function textoNaturaleza(id) {
    var n = naturalezas && naturalezas[id];
    if (!n) return "";
    var nombre = n[2 + indiceIdioma()];
    if (n[0] === n[1]) return nombre + " (" + getText("neutral") + ")";
    return nombre + " (+" + statCorto(n[0]) + " -" + statCorto(n[1]) + ")";
}

// Multiplicador x10 de una naturaleza sobre una estadística (PS no cambia)
function multNaturaleza(id, estadistica) {
    var n = naturalezas && naturalezas[id];
    if (!n || n[0] === n[1] || estadistica === 0) return 10;
    return estadistica === n[0] ? 11 : (estadistica === n[1] ? 9 : 10);
}

// Generación del juego elegido (sin juego: reglas actuales)
function generacionJuego() {
    var juego = miJuego();
    return juego ? juego[3] : 9;
}

// Tipos que existen en el juego: tabla de tipos de su generación
function tablaDeJuego(tipos) {
    var gen = generacionJuego();
    return tipos[gen === 1 ? "gen1" : (gen < 6 ? "gen2" : "gen6")];
}

// Generación en la que apareció un Pokémon o forma (null si no se sabe)
function generacionDe(pokemon) {
    var gen = parseInt(determinarGeneracion(pokemon.id), 10) || 9;
    var categoria = pokemon.categoria;
    var porForma = { mega: 6, alola: 7, galar: 8, gmax: 8, hisui: 8, paldea: 9 };
    if (categoria && porForma[categoria] > gen) gen = porForma[categoria];
    return gen;
}

// IV 31 (en gen 1 y 2, DV 15); los EV se reparten de 4 en 4 puntos
function statFinal(base, estadistica, nivel, naturaleza, ev, gen) {
    if (gen && gen < 3) {
        var w = Math.floor(((base + 15) * 2 + 63) * nivel / 100);
        return estadistica === 0 ? w + nivel + 10 : w + 5;
    }
    var v = Math.floor((2 * base + 31 + Math.floor(ev / 4)) * nivel / 100);
    if (estadistica === 0) return base === 1 ? 1 : v + nivel + 10;
    return Math.floor((v + 5) * multNaturaleza(naturaleza, estadistica) / 10);
}

// ---------- Objeto que lleva un Pokémon salvaje ----------

function objetoSalvaje(pokemon) {
    var datos = cacheJSON[URL_OBJ];
    var lista = datos && datos.p ? datos.p[String(pokemon.id)] : null;
    if (!lista) return "";
    var juego = miJuego();
    var bit = 0;
    if (juego) {
        for (var j = 0; j < JUEGOS.length; j++) {
            if (JUEGOS[j] === juego) bit = 1 << j;
        }
    }
    var textos = [];
    for (var i = 0; i < lista.length; i++) {
        if (bit && !(lista[i][2] & bit)) continue;
        textos.push(datos.i[lista[i][0]][indiceIdioma()] + " (" + lista[i][1] + "%)");
    }
    return textos.join(", ");
}
