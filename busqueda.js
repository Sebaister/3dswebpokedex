// Buscador de Pokémon (ES5, compatible con el navegador de la 3DS)
var pokeData = [];
var typesData = {};
var ultimoPokemon = null;

var pokemonPorNombre = {}; // nombre simplificado -> Pokémon
var preEvoluciones = {};   // id -> Pokémon del que evoluciona

var MAX_IMAGE_CACHE = 10; // Límite de imágenes en caché (memoria limitada en 3DS)

// ---------- Carga de datos ----------

function pedirJSON(url, alTerminar) {
    var xhr = new XMLHttpRequest();
    var avisado = false;
    function fallo(clave) {
        if (avisado) return;
        avisado = true;
        alert(getText(clave));
        alTerminar(null);
    }
    // Cache-busting para evitar respuestas obsoletas en la caché de la 3DS
    xhr.open("GET", url + "?ts=" + new Date().getTime(), true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        if (xhr.status !== 200) {
            fallo("error_load_data");
            return;
        }
        var datos;
        try {
            datos = JSON.parse(xhr.responseText);
        } catch (e) {
            fallo("error_load_data");
            return;
        }
        alTerminar(datos);
    };
    xhr.onerror = function() {
        fallo("error_connection");
    };
    xhr.send();
}

function cargarDatos() {
    pedirJSON("./pokedata.json", function(pokemons) {
        if (!pokemons) {
            quitarIndicador();
            return;
        }
        pokeData = pokemons;
        inicializarIndices();

        pedirJSON("./types.json", function(tipos) {
            typesData = tipos || {};
            quitarIndicador();
            var input = document.getElementById("pokeInput");
            if (input) input.disabled = false;
            abrirDesdeHash();
        });
    });
}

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

// ---------- Búsqueda ----------

function pokemonPorId(id) {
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

function buscarPorInicio(clave, maximo) {
    var lista = [];
    for (var i = 0; i < pokeData.length && lista.length < maximo; i++) {
        if (simplificar(pokeData[i].nombre).indexOf(clave) === 0) {
            lista.push(pokeData[i]);
        }
    }
    return lista;
}

function buscar() {
    if (!pokeData.length) {
        alert(getText("no_data"));
        return;
    }
    var input = document.getElementById("pokeInput");
    var texto = input.value.replace(/^\s+|\s+$/g, "").toLowerCase();
    if (!texto) {
        alert(getText("enter_name_number"));
        return;
    }
    var pokemon = buscarPokemon(texto);
    if (!pokemon) {
        alert(getText("pokemon_not_found"));
        return;
    }
    ocultarSugerencias();
    mostrarResultado(pokemon);
}

function verPokemon(id) {
    var pokemon = pokemonPorId(id);
    if (pokemon) {
        document.getElementById("pokeInput").value = id;
        mostrarResultado(pokemon);
        window.scrollTo(0, 0);
    }
    return false;
}

// Permite volver al mismo Pokémon después de mirar la tabla de tipos
function abrirDesdeHash() {
    var id = parseInt(window.location.hash.replace("#", ""), 10);
    if (id && pokemonPorId(id)) verPokemon(id);
}

function guardarEnHash(id) {
    if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + id);
    }
}

// ---------- Mostrar resultado ----------

function mostrarResultado(pokemon) {
    ultimoPokemon = pokemon;
    guardarEnHash(pokemon.id);
    ocultarSugerencias();

    var logo = document.getElementById("logoContainer");
    if (logo) logo.style.display = "none";

    document.getElementById("resultado").style.display = "block";
    document.getElementById("pokeName").innerHTML = pokemon.id + ". " + pokemon.nombre;
    actualizarInfoPokemon();

    // La imagen se carga aparte para no bloquear la interfaz
    var imagen = document.getElementById("pokeImg");
    imagen.src = "sprites/MissingNo.png";
    precargarImagen(rutaSprite(pokemon.id), function(img) {
        // Si mientras tanto se pidió otro Pokémon, no pisarlo
        if (img && ultimoPokemon === pokemon) imagen.src = img.src;
    });
}

function actualizarInfoPokemon() {
    if (!ultimoPokemon) return;
    document.getElementById("pokeInfo").innerHTML = construirInfoHTML(ultimoPokemon);
    mostrarDetallesTipos(ultimoPokemon.tipos);
}

// Se llama desde busqueda.html al cambiar el idioma
function onLanguageChange() {
    actualizarInfoPokemon();
}

var clavesStats = {
    "hp": "hp",
    "attack": "attack",
    "defense": "defense",
    "special-attack": "special_attack",
    "special-defense": "special_defense",
    "speed": "speed"
};

function colorBarra(valor) {
    if (valor < 60) return "#F44";
    if (valor < 90) return "#FC0";
    if (valor < 120) return "#4C4";
    return "#26F";
}

function construirInfoHTML(pokemon) {
    var i;
    var html = "<b>" + getText("types") + "</b> ";
    for (i = 0; i < pokemon.tipos.length; i++) {
        html += '<span class="type-btn ' + normalizarTipo(pokemon.tipos[i]) + '">' + nombreTipo(pokemon.tipos[i]) + '</span> ';
    }

    html += "<br><a href='index.html#gen6' class='table-button'>" + getText("check_type_chart") + "</a><br>";

    html += "<b>" + getText("stats") + "</b><table class='stats'>";
    var total = 0;
    for (var stat in pokemon.stats) {
        var valor = pokemon.stats[stat];
        total += valor;
        html += "<tr><td>" + getText(clavesStats[stat] || stat) + "</td><td class='valor'>" + valor +
                "</td><td class='celda-barra'><div class='barra' style='width:" + Math.round(valor * 100 / 255) +
                "%;background-color:" + colorBarra(valor) + "'></div></td></tr>";
    }
    html += "<tr><td><b>" + getText("total") + "</b></td><td class='valor'><b>" + total + "</b></td><td></td></tr></table>";

    var previo = preEvoluciones[pokemon.id];
    if (previo) {
        html += "<br><b>" + getText("evolves_from") + "</b> " + enlacePokemon(previo) + "<br>";
    }

    if (pokemon.evolucion.length > 0) {
        html += "<br><b>" + getText("evolves_to") + "</b>";
        for (i = 0; i < pokemon.evolucion.length; i++) {
            var evo = pokemon.evolucion[i];
            var destino = pokemonPorNombre[simplificar(evo.b)];
            html += "<div class='evo'>" + (destino ? enlacePokemon(destino) : evo.b) + "<br>";
            for (var c = 0; c < evo.condiciones.length; c++) {
                html += "- " + traducirCondicion(evo.condiciones[c]) + "<br>";
            }
            html += "</div>";
        }
    } else if (!previo) {
        html += "<br><b>" + getText("no_evolutions") + "</b>";
    }

    return html;
}

function enlacePokemon(pokemon) {
    return "<a href='#" + pokemon.id + "' class='evo-link' onclick='return verPokemon(" + pokemon.id + ");'>" +
           pokemon.nombre + "</a>";
}

// ---------- Condiciones de evolución ----------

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
    valor = valores.hasOwnProperty(valor) ? valores[valor] : arreglarSlug(valor);
    return etiqueta + ": " + valor;
}

// ---------- Interacciones de tipo ----------

// Calcula con la tabla Gen 6+ porque los tipos de pokedata.json son los actuales
function calcularInteracciones(tipos) {
    var tabla = typesData.gen6;
    if (!tabla || !tipos || !tipos.length) return null;

    var defensa = {}; // tipo atacante -> multiplicador de daño recibido
    var fuerte = [];
    var i, j, atacante, datos;

    for (atacante in tabla) {
        defensa[atacante] = 1;
    }

    for (i = 0; i < tipos.length; i++) {
        datos = tabla[normalizarTipo(tipos[i])];
        if (!datos) continue;
        for (j = 0; j < datos.weak.length; j++) defensa[datos.weak[j]] *= 2;
        for (j = 0; j < datos.resist.length; j++) defensa[datos.resist[j]] *= 0.5;
        for (j = 0; j < datos.immune.length; j++) defensa[datos.immune[j]] = 0;
        for (j = 0; j < datos.strong.length; j++) {
            if (fuerte.indexOf(datos.strong[j]) === -1) fuerte.push(datos.strong[j]);
        }
    }

    var resultado = { weak: [], resist: [], immune: [], strong: [] };
    for (atacante in defensa) {
        var m = defensa[atacante];
        if (m === 0) resultado.immune.push({ tipo: atacante, extra: "" });
        else if (m > 1) resultado.weak.push({ tipo: atacante, extra: " (x" + m + ")" });
        else if (m < 1) resultado.resist.push({ tipo: atacante, extra: m === 0.5 ? " (x1/2)" : " (x1/4)" });
    }
    for (i = 0; i < fuerte.length; i++) {
        resultado.strong.push({ tipo: fuerte[i], extra: "" });
    }
    // Primero las debilidades x4 y las resistencias x1/4
    resultado.weak.sort(function(a, b) { return defensa[b.tipo] - defensa[a.tipo]; });
    resultado.resist.sort(function(a, b) { return defensa[a.tipo] - defensa[b.tipo]; });
    return resultado;
}

function mostrarDetallesTipos(tipos) {
    var contenedor = document.getElementById("typeDetails");
    var datos = calcularInteracciones(tipos);
    if (!datos) {
        contenedor.style.display = "none";
        return;
    }

    var secciones = [
        { clase: "weak", texto: "weak_against", lista: datos.weak },
        { clase: "resist", texto: "resistant_to", lista: datos.resist },
        { clase: "immune", texto: "immune_to", lista: datos.immune },
        { clase: "strong", texto: "strong_against", lista: datos.strong }
    ];

    var html = ['<div class="type-header">' + getText("interactions") + '</div>'];
    for (var s = 0; s < secciones.length; s++) {
        var lista = secciones[s].lista;
        if (!lista.length) continue;
        html.push('<div class="type-section"><strong>' + getText(secciones[s].texto) + '</strong><div class="type-list">');
        for (var i = 0; i < lista.length; i++) {
            html.push('<div class="type-tag ' + secciones[s].clase + ' ' + lista[i].tipo + '">' +
                      nombreTipo(lista[i].tipo) + lista[i].extra + '</div> ');
        }
        html.push('</div></div>');
    }

    contenedor.innerHTML = html.join("");
    contenedor.style.display = "block";
}

// ---------- Sprites ----------

function determinarGeneracion(id) {
    id = parseInt(id, 10);
    var limites = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
    for (var i = 0; i < limites.length; i++) {
        if (id <= limites[i]) return (i + 1) + "gen";
    }
    return "unknown";
}

function rutaSprite(id) {
    return "sprites/" + determinarGeneracion(id) + "/" + id + ".png";
}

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
        if (items[i].classList.contains("selected")) seleccionado = i;
    }

    var navegables = [
        document.getElementById("back-btn"),
        document.getElementById("prevPokemon"),
        document.getElementById("pokeInput"),
        document.getElementById("search-btn"),
        document.getElementById("nextPokemon")
    ];
    var activo = document.activeElement;
    var indice = navegables.indexOf(activo);

    if (event.keyCode === 37 || event.keyCode === 39) {
        // Izquierda / derecha
        if (visibles && seleccionado >= 0) return;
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
            if (seleccionado >= 0) items[seleccionado].classList.remove("selected");
            items[nuevo].classList.add("selected");
        }
    } else if (event.keyCode === 13) {
        if (visibles && seleccionado >= 0) {
            elegirSugerencia(items[seleccionado].getAttribute("data-id"));
            event.preventDefault();
        } else if (activo === navegables[2]) {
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
    indicador.textContent = "...";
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

    // Precargar algunos Pokémon populares
    setTimeout(function() {
        var populares = [25, 6, 150, 1, 9];
        for (var i = 0; i < populares.length; i++) {
            precargarImagen(rutaSprite(populares[i]));
        }
    }, 2000);
};
