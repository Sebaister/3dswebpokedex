// Mi equipo: naturaleza, habilidad y ataques de cada miembro, y análisis para jugar en competitivo (ES5, compatible con 3DS)

var equipoSel = 0;   // clave del Pokémon que se está ajustando
var habilidadesEq = null;   // datos/habilidades.json

function urlFichas(p) {
    return "datos/fichas/p" + bloqueDe(p.id) + ".json?v=2";
}

// ---------- Lo que se guarda de cada miembro: [naturaleza, habilidad, ataque1..4] ----------

function leerBuilds() {
    var b = leerLista("pokeBuild");
    return b && b.length === undefined ? b : {};
}

function buildDe(clave) {
    var b = leerBuilds()[clave];
    return b ? b : [0, 0, 0, 0, 0, 0];
}

function cambiarBuild(campo, valor) {
    var todos = leerBuilds();
    var actual = buildDe(equipoSel).slice();
    actual[campo] = parseInt(valor, 10) || 0;
    todos[equipoSel] = actual;
    guardarLista("pokeBuild", todos);
    dibujar();
    return false;
}

function elegirMiembro(clave) {
    equipoSel = equipoSel === clave ? 0 : clave;
    dibujar();
    return false;
}

function quitarDelEquipo(id) {
    var ids = leerLista("pokeTeam");
    var posicion = ids.indexOf(id);
    if (posicion >= 0) ids.splice(posicion, 1);
    guardarLista("pokeTeam", ids);
    if (equipoSel === id) equipoSel = 0;
    dibujar();
    return false;
}

// Cambiar el juego desde Mi equipo es cambiar "mi juego" en toda la web
function elegirJuegoEquipo(clave) {
    elegirMiJuego(clave);
    guardarLista("pokeMovJuego", []);
    dibujar();
    return false;
}

function selectorJuegoEquipo() {
    var actual = miJuego();
    var html = getText("team_game") + " <select onchange='elegirJuegoEquipo(this.value);'><option value=''>" + getText("team_no_game") + "</option>";
    for (var i = 0; i < JUEGOS.length; i++) {
        html += "<option value='" + JUEGOS[i][0] + "'" + (JUEGOS[i] === actual ? " selected" : "") + ">" + nombreJuego(JUEGOS[i]) + "</option>";
    }
    html += "</select>";
    var gen = generacionJuego();
    if (gen < 3) html += "<div class='tenue'>" + getText("rules_old") + "</div>";
    else if (!actual) html += "<div class='tenue'>" + getText("rules_none") + "</div>";
    return html;
}

function repintarAtaques() {
    dibujar();
}

// ---------- Datos de cada miembro ----------

function statsBase(p) {
    if (p.clave) return formas[p.clave][4];
    var s = p.stats;
    return [s.hp, s.attack, s.defense, s["special-attack"], s["special-defense"], s.speed];
}

function habilidadesDe(p) {
    if (p.clave) return formas[p.clave][5];
    var bloque = cacheJSON[urlFichas(p)];
    var ficha = bloque && bloque[p.id];
    return ficha ? ficha.a : null;
}

// Ataques que puede aprender en el juego elegido, sin repetir
function ataquesPosibles(p) {
    var ficha = aprendizajeDe(p);
    if (!ficha) return [];
    var vistos = {};
    var ids = [];
    var metodos = ["n", "m", "e", "t"];
    for (var m = 0; m < metodos.length; m++) {
        var lista = ficha[metodos[m]] || [];
        for (var i = 0; i < lista.length; i++) {
            var id = metodos[m] === "n" ? lista[i] % 1000 : lista[i];
            if (!vistos[id] && movs[id]) {
                vistos[id] = true;
                ids.push(id);
            }
        }
    }
    ids.sort(function(a, b) {
        var x = nombreAtaque(a).toLowerCase(), y = nombreAtaque(b).toLowerCase();
        return x < y ? -1 : (x > y ? 1 : 0);
    });
    return ids;
}

function selector(campo, opciones, actual) {
    var html = "<select class='ancho' onchange='cambiarBuild(" + campo + ", this.value);'><option value='0'>" + getText("no_pick") + "</option>";
    for (var i = 0; i < opciones.length; i++) {
        html += "<option value='" + opciones[i][0] + "'" + (opciones[i][0] === actual ? " selected" : "") + ">" + opciones[i][1] + "</option>";
    }
    return html + "</select>";
}

// ---------- Ajustes del miembro elegido ----------

// Pide lo que falta; devuelve true cuando ya está todo
function prepararEditor(p) {
    var listo = true;
    if (!cargarNaturalezas(dibujar)) listo = false;
    if (!cargarMovimientos(dibujar)) listo = false;
    if (!cargarAprendizaje(p, dibujar)) listo = false;
    if (!p.clave) {
        if (!cargarDato(urlFichas(p), function() {}, dibujar)) listo = false;
    }
    if (!cargarDato("datos/habilidades.json?v=3", function(d) { habilidadesEq = d; }, dibujar)) listo = false;
    return listo;
}

function editorEquipo(p) {
    var clave = p.clave || p.id;
    var html = "<div class='editor'><div class='titulo-seccion'>" + getText("adjusting") + " " + p.nombre +
               " <a href='busqueda.html#" + clave + "' class='lugar'>(" + getText("see_card") + ")</a></div>";
    if (!prepararEditor(p)) return html + getText("loading") + "</div>";

    var b = buildDe(clave);
    var l = indiceIdioma();
    var i;

    html += "<table class='datos ajustes'>";
    if (generacionJuego() >= 3) {
        var nats = [];
        for (var id in naturalezas) nats.push([parseInt(id, 10), textoNaturaleza(id)]);
        html += "<tr><td><b>" + getText("nature") + "</b></td><td>" + selector(0, nats, b[0]) + "</td></tr>";

        var habs = [];
        var lista = habilidadesDe(p) || [];
        for (i = 0; i < lista.length; i++) {
            var h = habilidadesEq[lista[i][0]];
            if (h) habs.push([lista[i][0], h[[0, 1, 4][l]] + (lista[i][1] ? " (" + getText("hidden") + ")" : "")]);
        }
        html += "<tr><td><b>" + getText("ability") + "</b></td><td>" + selector(1, habs, b[1]) + "</td></tr>";
    }

    var posibles = ataquesPosibles(p);
    var juego = juegoPorClave(claveJuegoAtaques());
    if (!posibles.length) {
        return html + "</table><div class='note'>" + getText("no_moves_game") + " " + nombreJuego(juego) + ".</div></div>";
    }
    var opciones = [];
    for (i = 0; i < posibles.length; i++) {
        var m = movs[posibles[i]];
        opciones.push([posibles[i], nombreAtaque(posibles[i]) + " (" + nombreTipo(m[0]) + (m[2] ? " " + m[2] : "") + ")"]);
    }
    for (i = 0; i < 4; i++) {
        html += "<tr><td><b>" + getText("move") + " " + (i + 1) + "</b></td><td>" + selector(2 + i, opciones, b[2 + i]) + "</td></tr>";
    }
    return html + "</table><div class='tenue'>" + getText("moves_from") + " " + nombreJuego(juego) + "</div></div>";
}

// ---------- Vista de Mi equipo ----------

function tarjetaMiembro(p) {
    var clave = p.clave || p.id;
    var b = buildDe(clave);
    var listo = b[0] || b[2] || b[3] || b[4] || b[5];
    var fuera = generacionDe(p) > generacionJuego();
    return "<span class='miembro'><a href='#' class='tarjeta" + (clave === equipoSel ? " sel" : "") + (fuera ? " fuera" : "") + "' onclick='return elegirMiembro(" + clave +
           ");'><img src='" + rutaSprite(clave) + "' alt=''>" + (fuera ? "&#9888; " : (listo ? "&#10003; " : "")) + p.nombre + "</a><br>" +
           "<a href='#' class='button-small gris' onclick='return quitarDelEquipo(" + clave + ");'>" + getText("remove") + "</a></span> ";
}

// Velocidad real de cada uno, con su naturaleza y 252 EV
function tablaVelocidad(equipo) {
    var filas = [];
    for (var i = 0; i < equipo.length; i++) {
        var clave = equipo[i].clave || equipo[i].id;
        var base = statsBase(equipo[i])[5];
        var nat = buildDe(clave)[0];
        filas.push({ p: equipo[i], base: base, nat: nat, v50: statFinal(base, 5, 50, nat, 252, generacionJuego()), v100: statFinal(base, 5, 100, nat, 252, generacionJuego()) });
    }
    filas.sort(function(a, b) { return b.v50 - a.v50 || b.base - a.base; });
    var html = "<div class='titulo-seccion'>" + getText("speed_order") + "</div><table class='datos'><tr><th class='nombre'></th><th>" +
               getText("base") + "</th><th>" + getText("level") + " 50</th><th>" + getText("level") + " 100</th></tr>";
    for (var f = 0; f < filas.length; f++) {
        var n = naturalezas && naturalezas[filas[f].nat];
        var marca = n && n[0] !== n[1] ? (n[0] === 5 ? " &#9650;" : (n[1] === 5 ? " &#9660;" : "")) : "";
        html += "<tr><td class='nombre'>" + filas[f].p.nombre + marca + "</td><td>" + filas[f].base + "</td><td>" + filas[f].v50 +
                "</td><td>" + filas[f].v100 + "</td></tr>";
    }
    return html + "</table><div class='tenue'>" + getText(generacionJuego() < 3 ? "speed_note_old" : "speed_note") + "</div>";
}

function vistaEquipo() {
    var equipo = porIds(leerLista("pokeTeam"));
    if (!equipo.length) return "<p>" + getText("no_team") + "</p>";

    var i, j, tipo, p;
    var tabla = tablaDeJuego(tiposTodos);   // los tipos que existen en el juego elegido
    var builds = leerBuilds();
    // Los ataques elegidos cuentan en el análisis, así que hace falta su tabla
    var hayAtaques = false;
    for (var k in builds) {
        if (builds[k][2] || builds[k][3] || builds[k][4] || builds[k][5]) hayAtaques = true;
    }
    if (generacionJuego() >= 3) cargarNaturalezas(dibujar);
    if (hayAtaques) cargarMovimientos(dibujar);

    var html = "<div class='juego-equipo'>" + selectorJuegoEquipo() + "</div><div class='rejilla'>";
    var fuera = [];
    var seleccionado = null;
    for (i = 0; i < equipo.length; i++) {
        html += tarjetaMiembro(equipo[i]);
        if ((equipo[i].clave || equipo[i].id) === equipoSel) seleccionado = equipo[i];
        if (generacionDe(equipo[i]) > generacionJuego()) fuera.push(equipo[i].nombre);
    }
    html += "</div>";
    if (fuera.length) html += "<div class='aviso-equipo'>&#9888; " + getText("not_in_game") + " " + fuera.join(", ") + "</div>";
    if (seleccionado) html += editorEquipo(seleccionado);
    else html += "<div class='tenue pista-equipo'>" + getText("tap_member") + "</div>";

    // ---- Defensa
    html += "<div class='titulo-seccion'>" + getText("analysis") + "</div>";
    html += "<table class='datos'><tr><th class='nombre'>" + getText("type") + "</th><th>" + getText("weak") +
            "</th><th>" + getText("resist") + "</th></tr>";
    var defensas = [];
    for (i = 0; i < equipo.length; i++) defensas.push(multiplicadores(equipo[i].tipos, tabla));
    var peligro = "";
    for (tipo in tabla) {
        var debiles = 0, resisten = 0;
        for (i = 0; i < defensas.length; i++) {
            if (defensas[i][tipo] > 1) debiles++;
            if (defensas[i][tipo] < 1) resisten++;
        }
        var clase = debiles > resisten ? "mal" : (resisten > debiles ? "bien" : "");
        if (debiles >= 2 && !resisten) peligro += chipTipo(tipo);
        html += "<tr class='" + clase + "'><td class='nombre'>" + chipTipo(tipo) + "</td><td>" + debiles +
                "</td><td>" + resisten + "</td></tr>";
    }
    html += "</table>";
    if (peligro) html += "<div class='aviso-equipo'><b>" + getText("danger") + "</b> " + peligro + "</div>";

    // ---- Ataque: con los ataques elegidos; si no hay, con los tipos del Pokémon
    var tiposAtaque = [];
    var clases = [0, 0, 0, 0];
    for (i = 0; i < equipo.length; i++) {
        var b = buildDe(equipo[i].clave || equipo[i].id);
        var propios = [];
        for (j = 2; j < 6; j++) {
            var m = b[j] && movs ? movs[b[j]] : null;
            if (!m) continue;
            clases[m[1]]++;
            if (m[1] !== 1) propios.push(m[0]);
        }
        tiposAtaque = tiposAtaque.concat(propios.length ? propios : equipo[i].tipos);
    }
    var cubiertos = fuerteContra(tiposAtaque, tabla);
    var sinCubrir = "";
    for (tipo in tabla) {
        if (cubiertos.indexOf(tipo) === -1) sinCubrir += chipTipo(tipo);
    }
    html += "<div class='titulo-seccion'>" + (sinCubrir ? getText("uncovered") : getText("covered")) + "</div>" + sinCubrir +
            "<div class='tenue'>" + getText("cover_note") + "</div>";
    if (clases[1] + clases[2] + clases[3]) {
        html += "<div class='tenue'>" + getText("chosen_moves") + " " + clases[2] + " " + getText("phys") + " · " + clases[3] + " " +
                getText("spec") + " · " + clases[1] + " " + getText("stat") + "</div>";
    }

    // ---- Velocidad
    html += (naturalezas || generacionJuego() < 3) ? tablaVelocidad(equipo) : "";
    return html;
}
