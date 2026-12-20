// Lista, favoritos, equipo y calculadora (ES5, compatible con 3DS)
var textos = {
    "es": {
        "back": "Inicio", "search": "Buscar", "mapas": "Mapas", 
        "credit": "Mapas: WikiDex. Pokémon es de Nintendo.", "lista": "Lista", "favoritos": "Favoritos",
        "equipo": "Equipo", "calc": "Calculadora", "all_gens": "Todas las gen.", "region_de": "Región {0}", "all_types": "Todos los tipos",
        "prev": "Anterior", "next": "Siguiente", "none": "No hay resultados.",
        "no_favs": "Aún no tienes favoritos. Marca ☆ en la ficha de un Pokémon.",
        "no_team": "Tu equipo está vacío. Pulsa +Equipo en la ficha de un Pokémon.",
        "remove": "Quitar", "type": "Ataque", "weak": "Débiles", "resist": "Resisten",
        "analysis": "Debilidades del equipo", "uncovered": "Sin golpe súper eficaz contra:",
        "covered": "¡Tu equipo cubre todos los tipos!", "type1": "Tipo 1", "type2": "Tipo 2 (opcional)",
        "takes": "Al defender", "alola": "Formas de Alola", "galar": "Formas de Galar", "hisui": "Formas de Hisui",
        "paldea": "Formas de Paldea", "mega": "Mega y primigenias", "otra": "Otras variantes", "hits": "Al atacar (súper eficaz contra):",
        "error": "Error al cargar los datos"
    },
    "en": {
        "back": "Home", "search": "Search", "mapas": "Maps", 
        "credit": "Maps: WikiDex. Pokémon belongs to Nintendo.", "lista": "List", "favoritos": "Favorites",
        "equipo": "Team", "calc": "Calculator", "all_gens": "All gens", "region_de": "{0} (region)", "all_types": "All types",
        "prev": "Previous", "next": "Next", "none": "No results.",
        "no_favs": "No favorites yet. Tap ☆ on a Pokémon page.",
        "no_team": "Your team is empty. Tap +Team on a Pokémon page.",
        "remove": "Remove", "type": "Attack", "weak": "Weak", "resist": "Resist",
        "analysis": "Team weaknesses", "uncovered": "No super effective hit against:",
        "covered": "Your team covers every type!", "type1": "Type 1", "type2": "Type 2 (optional)",
        "takes": "When defending", "alola": "Alolan forms", "galar": "Galarian forms", "hisui": "Hisuian forms",
        "paldea": "Paldean forms", "mega": "Mega & Primal", "otra": "Other forms", "hits": "When attacking (super effective against):",
        "error": "Error loading data"
    }
};

textos.la = copiarIdioma(textos.es, { "no_favs": "Todavía no tienes favoritos. Marca ☆ en la ficha de un Pokémon.",
    "no_team": "Tu equipo está vacío. Presiona +Equipo en la ficha de un Pokémon." });

var currentLang = leerIdioma();

var POR_PAGINA = 20;
var pokemons = null;
var tabla = null;
var vista = "lista";
var filtro = { gen: "", tipo: "", pagina: 0 };
var calc = { a: "fuego", b: "" };
var formas = {};
var regiones = {};   // datos/regiones.json: Pokédex de cada región, en su orden
var CATEGORIAS = ["alola", "galar", "hisui", "paldea", "mega", "otra"];

function t(clave) {
    return textos[currentLang][clave] || clave;
}

function cambiarIdioma(idioma) {
    currentLang = idioma;
    guardarIdioma(idioma);
    dibujar();
    return false;
}

// La posición se guarda en la dirección para volver al mismo sitio
function guardarEstado() {
    if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + [vista, filtro.gen, filtro.tipo, filtro.pagina].join("/"));
    }
}

function leerEstado() {
    var partes = window.location.hash.replace("#", "").split("/");
    if (/^(lista|favoritos|equipo|calc|mapas)$/.test(partes[0])) vista = partes[0];
    var juego = miJuego();
    // Sin filtro en la dirección, la lista empieza en la región del juego elegido
    filtro.gen = partes.length > 1 ? partes[1] : (juego ? "r-" + juego[4] : "");
    if (juego && REGIONES.indexOf(juego[4]) >= 0) region = juego[4];
    filtro.tipo = partes[2] || "";
    filtro.pagina = parseInt(partes[3], 10) || 0;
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
    return t("region_de").replace("{0}", nombreRegion(clave));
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
           (filtro.pagina > 0 ? "" : " style='visibility:hidden'") + ">" + t("prev") + "</a> " +
           (filtro.pagina + 1) + " / " + paginas +
           " <a href='#' class='button-small azul' onclick='return pasarPagina(1);'" +
           (filtro.pagina < paginas - 1 ? "" : " style='visibility:hidden'") + ">" + t("next") + "</a></div>";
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
    var gens = opcion("", t("all_gens"), filtro.gen);
    for (var g = 1; g <= 9; g++) gens += opcion(g, "Gen " + g, filtro.gen);
    for (var clave in regiones) gens += opcion("r-" + clave, textoRegion(clave), filtro.gen);
    for (var c = 0; c < CATEGORIAS.length; c++) gens += opcion(CATEGORIAS[c], t(CATEGORIAS[c]), filtro.gen);
    document.getElementById("controles").innerHTML =
        "<select id='f-gen' onchange='cambiarFiltro();'>" + gens + "</select>" +
        "<select id='f-tipo' onchange='cambiarFiltro();'>" + opcionesTipos(filtro.tipo, t("all_types")) + "</select>";

    var lista = filtrados();
    if (!lista.length) return t("none");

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
    if (!lista.length) return "<p>" + t("no_favs") + "</p>";
    var html = "<div class='rejilla'>";
    for (var i = 0; i < lista.length; i++) html += tarjeta(lista[i]);
    return html + "</div>";
}

function quitarDelEquipo(id) {
    var ids = leerLista("pokeTeam");
    var posicion = ids.indexOf(id);
    if (posicion >= 0) ids.splice(posicion, 1);
    guardarLista("pokeTeam", ids);
    dibujar();
    return false;
}

function vistaEquipo() {
    var equipo = porIds(leerLista("pokeTeam"));
    if (!equipo.length) return "<p>" + t("no_team") + "</p>";

    var i, tipo;
    var html = "<div class='rejilla'>";
    for (i = 0; i < equipo.length; i++) {
        html += "<span style='display:inline-block;vertical-align:top'>" + tarjeta(equipo[i]) +
                "<br><a href='#' class='button-small gris' onclick='return quitarDelEquipo(" + (equipo[i].clave || equipo[i].id) + ");'>" +
                t("remove") + "</a></span> ";
    }
    html += "</div><div class='titulo-seccion'>" + t("analysis") + "</div>";

    html += "<table class='datos'><tr><th class='nombre'>" + t("type") + "</th><th>" + t("weak") +
            "</th><th>" + t("resist") + "</th></tr>";
    var defensas = [];
    var ataques = [];
    for (i = 0; i < equipo.length; i++) {
        defensas.push(multiplicadores(equipo[i].tipos, tabla));
        ataques = ataques.concat(fuerteContra(equipo[i].tipos, tabla));
    }
    for (tipo in tabla) {
        var debiles = 0, resisten = 0;
        for (i = 0; i < defensas.length; i++) {
            if (defensas[i][tipo] > 1) debiles++;
            if (defensas[i][tipo] < 1) resisten++;
        }
        var clase = debiles > resisten ? "mal" : (resisten > debiles ? "bien" : "");
        html += "<tr class='" + clase + "'><td class='nombre'>" + chipTipo(tipo) + "</td><td>" + debiles +
                "</td><td>" + resisten + "</td></tr>";
    }
    html += "</table>";

    var sinCubrir = "";
    for (tipo in tabla) {
        if (ataques.indexOf(tipo) === -1) sinCubrir += chipTipo(tipo);
    }
    return html + "<div class='titulo-seccion'>" + (sinCubrir ? t("uncovered") : t("covered")) + "</div>" + sinCubrir;
}

// ---------- Calculadora ----------

function cambiarCalc() {
    calc.a = document.getElementById("c-a").value;
    calc.b = document.getElementById("c-b").value;
    dibujar();
}

function vistaCalc() {
    document.getElementById("controles").innerHTML =
        "<select id='c-a' onchange='cambiarCalc();'>" + opcionesTipos(calc.a, t("type1")) + "</select>" +
        "<select id='c-b' onchange='cambiarCalc();'>" + opcionesTipos(calc.b, t("type2")) + "</select>";

    var tipos = [];
    if (calc.a) tipos.push(calc.a);
    if (calc.b && calc.b !== calc.a) tipos.push(calc.b);
    if (!tipos.length) return "";

    var defensa = multiplicadores(tipos, tabla);
    var html = "<div class='titulo-seccion'>" + t("takes") + "</div>";
    var niveles = [4, 2, 1, 0.5, 0.25, 0];
    var etiquetas = ["x4", "x2", "x1", "x1/2", "x1/4", "x0"];
    for (var n = 0; n < niveles.length; n++) {
        var chips = "";
        for (var tipo in defensa) {
            if (defensa[tipo] === niveles[n]) chips += chipTipo(tipo);
        }
        if (chips) html += "<p><b>" + etiquetas[n] + "</b> " + chips + "</p>";
    }

    var fuerte = fuerteContra(tipos, tabla);
    html += "<div class='titulo-seccion'>" + t("hits") + "</div>";
    for (var i = 0; i < fuerte.length; i++) html += chipTipo(fuerte[i]);
    return html;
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
    return mapaDeRegion(region) + "<p class='note'>" + t("credit") + "</p>";
}

// ---------- Pantalla de arriba ----------

var LOGO = "<img class='logo-dex' src='sprites/pokelogo.png' alt=''>";

function dibujarArriba() {
    var html = "";
    var i;
    document.getElementById("seccion").textContent = t(vista);
    if (vista === "lista") {
        var total = filtrados().length;
        var partes = [];
        if (filtro.gen) partes.push(regionFiltrada() ? textoRegion(regionFiltrada()) : (CATEGORIAS.indexOf(filtro.gen) >= 0 ? t(filtro.gen) : "Gen " + filtro.gen));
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
    } else if (vista === "calc") {
        html = LOGO + "<div class='dato-grande'>" + (calc.a ? chipTipo(calc.a) : "") +
               (calc.b && calc.b !== calc.a ? chipTipo(calc.b) : "") + "</div>";
    } else {
        html = "<img class='mapa-arriba' src='mapas/" + region + ".jpg?v=2' alt=''><div>" + nombreRegion(region) + "</div>";
    }
    document.getElementById("info-dex").innerHTML = html;
}

// ---------- Dibujo y carga ----------

function dibujar() {
    document.getElementById("back-btn").textContent = t("back");
    document.getElementById("search-link").textContent = t("search");
    document.getElementById("btn-lang").value = currentLang;
    var nombres = ["lista", "favoritos", "equipo", "calc", "mapas"];
    for (var i = 0; i < nombres.length; i++) {
        var boton = document.getElementById("tab-" + nombres[i]);
        boton.textContent = t(nombres[i]);
        boton.className = nombres[i] === vista ? "activo" : "";
    }
    if (!pokemons || !tabla) return;

    document.getElementById("controles").innerHTML = "";
    var vistas = { lista: vistaLista, favoritos: vistaFavoritos, equipo: vistaEquipo, calc: vistaCalc, mapas: vistaMapas };
    document.getElementById("vista").innerHTML = vistas[vista]();
    document.getElementById("vista").className = "vista-" + vista;
    dibujarArriba();
    guardarEstado();
}

function pedirJSON(url, alTerminar) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        try {
            if (xhr.status !== 200) throw new Error();
            alTerminar(JSON.parse(xhr.responseText));
        } catch (e) {
            document.getElementById("vista").innerHTML = t("error");
        }
    };
    xhr.send();
}

leerEstado();
dibujar();
pedirJSON("types.json?v=5", function(tipos) {
    tabla = tipos.gen6;
    pedirJSON("pokedata.json?v=5", function(datos) {
        pedirJSON("datos/formas.json?v=3", function(variantes) {
            pedirJSON("datos/regiones.json?v=1", function(listas) {
                regiones = listas || {};
                formas = variantes;
                pokemons = datos;
                dibujar();
            });
        });
    });
});
// Al volver con el botón atrás, refrescar favoritos y equipo
window.addEventListener("pageshow", function(evento) {
    if (evento.persisted) dibujar();
});
seguirPantalla("arriba-dex");
