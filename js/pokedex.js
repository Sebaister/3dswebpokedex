// Lista, favoritos y mapas (ES5, compatible con 3DS). Mi equipo está en equipo.js
var POR_PAGINA = 20;
var pokemons = null;
var tabla = null;
var tiposTodos = null;   // tablas de tipos de cada generación
var vista = "lista";
var filtro = { gen: "", tipo: "", pagina: 0 };
var formas = {};
var regiones = {};   // datos/regiones.json: Pokédex de cada región, en su orden
var CATEGORIAS = ["alola", "galar", "hisui", "paldea", "gmax", "mega", "otra"];

// La posición se guarda en la dirección para volver al mismo sitio
function guardarEstado() {
    if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + [vista, filtro.gen, filtro.tipo, filtro.pagina].join("/"));
    }
}

function leerEstado() {
    var partes = window.location.hash.replace("#", "").split("/");
    if (/^(lista|favoritos|equipo|mapas)$/.test(partes[0])) vista = partes[0];
    var juego = miJuego();
    // Sin filtro en la dirección, la lista empieza en la región del juego elegido
    filtro.gen = partes.length > 1 ? partes[1] : (juego ? "r-" + juego[4] : "");
    if (juego && REGIONES.indexOf(juego[4]) >= 0) region = juego[4];
    filtro.tipo = partes[2] || "";
    filtro.pagina = parseInt(partes[3], 10) || 0;
    // La dirección la puede escribir cualquiera y esto acaba dentro de la página
    if (!filtroValido(filtro.gen)) filtro.gen = "";
    if (!/^[a-z]*$/.test(filtro.tipo)) filtro.tipo = "";   // tipo, o región en Mapas
}

// "", una generación, "r-" + región o una categoría de formas
function filtroValido(gen) {
    if (gen.indexOf("r-") === 0) return REGIONES.indexOf(gen.substring(2)) >= 0;
    return /^[1-9]?$/.test(gen) || CATEGORIAS.indexOf(gen) >= 0;
}

function abrirVista(nombre) {
    pendientes = [];
    if (nombre !== vista) { filtro.tipo = ""; filtro.pagina = 0; }
    vista = nombre;
    dibujar();
    volverAPestanas();
}

// Especie (1-1025) o forma (desde 10001)
function porClave(clave) {
    if (clave <= 10000) return pokemons[clave - 1];
    var f = formas[clave];
    if (!f) return null;
    return { id: f[0], clave: clave, nombre: f[currentLang === "en" ? 2 : (currentLang === "la" ? 10 : 1)], tipos: f[3], categoria: f[9] };
}

function tarjeta(pokemon) {
    var clave = pokemon.clave || pokemon.id;
    return "<a class='tarjeta' href='busqueda.html#" + clave + "'><img src='" + rutaSprite(clave) +
           "' alt=''>#" + pokemon.id + "<br>" + pokemon.nombre + "</a> ";
}

function opcion(valor, texto, actual) {
    return "<option value='" + valor + "'" + (String(valor) === String(actual) ? " selected" : "") + ">" + texto + "</option>";
}

function opcionesTipos(actual, primera) {
    var html = opcion("", primera, actual);
    for (var tipo in tabla) html += opcion(tipo, nombreTipo(tipo), actual);
    return html;
}

// ---------- Lista ----------

// "r-kanto" -> "kanto"
function regionFiltrada() {
    return filtro.gen.indexOf("r-") === 0 ? filtro.gen.substring(2) : "";
}

function textoRegion(clave) {
    return getText("region_de").replace("{0}", nombreRegion(clave));
}

function filtrados() {
    var lista = [];
    var origen = pokemons;
    var porForma = CATEGORIAS.indexOf(filtro.gen) >= 0;
    if (porForma) {
        origen = [];
        for (var clave in formas) {
            if (formas[clave][9] === filtro.gen) origen.push(porClave(parseInt(clave, 10)));
        }
        origen.sort(function(a, b) { return a.id - b.id || a.clave - b.clave; });
    }
    var region = regionFiltrada();
    if (region) {
        origen = [];
        var ids = regiones[region] || [];
        for (var r = 0; r < ids.length; r++) origen.push(pokemons[ids[r] - 1]);
    }
    for (var i = 0; i < origen.length; i++) {
        var p = origen[i];
        if (!porForma && !region && filtro.gen && determinarGeneracion(p.id) !== filtro.gen + "gen") continue;
        if (filtro.tipo) {
            var coincide = false;
            for (var j = 0; j < p.tipos.length; j++) {
                if (normalizarTipo(p.tipos[j]) === filtro.tipo) coincide = true;
            }
            if (!coincide) continue;
        }
        lista.push(p);
    }
    return lista;
}

function cambiarFiltro() {
    filtro.gen = document.getElementById("f-gen").value;
    filtro.tipo = document.getElementById("f-tipo").value;
    filtro.pagina = 0;
    dibujar();
}

function pasarPagina(direccion) {
    filtro.pagina += direccion;
    dibujar();
    irArriba();
    return false;
}

// Con una generación elegida se muestran todos; las regiones y el resto van por páginas
function porPagina(total) {
    if (/^[1-9]$/.test(filtro.gen)) return total;
    // Algunas regiones tienen cientos: de a 160 para no agotar la memoria de la consola
    return regionFiltrada() ? 160 : POR_PAGINA;
}

function botonesPagina(paginas) {
    if (paginas < 2) return "";
    return "<div class='paginas'><a href='#' class='button-small azul' onclick='return pasarPagina(-1);'" +
           (filtro.pagina > 0 ? "" : " style='visibility:hidden'") + ">" + getText("prev") + "</a> " +
           (filtro.pagina + 1) + " / " + paginas +
           " <a href='#' class='button-small azul' onclick='return pasarPagina(1);'" +
           (filtro.pagina < paginas - 1 ? "" : " style='visibility:hidden'") + ">" + getText("next") + "</a></div>";
}

var pendientes = [];   // tarjetas que aún no se han dibujado
var PRIMERAS = 42;

function cargarMas() {
    var rejilla = document.getElementById("rejilla-lista");
    if (!pendientes.length || !rejilla) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    if (document.documentElement.scrollHeight - y - window.innerHeight > 400) return;
    var tanda = pendientes.splice(0, 30);
    var html = "";
    for (var i = 0; i < tanda.length; i++) html += tarjeta(tanda[i]);
    rejilla.insertAdjacentHTML("beforeend", html);
}

window.addEventListener("scroll", cargarMas, false);
setInterval(cargarMas, 300);

function vistaLista() {
    var gens = opcion("", getText("all_gens"), filtro.gen);
    for (var g = 1; g <= 9; g++) gens += opcion(g, "Gen " + g, filtro.gen);
    for (var clave in regiones) gens += opcion("r-" + clave, textoRegion(clave), filtro.gen);
    for (var c = 0; c < CATEGORIAS.length; c++) gens += opcion(CATEGORIAS[c], getText(CATEGORIAS[c]), filtro.gen);
    document.getElementById("controles").innerHTML =
        "<select id='f-gen' onchange='cambiarFiltro();'>" + gens + "</select>" +
        "<select id='f-tipo' onchange='cambiarFiltro();'>" + opcionesTipos(filtro.tipo, getText("all_types")) + "</select>";

    var lista = filtrados();
    if (!lista.length) return getText("none");

    var tamano = porPagina(lista.length);
    var paginas = Math.ceil(lista.length / tamano);
    if (filtro.pagina >= paginas || filtro.pagina < 0) filtro.pagina = 0;

    var html = botonesPagina(paginas) + "<div class='rejilla' id='rejilla-lista'>";
    var fin = Math.min(lista.length, (filtro.pagina + 1) * tamano);
    var inicio = filtro.pagina * tamano;
    pendientes = lista.slice(Math.min(fin, inicio + PRIMERAS), fin);
    for (var i = inicio; i < fin && i < inicio + PRIMERAS; i++) html += tarjeta(lista[i]);
    return html + "</div>" + botonesPagina(paginas);
}

// ---------- Favoritos y equipo ----------

function porIds(ids) {
    var lista = [];
    for (var i = 0; i < ids.length; i++) {
        var p = porClave(ids[i]);
        if (p) lista.push(p);
    }
    return lista;
}

function vistaFavoritos() {
    var lista = porIds(leerLista("pokeFavs"));
    if (!lista.length) return "<p>" + getText("no_favs") + "</p>";
    var html = "<div class='rejilla'>";
    for (var i = 0; i < lista.length; i++) html += tarjeta(lista[i]);
    return html + "</div>";
}

// ---------- Mapas ----------

var region = "kanto";

function elegirRegion(valor) {
    region = valor;
    filtro.tipo = valor; // se recuerda en la dirección
    dibujar();
}

function vistaMapas() {
    if (REGIONES.indexOf(filtro.tipo) >= 0) region = filtro.tipo;
    var opciones = "";
    for (var i = 0; i < REGIONES.length; i++) opciones += opcion(REGIONES[i], nombreRegion(REGIONES[i]), region);
    document.getElementById("controles").innerHTML = "<select onchange='elegirRegion(this.value);'>" + opciones + "</select>";
    cargarDato(URL_SECTORES, function() {}, dibujar);
    var anterior = estadoMapa[region];
    var mapa = mapaPorPartes(region, null);
    // Se mantiene el sector elegido mientras se cambia de vista y se vuelve
    if (mapa && anterior && sectoresDe(region)) {
        estadoMapa[region].sector = anterior.sector;
        mapa = "<div id='mw-" + region + "'>" + htmlMapa(region) + "</div>";
    }
    return (mapa || mapaDeRegion(region)) + "<p class='note'>" + getText("credit") + "</p>";
}

// ---------- Pantalla de arriba ----------

var LOGO = "<img class='logo-dex' src='sprites/pokelogo.png' alt=''>";

function dibujarArriba() {
    var html = "";
    var i;
    document.getElementById("seccion").textContent = getText(vista);
    if (vista === "lista") {
        var total = filtrados().length;
        var partes = [];
        if (filtro.gen) partes.push(regionFiltrada() ? textoRegion(regionFiltrada()) : (CATEGORIAS.indexOf(filtro.gen) >= 0 ? getText(filtro.gen) : "Gen " + filtro.gen));
        html = LOGO + "<div class='dato-grande'>" + total + " Pokémon</div>" +
               "<div>" + partes.join("") + (filtro.tipo ? " " + chipTipo(filtro.tipo) : "") + "</div>";
        if (total > porPagina(total)) html += "<div class='tenue'>" + (filtro.pagina + 1) + " / " + Math.ceil(total / porPagina(total)) + "</div>";
    } else if (vista === "favoritos") {
        html = LOGO + "<div class='dato-grande'>★ " + porIds(leerLista("pokeFavs")).length + "</div>";
    } else if (vista === "equipo") {
        var equipo = porIds(leerLista("pokeTeam"));
        html = "<div class='dato-grande'>" + equipo.length + " / 6</div><div>";
        for (i = 0; i < equipo.length; i++) {
            html += "<img class='mini' src='" + rutaSprite(equipo[i].clave || equipo[i].id) + "' alt=''>";
            if (i === 2) html += "<br>";
        }
        html += "</div>";
    } else {
        html = "<img class='mapa-arriba' src='mapas/" + region + ".jpg?v=4' alt=''><div>" + nombreRegion(region) + "</div>";
    }
    document.getElementById("info-dex").innerHTML = html;
}

// ---------- Dibujo y carga ----------

function updatePageTexts() {
    dibujar();
}

function dibujar() {
    document.getElementById("back-btn").textContent = getText("back");
    document.getElementById("search-link").textContent = getText("search");
    document.getElementById("btn-lang").value = currentLang;
    var nombres = ["lista", "favoritos", "equipo", "mapas"];
    for (var i = 0; i < nombres.length; i++) {
        var boton = document.getElementById("tab-" + nombres[i]);
        boton.textContent = getText(nombres[i]);
        boton.className = nombres[i] === vista ? "activo" : "";
    }
    if (!pokemons || !tabla) return;

    document.getElementById("controles").innerHTML = "";
    var vistas = { lista: vistaLista, favoritos: vistaFavoritos, equipo: vistaEquipo, mapas: vistaMapas };
    document.getElementById("vista").innerHTML = vistas[vista]();
    document.getElementById("vista").className = "vista-" + vista;
    dibujarArriba();
    guardarEstado();
}

leerEstado();
dibujar();
function cargar() {
    document.getElementById("vista").innerHTML = getText("loading");
    pedirVarios(["datos/types.json?v=6", "datos/pokedata.json?v=6", "datos/formas.json?v=7",
                 "datos/regiones.json?v=1"], function(datos, errores) {
        if (!datos[0] || !datos[1]) {
            var error = errores[0] || errores[1];
            document.getElementById("vista").innerHTML = getText(error);
            return avisarFallo(error);
        }
        tiposTodos = datos[0];
        tabla = tiposTodos.gen6;
        formas = datos[2] || {};
        regiones = datos[3] || {};
        pokemons = datos[1];
        dibujar();
    });
}
reintentarPagina = function() {
    if (!pokemons) return cargar();
    dibujar();
};
cargar();
// Al volver con el botón atrás, refrescar favoritos y equipo
window.addEventListener("pageshow", function(evento) {
    if (evento.persisted) dibujar();
});
seguirPantalla("arriba-dex");
