// Buscador de Pokémon (ES5, compatible con el navegador de la 3DS)
var pokeData = [];
var typesData = {};
var ultimoPokemon = null;

var pokemonPorNombre = {}; // nombre simplificado -> Pokémon
var preEvoluciones = {};   // id -> Pokémon del que evoluciona

var MAX_IMAGE_CACHE = 10; // Límite de imágenes en caché (memoria limitada en 3DS)

// ---------- Carga de datos ----------

function cargarDatos() {
    // Todo a la vez; la ficha se abre cuando ha llegado todo y así nunca se ve a medias
    pedirVarios(["datos/pokedata.json?v=6", "datos/types.json?v=6", "datos/terminos.json?v=1",
                 "datos/historia.json?v=1", "datos/formas.json?v=7"], function(datos, errores) {
        if (!datos[0]) {
            quitarIndicador();
            mostrarMissingno("", errores[0]);
            avisarFallo(errores[0]);
            return;
        }
        pokeData = datos[0];
        inicializarIndices();
        typesData = datos[1] || {};
        if (!datos[1]) mostrarMissingno("", errores[1]);
        terminos = datos[2] || {};
        historia = datos[3] || {};
        formas = datos[4] || {};
        indexarFormas();

        quitarIndicador();
        var input = document.getElementById("pokeInput");
        if (input) input.disabled = false;
        abrirDesdeHash();
    });
}

reintentarPagina = function() {
    if (!pokeData.length) return cargarDatos();
    if (ultimoPokemon) cargarExtra(ultimoPokemon);
    updatePageTexts();
};

function quitarIndicador() {
    var indicador = document.getElementById("loadingIndicator");
    if (indicador) indicador.parentNode.removeChild(indicador);
}

// "Mr. Mime" y "mr-mime" -> "mrmime"
function simplificar(nombre) {
    return String(nombre).toLowerCase().replace(/[\s\.\-':%’]/g, "").replace(/é/g, "e");
}

function inicializarIndices() {
    var i, j, pokemon, destino;
    for (i = 0; i < pokeData.length; i++) {
        pokemonPorNombre[simplificar(pokeData[i].nombre)] = pokeData[i];
    }
    for (i = 0; i < pokeData.length; i++) {
        pokemon = pokeData[i];
        for (j = 0; j < pokemon.evolucion.length; j++) {
            destino = pokemonPorNombre[simplificar(pokemon.evolucion[j].b)];
            if (destino) preEvoluciones[destino.id] = pokemon;
        }
    }
}

// ---------- Formas regionales y variantes ----------

var formas = {};          // datos/formas.json
var formasPorEspecie = {};
var NOMBRES_STATS = ["hp", "attack", "defense", "special-attack", "special-defense", "speed"];

function indexarFormas() {
    for (var clave in formas) {
        var especie = formas[clave][0];
        if (!formasPorEspecie[especie]) formasPorEspecie[especie] = [];
        formasPorEspecie[especie].push(parseInt(clave, 10));
    }
}

function pokemonForma(clave) {
    var f = formas[clave];
    var base = f && pokeData[f[0] - 1];
    if (!base) return null;
    var stats = {};
    for (var i = 0; i < NOMBRES_STATS.length; i++) stats[NOMBRES_STATS[i]] = f[4][i];
    return { id: base.id, clave: clave, forma: f, nombre: f[[1, 2, 10][indiceIdioma()]],
             tipos: f[3], stats: stats, evolucion: base.evolucion };
}

function pokemonPorId(id) {
    if (id > 10000) return pokemonForma(id);
    // Los ids son correlativos, así que el índice es id - 1
    var pokemon = pokeData[id - 1];
    return pokemon && pokemon.id === id ? pokemon : null;
}

function buscarPokemon(texto) {
    if (/^\d+$/.test(texto)) {
        return pokemonPorId(parseInt(texto, 10));
    }
    var clave = simplificar(texto);
    if (!clave) return null;
    if (pokemonPorNombre.hasOwnProperty(clave)) return pokemonPorNombre[clave];
    var coincidencias = buscarPorInicio(clave, 1);
    return coincidencias.length ? coincidencias[0] : null;
}

// Los que empiezan por lo escrito y, si sobran huecos, los que lo contienen
function buscarPorInicio(clave, maximo) {
    var inicio = [], medio = [];
    for (var i = 0; i < pokeData.length && inicio.length < maximo; i++) {
        var posicion = simplificar(pokeData[i].nombre).indexOf(clave);
        if (posicion === 0) inicio.push(pokeData[i]);
        else if (posicion > 0 && clave.length > 2 && medio.length < maximo) medio.push(pokeData[i]);
    }
    return inicio.concat(medio).slice(0, maximo);
}

// Letras que hay que cambiar, añadir, quitar o intercambiar para pasar de una palabra a otra
function distancia(a, b) {
    var antes = null, fila = [], i, j;
    for (j = 0; j <= b.length; j++) fila[j] = j;
    for (i = 1; i <= a.length; i++) {
        var nueva = [i];
        for (j = 1; j <= b.length; j++) {
            var coste = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
            nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + coste);
            if (antes && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
                nueva[j] = Math.min(nueva[j], antes[j - 2] + 1);
            }
        }
        antes = fila;
        fila = nueva;
    }
    return fila[b.length];
}

// "Pikchu" -> Pikachu. Una errata en nombres cortos, dos en los largos
function parecidoA(texto) {
    var clave = simplificar(texto);
    if (clave.length < 3) return null;
    var mejor = null, menor = clave.length < 6 ? 2 : 3;
    for (var i = 0; i < pokeData.length; i++) {
        var nombre = simplificar(pokeData[i].nombre);
        if (Math.abs(nombre.length - clave.length) >= menor) continue;
        var d = distancia(clave, nombre);
        if (d < menor) {
            menor = d;
            mejor = pokeData[i];
        }
    }
    return mejor;
}

// ---------- Búsqueda ----------

function buscar() {
    if (!pokeData.length) {
        mostrarMissingno("", "no_data");
        return;
    }
    var input = document.getElementById("pokeInput");
    var texto = input.value.replace(/^\s+|\s+$/g, "").toLowerCase();
    if (!texto) {
        mostrarMissingno("", "enter_name_number");
        return;
    }
    var pokemon = buscarPokemon(texto);
    if (!pokemon) {
        mostrarMissingno(input.value);
        return;
    }
    ocultarSugerencias();
    mostrarResultado(pokemon);
}

function verPokemon(id) {
    var pokemon = pokemonPorId(id);
    if (pokemon) {
        document.getElementById("pokeInput").value = pokemon.id;
        mostrarResultado(pokemon);
        irArriba();
    }
    return false;
}

// Permite volver al mismo Pokémon después de mirar la tabla de tipos
function abrirDesdeHash() {
    var id = parseInt(window.location.hash.replace("#", ""), 10);
    if (id && pokemonPorId(id)) verPokemon(id);
    else if (!ultimoPokemon) dibujarRecientes(true);
}

function guardarEnHash(id) {
    if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + id);
    }
}

// ---------- Mostrar resultado ----------

var PESTANAS = ["info", "stats", "moves", "types", "zones", "evo", "forms"];
var pestanaActual = leerLista("pokeTab")[0];
if (PESTANAS.indexOf(pestanaActual) < 0) pestanaActual = "info";
var infoCache = {};      // bloques de datos/p*.json ya descargados
var habilidades = null;  // datos/habilidades.json

// Búsqueda sin resultado: ficha de MissingNo.
var textoNoEncontrado = null;
var avisoError = null;   // clave del mensaje cuando no es un Pokémon sin encontrar

function mostrarMissingno(texto, error) {
    avisoError = error || null;
    ultimoPokemon = null;
    textoNoEncontrado = texto;
    ocultarSugerencias();
    guardarEnHash("");
    document.getElementById("logoContainer").style.display = "none";
    document.getElementById("ficha").style.display = "block";
    document.getElementById("abajo").style.display = "none";
    dibujarRecientes(true);
    document.getElementById("arriba").className = "";
    document.getElementById("pokeImg").src = "sprites/MissingNo.png";
    document.getElementById("pokeName").innerHTML = "??? MissingNo.";
    document.getElementById("pokeGenus").innerHTML = avisoError ? "&nbsp;" : getText("pokemon_not_found");
    document.getElementById("pokeTypes").innerHTML = "";
    var seguro = texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    document.getElementById("pokeData").innerHTML = seguro ? "\"" + seguro + "\"" : "";
    var parecido = avisoError ? null : parecidoA(texto);
    document.getElementById("resumen").innerHTML = parecido ?
        getText("did_you_mean") + " <a href='#" + parecido.id + "' class='evo-link' onclick='return verPokemon(" + parecido.id + ");'>" + parecido.nombre + "</a>" :
        getText(avisoError || "enter_name_number");
    actualizarBotones();
    irArriba();
}

// Últimos Pokémon abiertos, para volver a ellos sin escribir
function anotarReciente(clave) {
    var lista = leerLista("pokeRecientes");
    var nueva = [clave];
    for (var i = 0; i < lista.length && nueva.length < 6; i++) {
        if (lista[i] !== clave) nueva.push(lista[i]);
    }
    guardarLista("pokeRecientes", nueva);
}

function dibujarRecientes(mostrar) {
    var caja = document.getElementById("recientes");
    var lista = mostrar ? leerLista("pokeRecientes") : [];
    var html = "";
    for (var i = 0; i < lista.length; i++) {
        var p = pokemonPorId(lista[i]);
        if (!p) continue;
        html += "<a href='#" + lista[i] + "' class='tarjeta' onclick='return verPokemon(" + lista[i] + ");'><img src='" +
                rutaSprite(lista[i]) + "' alt=''>" + p.nombre + "</a> ";
    }
    var juego = mostrar ? miJuego() : null;
    var aviso = juego ? "<div class='tenue'>" + getText("game") + " " + nombreJuego(juego) + "</div>" : "";
    var titulo = "recent";
    // Sin historial, se sugieren Pokémon conocidos para empezar a tocar
    if (mostrar && !html) {
        var populares = [25, 6, 150, 133, 448, 94];
        for (var k = 0; k < populares.length; k++) {
            var q = pokemonPorId(populares[k]);
            if (q) html += "<a href='#" + q.id + "' class='tarjeta' onclick='return verPokemon(" + q.id + ");'><img src='" +
                           rutaSprite(q.id) + "' alt=''>" + q.nombre + "</a> ";
        }
        titulo = "try_these";
    }
    caja.innerHTML = aviso + (html ? "<div class='titulo-seccion'>" + getText(titulo) + "</div>" + html : "");
}

var verShiny = false;   // se mantiene al pasar de un Pokémon a otro

// La imagen se carga aparte para no bloquear la interfaz
function cargarSprite(pokemon) {
    var imagen = document.getElementById("pokeImg");
    var clave = claveDe(pokemon);
    var shiny = verShiny;
    imagen.src = "sprites/MissingNo.png";
    precargarImagen(shiny ? "sprites/shiny/" + clave + ".png" : rutaSprite(clave), function(img) {
        // Si mientras tanto se pidió otra imagen, no pisarla
        if (img && ultimoPokemon && claveDe(ultimoPokemon) === clave && shiny === verShiny) imagen.src = img.src;
    });
}

function alternarShiny() {
    verShiny = !verShiny;
    actualizarBotones();
    if (ultimoPokemon) cargarSprite(ultimoPokemon);
    return false;
}

function mostrarResultado(pokemon) {
    textoNoEncontrado = null;
    ultimoPokemon = pokemon;
    guardarEnHash(claveDe(pokemon));
    ocultarSugerencias();

    document.getElementById("logoContainer").style.display = "none";
    document.getElementById("ficha").style.display = "block";
    document.getElementById("abajo").style.display = "block";
    anotarReciente(claveDe(pokemon));
    dibujarRecientes(false);

    cargarSprite(pokemon);

    actualizarInfoPokemon();
    cargarExtra(pokemon);
}

function datosExtra(pokemon) {
    var bloque = infoCache[bloqueDe(pokemon.id)];
    var extra = bloque && habilidades ? bloque[pokemon.id] : null;
    if (!extra || !pokemon.forma) return extra;
    var copia = {};
    for (var k in extra) copia[k] = extra[k];
    var f = pokemon.forma;
    if (f[5].length) copia.a = f[5];
    if (f[6]) copia.h = f[6];
    if (f[7]) copia.w = f[7];
    copia.ev = f[8];
    return copia;
}

function cargarExtra(pokemon) {
    var n = bloqueDe(pokemon.id);
    function refrescar() {
        if (ultimoPokemon && claveDe(ultimoPokemon) === claveDe(pokemon) && datosExtra(pokemon)) actualizarInfoPokemon();
    }
    cargarDato("datos/habilidades.json?v=4", function(d) { habilidades = d; }, refrescar);
    cargarDato(URL_OBJ, function() {}, refrescar);
    cargarDato("datos/fichas/p" + n + ".json?v=3", function(d) { infoCache[n] = d; }, refrescar);
}

// ---------- Generaciones ----------

var historia = {};   // datos/historia.json: lo que cambió entre generaciones
var GEN_ACTUAL = 9;

function generacionDe(id) {
    return parseInt(determinarGeneracion(id), 10);
}

// Generación elegida (las formas y los Pokémon posteriores se ven como hoy)
function genDe(pokemon) {
    var gen = leerLista("pokeGen")[0] || GEN_ACTUAL;
    if (pokemon.clave || gen < generacionDe(pokemon.id)) return GEN_ACTUAL;
    return gen;
}

function elegirGen(gen) {
    guardarLista("pokeGen", [parseInt(gen, 10)]);
    actualizarInfoPokemon();
}

// Cada cambio guarda la última generación en la que valía el dato antiguo
function datoAntiguo(clave, tipo, gen, campo) {
    var lista = (historia[clave] || {})[tipo] || [];
    for (var i = 0; i < lista.length; i++) {
        if (lista[i][0] >= gen && (campo === null || lista[i][1][campo] !== undefined)) {
            return campo === null ? lista[i][1] : lista[i][1][campo];
        }
    }
    return undefined;
}

// El Pokémon tal y como era en la generación elegida
function segunGen(pokemon, genPedida) {
    var gen = genPedida || genDe(pokemon);
    var clave = claveDe(pokemon);
    var copia = {};
    for (var k in pokemon) copia[k] = pokemon[k];
    copia.gen = gen;
    copia.tipos = datoAntiguo(clave, "t", gen, null) || pokemon.tipos;

    var stats = {};
    for (var i = 0; i < NOMBRES_STATS.length; i++) {
        var nombre = NOMBRES_STATS[i];
        var antes = datoAntiguo(clave, "s", gen, i + 1);
        stats[nombre] = antes !== undefined ? antes : pokemon.stats[nombre];
    }
    if (gen === 1) {
        // En Gen 1 había una sola estadística "Especial"
        var especial = datoAntiguo(clave, "s", 1, 9);
        stats = { "hp": stats.hp, "attack": stats.attack, "defense": stats.defense,
                  "special": especial !== undefined ? especial : stats["special-attack"], "speed": stats.speed };
    }
    copia.stats = stats;
    return copia;
}

function habilidadesSegunGen(clave, actuales, gen) {
    if (gen < 3) return [];
    var ranuras = {};
    var i;
    for (i = 0; i < actuales.length; i++) ranuras[actuales[i][1] ? 3 : i + 1] = actuales[i];
    for (var r = 1; r <= 3; r++) {
        var antes = datoAntiguo(clave, "a", gen, r);
        if (antes !== undefined) ranuras[r] = antes[0] ? antes : null;
    }
    var lista = [];
    for (i = 1; i <= 3; i++) {
        if (ranuras[i]) lista.push(ranuras[i]);
    }
    return lista;
}

function tablaDe(gen) {
    return typesData[gen === 1 ? "gen1" : (gen < 6 ? "gen2" : "gen6")];
}

// Generaciones seguidas en las que no cambia nada de lo que se muestra: [desde, hasta]
var cacheGrupos = {};

function gruposGen(pokemon) {
    var grupos = [];
    var anterior = null;
    var extra = datosExtra(pokemon);
    var clave = claveDe(pokemon);
    if (cacheGrupos.clave === clave && cacheGrupos.extra === extra &&
        cacheGrupos.historia === historia && cacheGrupos.tablas === typesData) return cacheGrupos.grupos;
    for (var g = generacionDe(pokemon.id); g <= GEN_ACTUAL; g++) {
        var copia = segunGen(pokemon, g);
        var habs = extra ? habilidadesSegunGen(claveDe(pokemon), extra.a, g) : [];
        var firma = JSON.stringify([copia.tipos, copia.stats, habs, g >= 3, calcularInteracciones(copia.tipos, g)]);
        if (firma === anterior) grupos[grupos.length - 1][1] = g;
        else grupos.push([g, g]);
        anterior = firma;
    }
    cacheGrupos = { clave: clave, extra: extra, historia: historia, tablas: typesData, grupos: grupos };
    return grupos;
}

function textoGrupo(grupo) {
    return "Gen " + grupo[0] + (grupo[1] > grupo[0] ? "-" + grupo[1] : "");
}

function dibujarSelectorGen(pokemon) {
    var caja = document.getElementById("selector-gen");
    if (pokemon.clave || generacionDe(pokemon.id) >= GEN_ACTUAL) {
        caja.innerHTML = "";
        return;
    }
    var gen = genDe(pokemon);
    var grupos = gruposGen(pokemon);
    var html = getText("view_as") + " <select onchange='elegirGen(this.value);'>";
    for (var i = 0; i < grupos.length; i++) {
        var g = grupos[i];
        html += "<option value='" + g[1] + "'" + (gen >= g[0] && gen <= g[1] ? " selected" : "") + ">" + textoGrupo(g) +
                (g[1] === GEN_ACTUAL ? " (" + getText("current") + ")" : "") + "</option>";
    }
    caja.innerHTML = html + "</select>";
}

function medidas(extra) {
    return (extra.h / 10).toFixed(1) + " m &nbsp; " + (extra.w / 10).toFixed(1) + " kg";
}

function totalStats(pokemon) {
    var total = 0;
    for (var stat in pokemon.stats) total += pokemon.stats[stat];
    return total;
}

// Pantalla superior
function actualizarCabecera(pokemon) {
    var extra = datosExtra(pokemon);
    var i;
    var grupoVisto = null;
    if (!pokemon.clave) {
        var grupos = gruposGen(pokemon), vista = genDe(pokemon);
        for (var k = 0; k < grupos.length; k++) {
            if (vista >= grupos[k][0] && vista <= grupos[k][1]) grupoVisto = grupos[k];
        }
    }
    pokemon = segunGen(pokemon);
    document.getElementById("arriba").className = "tema " + normalizarTipo(pokemon.tipos[0]);
    document.getElementById("pokeName").innerHTML = pokemon.id + ". " + pokemon.nombre;
    document.getElementById("pokeImg").alt = pokemon.nombre;
    document.getElementById("pokeGenus").innerHTML = extra ? extra.ge[indiceIdioma()] : "&nbsp;";

    var tipos = "";
    for (i = 0; i < pokemon.tipos.length; i++) tipos += chipTipo(pokemon.tipos[i]);
    document.getElementById("pokeTypes").innerHTML = tipos;

    var datos = (extra ? medidas(extra) + "<br>" : "") + getText("total") + ": <b>" + totalStats(pokemon) + "</b>";
    if (extra && extra.l) datos += " &nbsp;<b style='color:#FC0'>" + getText(extra.l === 2 ? "mythical" : "legendary") + "</b>";
    document.getElementById("pokeData").innerHTML = datos;

    var resumen = "";
    if (grupoVisto && grupoVisto[1] < GEN_ACTUAL) document.getElementById("pokeData").innerHTML += " &nbsp;<b style='color:#8CF'>" + textoGrupo(grupoVisto) + "</b>";

    var interacciones = calcularInteracciones(pokemon.tipos, pokemon.gen);
    if (interacciones) {
        resumen = filaResumen("weak", interacciones.weak, getText("no_weak")) +
                  filaResumen("resistant_to", interacciones.resist) +
                  filaResumen("immune", interacciones.immune) +
                  filaResumen("strong_against", interacciones.strong);
    }
    document.getElementById("resumen").innerHTML = resumen;
}

// Una línea de la tarjeta: etiqueta y tipos
function filaResumen(clave, lista, vacio) {
    if (!lista.length && !vacio) return "";
    var html = "<div class='fila-resumen'><b>" + getText(clave) + "</b> ";
    if (!lista.length) html += vacio;
    // Solo iconos; el número se escribe cuando es x4 o x1/4
    for (var i = 0; i < lista.length; i++) {
        var extra = lista[i].extra === " x4" || lista[i].extra === " x1/4" ? lista[i].extra.substring(1) : "";
        html += "<span class='chip icono " + normalizarTipo(lista[i].tipo) + "' title='" + nombreTipo(lista[i].tipo) + "'>" + (ES_MOVIL ? nombreTipo(lista[i].tipo) + " " : "") + extra + "</span> ";
    }
    return html + "</div>";
}

function cambiarPestana(nombre) {
    pestanaActual = nombre;
    guardarLista("pokeTab", [nombre]);
    actualizarPanel();
    volverAPestanas();
}

// Pantalla inferior
function actualizarPanel() {
    if (!ultimoPokemon) return;
    var nombres = ["info", "stats", "moves", "types", "zones", "evo", "forms"];
    for (var i = 0; i < nombres.length; i++) {
        document.getElementById("tab-" + nombres[i]).className = nombres[i] === pestanaActual ? "activo" : "";
    }
    var constructores = { info: panelInfo, stats: panelStats, moves: panelAtaques, types: panelTipos,
                          zones: panelZonas, evo: panelEvolucion, forms: panelFormas };
    var otras = formasPorEspecie[ultimoPokemon.id];
    document.getElementById("tab-forms").textContent = getText("tab_forms");
    var vista = pestanaActual === "info" || pestanaActual === "stats" || pestanaActual === "types";
    dibujarSelectorGen(ultimoPokemon);
    document.getElementById("panel").innerHTML = constructores[pestanaActual](vista ? segunGen(ultimoPokemon) : ultimoPokemon);
}

function actualizarInfoPokemon() {
    if (!ultimoPokemon) {
        dibujarRecientes(pokeData.length > 0);
        if (textoNoEncontrado !== null) mostrarMissingno(textoNoEncontrado, avisoError);
        return;
    }
    // El nombre de una forma depende del idioma
    if (ultimoPokemon.clave) ultimoPokemon = pokemonForma(ultimoPokemon.clave);
    actualizarCabecera(ultimoPokemon);
    actualizarBotones();
    actualizarPanel();
}

// ---------- Pestaña Info ----------

var gruposHuevo = {
    1: ["Monstruo", "Monster", "Monstruo"], 2: ["Agua 1", "Water 1", "Agua 1"], 3: ["Bicho", "Bug", "Insecto"], 4: ["Volador", "Flying", "Volador"],
    5: ["Campo", "Field", "Campo"], 6: ["Hada", "Fairy", "Hada"], 7: ["Planta", "Grass", "Planta"], 8: ["Humanoide", "Human-Like", "Humanoide"],
    9: ["Agua 3", "Water 3", "Agua 3"], 10: ["Mineral", "Mineral", "Mineral"], 11: ["Amorfo", "Amorphous", "Amorfo"], 12: ["Agua 2", "Water 2", "Agua 2"],
    13: ["Ditto", "Ditto", "Ditto"], 14: ["Dragón", "Dragon", "Dragón"], 15: ["No puede criar", "Undiscovered", "No puede criar"]
};

var crecimientos = {
    1: ["Lento", "Slow", "Lento"], 2: ["Medio", "Medium Fast", "Medio"], 3: ["Rápido", "Fast", "Rápido"],
    4: ["Parabólico", "Medium Slow", "Parabólico"], 5: ["Errático", "Erratic", "Errático"], 6: ["Fluctuante", "Fluctuating", "Fluctuante"]
};

function fila(etiqueta, valor) {
    return "<tr><td><b>" + getText(etiqueta) + "</b></td><td>" + valor + "</td></tr>";
}

function textoGenero(g) {
    if (g < 0) return getText("genderless");
    var hembra = g * 12.5;
    return "<span style='color:#6AF'>♂ " + (100 - hembra) + "%</span> / <span style='color:#F8A'>♀ " + hembra + "%</span>";
}

function panelInfo(pokemon) {
    var extra = datosExtra(pokemon);
    if (!extra) return getText("loading");
    var l = indiceIdioma();
    var i;

    var html = "<div>" + extra.d[l] + "</div>";

    html += "<div class='titulo-seccion'>" + getText("abilities") + "</div>";
    var lista = habilidadesSegunGen(claveDe(pokemon), extra.a, pokemon.gen);
    for (i = 0; i < lista.length; i++) {
        var habilidad = habilidades[lista[i][0]];
        if (!habilidad) continue;
        html += "<div class='familia'><b>" + habilidad[[0, 1, 4][l]] + "</b>" +
                (lista[i][1] ? " (" + getText("hidden") + ")" : "") +
                "<div class='condiciones'>" + habilidad[[2, 3, 5][l]] + "</div></div>";
    }
    if (!lista.length) html += "-";

    var grupos = [];
    for (i = 0; i < extra.gg.length; i++) grupos.push(gruposHuevo[extra.gg[i]][l]);

    html += "<table class='datos'>";
    html += fila("category", extra.ge[l]);
    html += fila("height", (extra.h / 10).toFixed(1) + " m");
    html += fila("weight", (extra.w / 10).toFixed(1) + " kg");
    html += fila("catch_rate", extra.c + " / 255");
    html += fila("gender", textoGenero(extra.g));
    html += fila("egg_groups", grupos.join(", "));
    html += fila("egg_cycles", extra.e + " " + getText("cycles") + " (~" + (extra.e * 256) + " " + getText("steps") + ")");
    html += fila("happiness", extra.f);
    html += fila("growth", crecimientos[extra.r][l]);
    html += fila("base_exp", extra.x);
    var objeto = objetoSalvaje(pokemon);
    if (objeto) html += fila("held_item", objeto);
    html += "</table>";
    return html;
}

// ---------- Pestaña Stats ----------

var clavesStats = {
    "hp": "hp",
    "attack": "attack",
    "defense": "defense",
    "special-attack": "special_attack",
    "special-defense": "special_defense",
    "speed": "speed",
    "special": "special"
};
var ordenStats = NOMBRES_STATS;

// En Gen 1 cambian las estadísticas
function ordenDe(pokemon) {
    return pokemon.gen === 1 ? ["hp", "attack", "defense", "special", "speed"] : ordenStats;
}

function colorBarra(valor) {
    if (valor < 60) return "#F44";
    if (valor < 90) return "#FC0";
    if (valor < 120) return "#4C4";
    return "#26F";
}

// Mínimo: IV 0, EV 0, naturaleza en contra. Máximo: IV 31, EV 252, naturaleza a favor.
function rango(stat, base, nivel) {
    var min = Math.floor((2 * base) * nivel / 100);
    var max = Math.floor((2 * base + 31 + 63) * nivel / 100);
    if (stat === "hp") {
        if (base === 1) return "1"; // Shedinja
        return (min + nivel + 10) + "-" + (max + nivel + 10);
    }
    // Se multiplica por enteros para evitar errores de redondeo
    return Math.floor((min + 5) * 9 / 10) + "-" + Math.floor((max + 5) * 11 / 10);
}

// ---------- Stats finales con naturaleza y EV ----------

var calcNaturaleza = 1;
var calcNivel = 50;
var calcPreset = 1;
// [texto, EV en PS, Ata, Def, AtE, DeE, Vel]
var PRESETS_EV = [
    ["ev_none", [0, 0, 0, 0, 0, 0]],
    ["ev_phys_fast", [4, 252, 0, 0, 0, 252]],
    ["ev_spec_fast", [4, 0, 0, 252, 0, 252]],
    ["ev_phys_bulk", [252, 252, 4, 0, 0, 0]],
    ["ev_spec_bulk", [252, 0, 0, 252, 4, 0]],
    ["ev_wall", [252, 0, 128, 0, 128, 0]]
];

function cambiarCalc(campo, valor) {
    if (campo === "nat") calcNaturaleza = parseInt(valor, 10) || 1;
    if (campo === "lv") calcNivel = parseInt(valor, 10) || 50;
    if (campo === "ev") calcPreset = parseInt(valor, 10) || 0;
    actualizarPanel();
    return false;
}

function calculadoraStats(pokemon) {
    if (generacionJuego() < 3 && miJuego()) return "";
    var ahora = claveDe(pokemon);
    if (!cargarNaturalezas(function() {
        if (ultimoPokemon && claveDe(ultimoPokemon) === ahora && pestanaActual === "stats") actualizarPanel();
    })) return "";
    var i, html = "<div class='titulo-seccion'>" + getText("final_stats") + "</div>";
    html += "<select onchange='cambiarCalc(\"nat\", this.value);'>";
    for (var id in naturalezas) html += "<option value='" + id + "'" + (parseInt(id, 10) === calcNaturaleza ? " selected" : "") + ">" + textoNaturaleza(id) + "</option>";
    html += "</select> <select onchange='cambiarCalc(\"lv\", this.value);'><option value='50'" + (calcNivel === 50 ? " selected" : "") + ">" +
            getText("level") + " 50</option><option value='100'" + (calcNivel === 100 ? " selected" : "") + ">" + getText("level") + " 100</option></select> ";
    html += "<select onchange='cambiarCalc(\"ev\", this.value);'>";
    for (i = 0; i < PRESETS_EV.length; i++) html += "<option value='" + i + "'" + (i === calcPreset ? " selected" : "") + ">" + getText(PRESETS_EV[i][0]) + "</option>";
    html += "</select><table class='datos'><tr><th></th><th>" + getText("base") + "</th><th>EV</th><th>" + getText("final") + "</th></tr>";
    var evs = PRESETS_EV[calcPreset][1];
    var orden = ordenDe(pokemon);
    for (i = 0; i < orden.length; i++) {
        var pos = NOMBRES_STATS.indexOf(orden[i]);
        var n = naturalezas[calcNaturaleza];
        var marca = pos && n[0] !== n[1] ? (n[0] === pos ? " &#9650;" : (n[1] === pos ? " &#9660;" : "")) : "";
        html += "<tr><td>" + getText(clavesStats[orden[i]]) + marca + "</td><td>" + pokemon.stats[orden[i]] + "</td><td>" + evs[pos] +
                "</td><td><b>" + statFinal(pokemon.stats[orden[i]], pos, calcNivel, calcNaturaleza, evs[pos], 9) + "</b></td></tr>";
    }
    return html + "</table><div class='tenue'>" + getText("final_note") + "</div>";
}

function panelStats(pokemon) {
    var html = "<table class='stats'>";
    var i, stat;
    var orden = ordenDe(pokemon);
    for (i = 0; i < orden.length; i++) {
        stat = orden[i];
        var valor = pokemon.stats[stat];
        html += "<tr><td>" + getText(clavesStats[stat]) + "</td><td class='valor'>" + valor +
                "</td><td class='celda-barra'><div class='barra' style='width:" + Math.round(valor * 100 / 255) +
                "%;background-color:" + colorBarra(valor) + "'></div></td></tr>";
    }
    html += "<tr><td><b>" + getText("total") + "</b></td><td class='valor'><b>" + totalStats(pokemon) + "</b></td><td></td></tr></table>";

    var extra = datosExtra(pokemon);
    if (extra && pokemon.gen >= 3) {
        var evs = [];
        for (i = 0; i < ordenStats.length; i++) {
            if (extra.ev[i]) evs.push("+" + extra.ev[i] + " " + getText(clavesStats[ordenStats[i]]));
        }
        html += "<div class='titulo-seccion'>" + getText("evs") + "</div>" + evs.join(", ");
    }

    if (pokemon.gen < 3) return html + historialStats(pokemon);
    html += calculadoraStats(pokemon);
    html += "<div class='titulo-seccion'>" + getText("range") + "</div><table class='datos'><tr><th></th><th>" +
            getText("level") + " 50</th><th>" + getText("level") + " 100</th></tr>";
    for (i = 0; i < orden.length; i++) {
        stat = orden[i];
        html += "<tr><td>" + getText(clavesStats[stat]) + "</td><td>" + rango(stat, pokemon.stats[stat], 50) +
                "</td><td>" + rango(stat, pokemon.stats[stat], 100) + "</td></tr>";
    }
    return html + "</table>" + historialStats(pokemon);
}

// Estadísticas que han cambiado con el tiempo
function historialStats(pokemon) {
    var lista = (historia[claveDe(pokemon)] || {}).s || [];
    if (!lista.length) return "";
    var html = "<div class='titulo-seccion'>" + getText("changes") + "</div>";
    for (var i = 0; i < lista.length; i++) {
        var partes = [];
        for (var n in lista[i][1]) {
            var nombre = n === "9" ? "special" : clavesStats[NOMBRES_STATS[n - 1]];
            partes.push(getText(nombre) + " " + lista[i][1][n]);
        }
        html += "<div><b>" + getText("until") + " " + lista[i][0] + ":</b> " + partes.join(", ") + "</div>";
    }
    return html;
}

// ---------- Pestaña Ataques ----------

var metodoAtaques = "n";   // n nivel, m MT, e huevo, t tutor
var METODOS_ATAQUES = ["n", "m", "e", "t"];

function elegirMetodoAtaques(metodo) {
    metodoAtaques = metodo;
    actualizarPanel();
    return false;
}

function repintarAtaques() {
    actualizarPanel();
}

function panelAtaques(pokemon) {
    var listo = true;
    function otraVez() {
        if (ultimoPokemon && claveDe(ultimoPokemon) === claveDe(pokemon) && pestanaActual === "moves") actualizarPanel();
    }
    if (!cargarMovimientos(otraVez)) listo = false;
    if (!cargarAprendizaje(pokemon, otraVez)) listo = false;
    if (!listo) return getText("loading");

    var juego = juegoPorClave(claveJuegoAtaques());
    var html = getText("moves_game") + " <select onchange='elegirJuegoAtaques(this.value);'>";
    for (var j = 0; j < JUEGOS.length; j++) {
        html += "<option value='" + JUEGOS[j][0] + "'" + (JUEGOS[j] === juego ? " selected" : "") + ">" + nombreJuego(JUEGOS[j]) + "</option>";
    }
    html += "</select>";

    var ficha = aprendizajeDe(pokemon);
    if (!ficha) return html + "<div class='note'>" + getText("moves_none") + "</div>";

    var disponibles = [];
    var i;
    for (i = 0; i < METODOS_ATAQUES.length; i++) {
        if (ficha[METODOS_ATAQUES[i]]) disponibles.push(METODOS_ATAQUES[i]);
    }
    if (disponibles.indexOf(metodoAtaques) < 0) metodoAtaques = disponibles[0];
    html += " <select onchange='elegirMetodoAtaques(this.value);'>";
    for (i = 0; i < disponibles.length; i++) {
        html += "<option value='" + disponibles[i] + "'" + (disponibles[i] === metodoAtaques ? " selected" : "") + ">" +
                getText("m_" + disponibles[i]) + " (" + ficha[disponibles[i]].length + ")</option>";
    }
    html += "</select>";

    var lista = ficha[metodoAtaques].slice();
    var porNivel = metodoAtaques === "n";
    if (!porNivel) {
        lista.sort(function(a, c) {
            var x = nombreAtaque(a).toLowerCase(), y = nombreAtaque(c).toLowerCase();
            return x < y ? -1 : (x > y ? 1 : 0);
        });
    }
    html += "<table class='datos ataques'><tr><th>" + (porNivel ? getText("col_lv") : "") + "</th><th class='nombre'>" + getText("col_move") +
            "</th><th></th><th></th><th>" + getText("col_pow") + "</th><th>" + getText("col_acc") + "</th></tr>";
    for (i = 0; i < lista.length; i++) {
        var id = porNivel ? lista[i] % 1000 : lista[i];
        var m = movs[id];
        if (!m) continue;
        var nivel = porNivel ? Math.floor(lista[i] / 1000) : "";
        html += "<tr><td>" + (porNivel && nivel === 0 ? getText("evo_move") : nivel) + "</td><td class='nombre'>" + nombreAtaque(id) +
                "</td><td>" + chipIcono(m[0]) + "</td><td>" + claseAtaque(m[1]) + "</td><td>" + (m[2] || "-") + "</td><td>" + (m[3] || "-") + "</td></tr>";
    }
    return html + "</table><div class='tenue'>" + getText("moves_note") + "</div>";
}

// ---------- Pestaña Tipos ----------

// Calcula con la tabla Gen 6+ porque los tipos de pokedata.json son los actuales
function calcularInteracciones(tipos, gen) {
    var tabla = tablaDe(gen || GEN_ACTUAL);
    if (!tabla || !tipos || !tipos.length) return null;

    var defensa = multiplicadores(tipos, tabla);
    var fuerte = fuerteContra(tipos, tabla);
    var resultado = { weak: [], resist: [], immune: [], strong: [] };
    var i;
    for (var atacante in defensa) {
        var m = defensa[atacante];
        var entrada = { tipo: atacante, extra: textoMultiplicador(m) };
        if (m === 0) resultado.immune.push({ tipo: atacante, extra: "" });
        else if (m > 1) resultado.weak.push(entrada);
        else if (m < 1) resultado.resist.push(entrada);
    }
    for (i = 0; i < fuerte.length; i++) {
        resultado.strong.push({ tipo: fuerte[i], extra: "" });
    }
    // Primero las debilidades x4 y las resistencias x1/4
    resultado.weak.sort(function(a, b) { return defensa[b.tipo] - defensa[a.tipo]; });
    resultado.resist.sort(function(a, b) { return defensa[a.tipo] - defensa[b.tipo]; });
    return resultado;
}

function panelTipos(pokemon) {
    var datos = calcularInteracciones(pokemon.tipos, pokemon.gen);
    if (!datos) return getText("error_load_data");

    var secciones = [
        { texto: "weak_against", lista: datos.weak },
        { texto: "resistant_to", lista: datos.resist },
        { texto: "immune_to", lista: datos.immune },
        { texto: "strong_against", lista: datos.strong }
    ];
    var html = "<div class='type-header'>" + getText("interactions") + "</div>";
    for (var s = 0; s < secciones.length; s++) {
        var lista = secciones[s].lista;
        if (!lista.length) continue;
        html += "<div class='type-section'><strong>" + getText(secciones[s].texto) + "</strong>";
        for (var i = 0; i < lista.length; i++) html += chipTipo(lista[i].tipo, lista[i].extra);
        html += "</div>";
    }
    var cambios = (historia[claveDe(pokemon)] || {}).t || [];
    if (cambios.length) {
        html += "<div class='titulo-seccion'>" + getText("changes") + "</div>";
        for (var c = 0; c < cambios.length; c++) {
            html += "<div><b>" + getText("until") + " " + cambios[c][0] + ":</b> ";
            for (var t = 0; t < cambios[c][1].length; t++) html += chipTipo(cambios[c][1][t]);
            html += "</div>";
        }
    }
    var tabla = pokemon.gen === 1 ? "gen1" : (pokemon.gen < 6 ? "gen2" : "gen6");
    return html + "<div class='type-section'><a href='index.html#" + tabla + "' class='table-button'>" +
           getText("check_type_chart") + "</a></div>";
}

// ---------- Pestaña Evolución ----------

function panelEvolucion(pokemon) {
    var raiz = pokemon;
    var vueltas = 0;
    while (preEvoluciones[raiz.id] && vueltas < 3) {
        raiz = preEvoluciones[raiz.id];
        vueltas++;
    }
    if (raiz.id === pokemon.id && !pokemon.evolucion.length) {
        return "<b>" + getText("no_evolutions") + "</b>";
    }
    return "<div class='titulo-seccion'>" + getText("family") + "</div>" + ramaEvolutiva(raiz, null, 0, pokemon);
}

function ramaEvolutiva(pokemon, condiciones, nivel, actual) {
    var html = "<div class='familia' style='margin-left:" + (nivel * 14) + "px'>" +
               "<a href='#" + pokemon.id + "' class='evo-link" + (pokemon.id === actual.id ? " actual" : "") +
               "' onclick='return verPokemon(" + pokemon.id + ");'><img src='" + rutaSprite(pokemon.id) +
               "' alt=''> " + pokemon.nombre + "</a>";
    if (condiciones) {
        html += "<div class='condiciones'>";
        for (var c = 0; c < condiciones.length; c++) html += "- " + traducirCondicion(condiciones[c]) + "<br>";
        html += "</div>";
    }
    html += "</div>";

    for (var i = 0; i < pokemon.evolucion.length && nivel < 3; i++) {
        var destino = pokemonPorNombre[simplificar(pokemon.evolucion[i].b)];
        if (destino) html += ramaEvolutiva(destino, pokemon.evolucion[i].condiciones, nivel + 1, actual);
    }
    return html;
}

function enlacePokemon(pokemon) {
    return "<a href='#" + pokemon.id + "' class='evo-link' onclick='return verPokemon(" + pokemon.id + ");'>" +
           pokemon.nombre + "</a>";
}

// ---------- Pestaña Formas ----------

function panelFormas(pokemon) {
    var otras = formasPorEspecie[pokemon.id];
    if (!otras) return "<b>" + getText("no_forms") + "</b>";

    var todas = [pokeData[pokemon.id - 1]];
    for (var i = 0; i < otras.length; i++) todas.push(pokemonForma(otras[i]));

    var html = "<div class='titulo-seccion'>" + getText("choose_form") + "</div>";
    for (var j = 0; j < todas.length; j++) {
        var p = todas[j];
        var tipos = "";
        for (var t = 0; t < p.tipos.length; t++) tipos += chipTipo(p.tipos[t]);
        html += "<a href='#" + claveDe(p) + "' class='forma" + (claveDe(p) === claveDe(pokemon) ? " actual" : "") +
                "' onclick='return verPokemon(" + claveDe(p) + ");'><img src='" + rutaSprite(claveDe(p)) +
                "' alt=''><span>" + p.nombre + "<br>" + tipos + "</span></a>";
    }
    return html;
}

// ---------- Pestaña Zonas ----------

var zonasComun = null;
var zonasCache = {};

// Mapa de la región con un recuadro en cada lugar de la lista (por partes si la región las tiene)
function mapaMarcado(region, lugares) {
    var hay = false;
    for (var id in lugares) {
        if (zonasMapa[id]) hay = true;
    }
    if (!hay) return mapaDeRegion(region);
    var porPartes = mapaPorPartes(region, lugares);
    if (porPartes) return porPartes;
    var marcas = "";
    for (id in lugares) {
        var c = zonasMapa[id];
        if (c) marcas += "<span class='marca' id='marca-" + id + "' style='left:" + c[0] / 10 + "%;top:" + c[1] / 10 +
                         "%;width:" + c[2] / 10 + "%;height:" + c[3] / 10 + "%'></span>";
    }
    return "<div class='mapa-marcado' id='mapa-" + region + "'><img src='mapas/" + region + ".jpg?v=4' alt='" + region + "'>" + marcas + "</div>" +
           "<div class='tenue'>" + getText("tap_place") + "</div>";
}

// Resalta un lugar, ampliando la parte del mapa donde está, y sube el mapa a la pantalla de arriba
function senalar(id) {
    var region, i;
    for (var r in estadoMapa) {
        if (estadoMapa[r].lugares[id]) region = r;
    }
    if (region && zonasMapa[id]) {
        var est = estadoMapa[region];
        var destino = sectorDeCaja(region, zonasMapa[id]);
        // Sin sector que lo contenga se deja el mapa entero; si ya se ve, no se cambia
        if (sectoresDe(region) && est.sector !== destino && !(est.sector === 0 && !destino)) est.sector = destino;
        est.sel = id;
        var contenedor = document.getElementById("mw-" + region);
        if (contenedor) contenedor.innerHTML = htmlMapa(region);
    }
    var marcas = document.getElementById("panel").getElementsByTagName("span");
    for (i = 0; i < marcas.length; i++) {
        if (marcas[i].className.indexOf("marca") === 0) marcas[i].className = "marca";
    }
    var marca = document.getElementById("marca-" + id);
    if (!marca) return false;
    marca.className = "marca sel";
    var y = 0;
    for (var e = marca.parentNode; e; e = e.offsetParent) y += e.offsetTop;
    var tapa = document.getElementById("arriba").offsetHeight + 8;
    if (PANTALLA_SUPERIOR) tapa = 8;   // en 3DS la ficha queda en la otra pantalla
    if (ES_MOVIL) tapa = 48;            // en el teléfono solo tapan las pestañas
    window.scrollTo(0, y > tapa + PANTALLA_SUPERIOR ? y - tapa : PANTALLA_SUPERIOR);
    return false;
}

function cargarZonas(pokemon) {
    var n = bloqueDe(pokemon.id);
    function refrescar() {
        if (ultimoPokemon && pestanaActual === "zones" && zonasComun && zonasCache[bloqueDe(ultimoPokemon.id)]) actualizarPanel();
    }
    cargarDato("datos/zonas/comun.json?v=3", function(d) { zonasComun = d; }, refrescar);
    cargarDato(URL_SECTORES, function() {}, refrescar);
    cargarDato("datos/zonas/mapa.json?v=3", function(d) { zonasMapa = d; }, refrescar);
    cargarDato("datos/zonas/p" + n + ".json?v=6", function(d) { zonasCache[n] = d; }, refrescar);
}

function juegoGuardado() {
    return leerLista("pokeGame")[0];
}

function elegirJuego(id) {
    guardarLista("pokeGame", [parseInt(id, 10)]);
    actualizarPanel();
}

function panelZonas(pokemon) {
    var bloque = zonasCache[bloqueDe(pokemon.id)];
    if (!zonasComun || !bloque || !zonasMapa) {
        cargarZonas(pokemon);
        // Puede que ya estuvieran descargados
        bloque = zonasCache[bloqueDe(pokemon.id)];
        if (!zonasComun || !bloque || !zonasMapa) return getText("loading");
    }
    var l = indiceIdioma();
    var grupos = bloque.p[pokemon.id];
    var aviso = pokemon.forma ? "<div class='note'>" + getText("base_zones") + "</div>" : "";

    if (!grupos) {
        var previo = preEvoluciones[pokemon.id];
        return aviso + "<b>" + getText("no_zones") + "</b>" +
               (previo ? "<br><br>" + getText("see_previous") + " " + enlacePokemon(previo) : "");
    }

    // Juegos en los que aparece, en orden de salida
    var juegos = [];
    var porJuego = {};
    var g, i;
    for (g = 0; g < grupos.length; g++) {
        for (i = 0; i < grupos[g][0].length; i++) {
            juegos.push(grupos[g][0][i]);
            porJuego[grupos[g][0][i]] = grupos[g][1];
        }
    }
    juegos.sort(function(a, b) { return a - b; });

    var elegido = juegoGuardado();
    var noEsta = "";
    var mio = miJuego();
    // Otra versión del mismo juego también sirve
    if (mio && !porJuego[elegido]) {
        for (i = 0; i < mio[5].length; i++) {
            if (porJuego[mio[5][i]]) { elegido = mio[5][i]; break; }
        }
    }
    if (mio && !mio[5].length) {
        noEsta = "<div class='note'>" + getText("no_game_data") + " " + nombreJuego(mio) + "</div>";
        if (!porJuego[elegido]) elegido = juegos[0];
    } else if (!porJuego[elegido]) {
        if (elegido && zonasComun.v[elegido]) {
            noEsta = "<div class='note'>" + getText("not_in_game") + " " + zonasComun.v[elegido][l] + "</div>";
        }
        elegido = juegos[0];
    }

    var html = aviso + noEsta + "<b>" + getText("game") + "</b> <select onchange='elegirJuego(this.value);'>";
    for (i = 0; i < juegos.length; i++) {
        html += "<option value='" + juegos[i] + "'" + (juegos[i] === elegido ? " selected" : "") + ">" +
                zonasComun.v[juegos[i]][l] + "</option>";
    }
    html += "</select>";

    var lugares = porJuego[elegido];
    var porRegion = {};
    var idsRegion = {};
    for (i = 0; i < lugares.length; i++) {
        var lugar = bloque.l[lugares[i][0]];
        var region = zonasComun.r[lugar[2]] || getText("other_region");
        if (!porRegion[region]) {
            porRegion[region] = "";
            idsRegion[region] = {};
        }
        var id = lugares[i][0];
        idsRegion[region][id] = true;
        var nombreLugar = lugar[[0, 1, 3][l]];
        if (zonasMapa[id]) nombreLugar = "<a href='#' class='lugar' onclick='return senalar(" + id + ");'>&#9673; " + nombreLugar + "</a>";
        porRegion[region] += "<tr" + (zonasMapa[id] ? " onclick='senalar(" + id + ");'" : "") + "><td><b>" + nombreLugar + "</b><br>" + zonasComun.m[lugares[i][1]][l] + "</td><td class='nivel'>" +
                             getText("lv") + " " + lugares[i][2] + (lugares[i][3] > lugares[i][2] ? "-" + lugares[i][3] : "") +
                             (lugares[i][4] ? "<br>" + lugares[i][4] + "%" : "") + "</td></tr>";
    }
    for (var nombre in porRegion) {
        html += "<div class='titulo-seccion'>" + getText("region") + " " + nombreRegion(nombre) + "</div>" +
                mapaMarcado(nombre.toLowerCase(), idsRegion[nombre]) + "<table class='datos'>" +
                porRegion[nombre] + "</table>";
    }
    return html;
}

// ---------- Favoritos y equipo ----------

function actualizarBotones() {
    var fav = document.getElementById("fav-btn");
    var equipo = document.getElementById("team-btn");
    var id = ultimoPokemon ? claveDe(ultimoPokemon) : 0;
    var esFav = leerLista("pokeFavs").indexOf(id) >= 0;
    var enEquipo = leerLista("pokeTeam").indexOf(id) >= 0;

    document.getElementById("shiny-btn").className = "button-small " + (verShiny ? "activo" : "gris");

    fav.textContent = esFav ? "★" : "☆";
    fav.className = "button-small " + (esFav ? "activo" : "gris");
    equipo.textContent = getText(enEquipo ? "in_team" : "team");
    equipo.className = "button-small " + (enEquipo ? "activo" : "gris");
}

function alternarEnLista(clave, maximo) {
    if (!ultimoPokemon) return false;
    var lista = leerLista(clave);
    var posicion = lista.indexOf(claveDe(ultimoPokemon));
    if (posicion >= 0) {
        lista.splice(posicion, 1);
    } else if (maximo && lista.length >= maximo) {
        // Aviso en el propio botón, sin ventana emergente
        document.getElementById("team-btn").textContent = getText("team_full");
        setTimeout(actualizarBotones, 1500);
        return false;
    } else {
        lista.push(claveDe(ultimoPokemon));
    }
    guardarLista(clave, lista);
    actualizarBotones();
    return false;
}

function alternarFavorito() {
    return alternarEnLista("pokeFavs", 0);
}

function alternarEquipo() {
    return alternarEnLista("pokeTeam", 6);
}

// ---------- Condiciones de evolución ----------

var terminos = {};   // datos/terminos.json: [España, inglés, latino]

var etiquetasEn = {
    "Nivel mínimo": "Min. level",
    "Metodo": "Method",
    "Objeto": "Item",
    "Objeto equipado": "Held item",
    "Felicidad mínima": "Min. happiness",
    "Momento del día": "Time of day",
    "Movimiento conocido": "Known move",
    "Género": "Gender",
    "Ubicación": "Location",
    "Intercambiado por especie": "Traded for",
    "Tipo de movimiento conocido": "Knows a move of type",
    "Afecto mínimo": "Min. affection",
    "Belleza mínima": "Min. beauty",
    "Especie en el equipo": "Species in party",
    "Tipo en el equipo": "Type in party",
    "Girar consola": "Turn the console upside down",
    "Clima es lluvioso": "While raining"
};

var valoresEs = {
    "other": "Especial",
    "day": "Día",
    "dia": "Día",
    "night": "Noche",
    "dusk": "Atardecer",
    "fairy": "Hada"
};

var valoresEn = {
    "other": "Special",
    "day": "Day",
    "dia": "Day",
    "night": "Night",
    "dusk": "Dusk",
    "fairy": "Fairy",
    "Subir Nivel": "Level up",
    "Usando Objeto": "Use item",
    "Intercambio": "Trade",
    "Piedra trueno": "Thunder Stone",
    "Piedra lunar": "Moon Stone",
    "Piedra fuego": "Fire Stone",
    "Piedra hoja": "Leaf Stone",
    "Piedra solar": "Sun Stone",
    "Piedra agua": "Water Stone",
    "Piedra día": "Shiny Stone",
    "Piedra noche": "Dusk Stone",
    "Piedra alba": "Dawn Stone",
    "Piedra hielo": "Ice Stone",
    "Bloque de turba": "Peat Block",
    "Armadura auspiciosa": "Auspicious Armor",
    "Armadura maldita": "Malicious Armor"
};

// Valores con formato "three-critical-hits" -> "Three critical hits"
function arreglarSlug(valor) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(valor)) return valor;
    var texto = valor.replace(/-/g, " ");
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function traducirCondicion(condicion) {
    var corte = condicion.indexOf(": ");
    var etiqueta = corte < 0 ? condicion : condicion.substring(0, corte);
    var valor = corte < 0 ? "" : condicion.substring(corte + 2);
    var valores = currentLang === "en" ? valoresEn : valoresEs;

    if (etiqueta === "Comparación de estadísticas") {
        var signo = valor === "1" ? ">" : (valor === "-1" ? "<" : "=");
        return currentLang === "en" ? "Attack " + signo + " Defense" : "Ataque " + signo + " Defensa";
    }
    if (currentLang === "en") {
        etiqueta = etiquetasEn[etiqueta] || etiqueta;
    } else if (etiqueta === "Metodo") {
        etiqueta = "Método";
    }
    if (!valor || valor === "True") return etiqueta;
    var termino = terminos.hasOwnProperty(valor) ? terminos[valor] : null;
    valor = termino ? termino[indiceIdioma()] : (valores.hasOwnProperty(valor) ? valores[valor] : arreglarSlug(valor));
    return etiqueta + ": " + valor;
}

// ---------- Sprites ----------

var imageCache = {};
var ordenCache = [];

function precargarImagen(src, callback) {
    if (imageCache[src]) {
        if (callback) callback(imageCache[src]);
        return;
    }
    var img = new Image();
    img.onload = function() {
        if (!imageCache[src]) {
            imageCache[src] = img;
            ordenCache.push(src);
            if (ordenCache.length > MAX_IMAGE_CACHE) delete imageCache[ordenCache.shift()];
        }
        if (callback) callback(img);
    };
    img.onerror = function() {
        if (callback) callback(null);
    };
    img.src = src;
}

// ---------- Navegación ----------

function navegarPokemon(direccion) {
    if (!pokeData.length) return;

    var id;
    if (ultimoPokemon) {
        id = ultimoPokemon.id + direccion;
    } else {
        id = direccion > 0 ? 1 : pokeData.length;
    }
    if (!pokemonPorId(id)) return;

    document.getElementById("pokeInput").value = id;
    mostrarResultado(pokemonPorId(id));

    // Precargar el siguiente en la dirección de navegación
    if (pokemonPorId(id + direccion)) {
        precargarImagen(rutaSprite(id + direccion));
    }
}

function manejarTeclas(event) {
    var sugerencias = document.getElementById("sugerencias");
    var visibles = sugerencias.style.display === "block";
    var items = sugerencias.getElementsByClassName("sugerencia-item");
    var seleccionado = -1;
    var i;

    for (i = 0; i < items.length; i++) {
        if (/\bselected\b/.test(items[i].className)) seleccionado = i;
    }

    // En el orden de la página y sin lo que está oculto (no puede recibir el foco)
    var todos = document.querySelectorAll("#resumen a, .barra-top a, .barra-top select, #recientes a, .pestanas button, " +
        "#selector-gen select, #panel a, #panel select, #search-container button, #search-container input");
    var navegables = [];
    for (i = 0; i < todos.length; i++) {
        if (todos[i].offsetWidth > 0 && !todos[i].disabled) navegables.push(todos[i]);
    }
    var activo = document.activeElement;
    var indice = navegables.indexOf(activo);

    if (event.keyCode === 37 || event.keyCode === 39) {
        // Izquierda / derecha
        if (visibles && seleccionado >= 0) return;
        // Fuera de la consola las flechas mueven el cursor dentro del buscador
        if (ES_MOVIL && activo && activo.id === "pokeInput") return;
        var destino = indice + (event.keyCode === 37 ? -1 : 1);
        if (destino >= 0 && destino < navegables.length) {
            navegables[destino].focus();
            event.preventDefault();
        }
    } else if (event.keyCode === 40 || event.keyCode === 38) {
        // Abajo / arriba: recorrer sugerencias (sin ellas, desplazar la página)
        if (!visibles) return;
        event.preventDefault();
        var nuevo = event.keyCode === 40 ? seleccionado + 1 : seleccionado - 1;
        if (nuevo >= 0 && nuevo < items.length) {
            if (seleccionado >= 0) items[seleccionado].className = items[seleccionado].className.replace(/ ?\bselected\b/, "");
            items[nuevo].className += " selected";
        }
    } else if (event.keyCode === 13) {
        if (visibles && seleccionado >= 0) {
            elegirSugerencia(items[seleccionado].getAttribute("data-id"));
            event.preventDefault();
        } else if (activo.id === "pokeInput") {
            buscar();
            event.preventDefault();
        } else if (activo.tagName === "BUTTON" || (activo.tagName === "INPUT" && activo.type === "submit")) {
            activo.click();
            event.preventDefault();
        }
    }
}

// ---------- Sugerencias ----------

function ocultarSugerencias() {
    var sugerencias = document.getElementById("sugerencias");
    if (sugerencias) sugerencias.style.display = "none";
}

function elegirSugerencia(id) {
    ocultarSugerencias();
    verPokemon(parseInt(id, 10));
}

function autocompletar() {
    var input = document.getElementById("pokeInput");
    var contenedor = document.getElementById("sugerencias");
    var clave = simplificar(input.value);
    var lista = clave ? buscarPorInicio(clave, 3) : [];

    if (!lista.length) {
        ocultarSugerencias();
        return;
    }

    var html = "";
    for (var i = 0; i < lista.length; i++) {
        html += '<div class="sugerencia-item" data-id="' + lista[i].id + '">' + lista[i].nombre + '</div>';
    }
    contenedor.innerHTML = html;
    contenedor.style.display = "block";

    var items = contenedor.getElementsByClassName("sugerencia-item");
    for (var j = 0; j < items.length; j++) {
        items[j].onclick = function() {
            elegirSugerencia(this.getAttribute("data-id"));
        };
    }
}

// ---------- Inicio ----------

window.onload = function() {
    var indicador = document.createElement("div");
    indicador.id = "loadingIndicator";
    indicador.textContent = getText("loading");
    indicador.style.textAlign = "center";
    indicador.style.margin = "20px 0";
    var contenedor = document.getElementById("search-container");
    contenedor.parentNode.insertBefore(indicador, contenedor);

    var input = document.getElementById("pokeInput");
    // Deshabilitado hasta que los datos estén cargados
    input.disabled = true;
    input.addEventListener("input", autocompletar);
    input.addEventListener("blur", function() {
        setTimeout(ocultarSugerencias, 200);
    });

    document.addEventListener("keydown", manejarTeclas);
    window.addEventListener("hashchange", abrirDesdeHash);

    cargarDatos();
};

// ---------- Textos de la página ----------

function updatePageTexts() {
    document.getElementById('back-btn').textContent = getText('back');
    document.getElementById('menu-btn').textContent = getText('menu');
    document.getElementById('search-btn').value = getText('search');
    document.getElementById('pokeInput').setAttribute('aria-label', getText('search'));
    document.getElementById('btn-lang').value = currentLang;
    document.getElementById('tab-info').textContent = getText('tab_info');
    document.getElementById('tab-stats').textContent = getText('tab_stats');
    document.getElementById('tab-types').textContent = getText('tab_types');
    document.getElementById('tab-evo').textContent = getText('tab_evo');
    document.title = getText('title');
    document.getElementById('pista').textContent = getText('hint');
    document.getElementById('tab-zones').textContent = getText('tab_zones');
    document.getElementById('tab-moves').textContent = getText('tab_moves');
    document.getElementById('tab-forms').textContent = getText('tab_forms');
    actualizarBotones();
    actualizarInfoPokemon();
}

window.addEventListener("load", updatePageTexts);
seguirPantalla("arriba");
