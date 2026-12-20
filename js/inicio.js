// Pantalla de inicio: juego elegido, Pokémon del día y textos

function dibujarJuegos() {
    var elegido = miJuego();
    var html = "<option value=''>" + getText(elegido ? "all_games" : "pick_game") + "</option>";
    for (var i = 0; i < JUEGOS.length; i++) {
        html += "<option value='" + JUEGOS[i][0] + "'" + (elegido === JUEGOS[i] ? " selected" : "") + ">" +
                nombreJuego(JUEGOS[i]) + "</option>";
    }
    document.getElementById("btn-juego").innerHTML = html;
    document.getElementById("juego-pregunta").innerHTML = getText(elegido ? "your_game" : "ask_game");
    document.getElementById("juego-caja").className = elegido ? "con-juego" : "";
    // La pantalla de arriba explica para qué sirve
    document.getElementById("mi-juego").innerHTML = elegido ?
        "<div class='guia1'>" + getText("playing") + ": <b>" + nombreJuego(elegido) + "</b></div>" +
        "<div class='guia2'>" + nombreRegion(elegido[4]) + " · Gen " + elegido[3] + " · " + getText("change_below") + "</div>" :
        "<div class='guia1'>" + getText("start1") + "</div><div class='guia2'>" + getText("start2") + "</div>";
    // Las tablas de tipos de su generación
    var gen = elegido ? elegido[3] : 9;
    document.getElementById("btn-tipos").href = gen === 1 ? "#gen1" : (gen < 6 ? "#gen2" : "#gen6");
}

// Pokémon del día: el mismo durante todo el día
var datosDia = null;
var idDia = 1;

function dibujarDia() {
    if (!datosDia) return;
    var p = datosDia[idDia - 1];
    var tipos = "";
    for (var i = 1; i < p.length; i++) tipos += chipTipo(p[i]);
    document.getElementById('dia').innerHTML =
        "<a href='busqueda.html#" + idDia + "'><table><tr><td><img src='" + rutaSprite(idDia) + "' alt=''></td>" +
        "<td><div class='dia-titulo'>" + getText('of_day') + "</div><b>" + idDia + ". " + p[0] + "</b><br>" + tipos + "</td></tr></table></a>";
}

function cargarDia() {
    var hoy = new Date();
    var dias = Math.floor((hoy.getTime() - hoy.getTimezoneOffset() * 60000) / 86400000);
    pedirJSON("datos/dia.json?v=1", function(datos) {
        if (!datos) return;
        datosDia = datos;
        idDia = (dias * 577) % datos.length + 1;
        dibujarDia();
    });
}

// Una tabla abierta reemplaza al menú: su encabezado queda arriba y los tipos abajo
function mostrarSeccion() {
    var abierta = /^#gen[126]$/.test(window.location.hash);
    document.getElementById('inicio').style.display = abierta ? 'none' : '';
    // Después de que el navegador salte al ancla
    setTimeout(irArriba, 50);
}
window.addEventListener('hashchange', mostrarSeccion, false);
window.addEventListener('load', function() {
    if (/^#gen[126]$/.test(window.location.hash)) mostrarSeccion();
}, false);

window.addEventListener('load', function() {
    updatePageTexts(); // Actualizar textos al cargar
    cargarDia();
});

// Función para actualizar los textos de la página según el idioma
function updatePageTexts() {
    // Actualizar título principal
    document.getElementById('mainTitle').textContent = getText('title');
    document.title = getText('title');
    
    // Actualizar botones de navegación
    document.getElementById('btn-search').textContent = getText('search');
    document.getElementById('btn-list').textContent = getText('list');
    document.getElementById('btn-favs').textContent = getText('favs');
    document.getElementById('btn-team').textContent = getText('team');
    document.getElementById('btn-tipos-txt').textContent = getText('types');
    document.getElementById('lbl-lang').textContent = getText('language');
    document.getElementById('btn-lang').value = currentLang;
    dibujarJuegos();
    document.getElementById('btn-maps').textContent = getText('maps');
    
    // Actualizar títulos de secciones
    document.getElementById('gen1-heading').textContent = getText('gen1_title');
    document.getElementById('gen2-heading').textContent = getText('gen2_title');
    document.getElementById('gen6-heading').textContent = getText('gen6_title');
    
    // Botones de cada tabla: Volver y cambio de generación
    var nombres = ['1', '2', '3'], gens = ['gen1', 'gen2', 'gen6'];
    for (var i = 0; i < 3; i++) {
        document.getElementById('back-btn' + nombres[i]).textContent = getText('back');
        for (var j = 0; j < 3; j++) {
            document.getElementById('sw-' + gens[i] + '-' + gens[j]).textContent = getText(gens[j]);
        }
    }

    // Actualizar cambios de gen6
    document.getElementById('gen2-changes').innerHTML = getText('changes2');
    document.getElementById('gen6-changes').innerHTML = getText('changes');
    
    // Volver a dibujar los tipos en el idioma actual
    renderizarTipos();
    dibujarDia();
}
