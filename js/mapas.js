// Mapas por partes: cada región se puede ver entera o ampliada por isla/zona (ES5, compatible con 3DS)
// Requiere ataques.js (cargarDato) y comun.js

var URL_SECTORES = "datos/zonas/sectores.json?v=2";
var zonasMapa = null;   // zonas/mapa.json: lugar -> [x, y, ancho, alto] en milésimas del mapa
var estadoMapa = {};   // región -> { sector: número (0 = mapa entero), lugares: { id: true } }

// Cada sector: [nombre es, nombre en, x, y, ancho, alto] en milésimas del mapa entero.
// Si trae un 7.º dato (1) tiene su propia imagen (mapas/región-N.jpg) y sus marcas llevan el número del sector.
function sectoresDe(region) {
    var datos = cacheJSON[URL_SECTORES];
    return datos && datos[region] ? datos[region] : null;
}

function nombreSector(sector) {
    return sector[currentLang === "en" ? 1 : 0];
}

// Qué sector contiene el centro de una marca (0 si ninguno)
function sectorDeCaja(region, caja) {
    var lista = sectoresDe(region);
    if (!lista) return 0;
    if (caja[4]) return caja[4];   // marca de un sector con imagen propia
    var cx = caja[0] + caja[2] / 2, cy = caja[1] + caja[3] / 2;
    for (var i = 0; i < lista.length; i++) {
        var s = lista[i];
        if (s[6]) continue;
        if (cx >= s[2] && cx <= s[2] + s[4] && cy >= s[3] && cy <= s[3] + s[5]) return i + 1;
    }
    return 0;
}

// Sector inicial: el único que tiene marcas; si hay en varios, el mapa entero
function sectorInicial(region, lugares) {
    var elegido = -1;
    for (var id in lugares) {
        var caja = zonasMapa && zonasMapa[id];
        if (!caja) continue;
        var s = sectorDeCaja(region, caja);
        if (elegido === -1) elegido = s;
        else if (elegido !== s) return 0;
    }
    return elegido < 0 ? 0 : elegido;
}

function botonesSectores(region, actual) {
    var lista = sectoresDe(region);
    var html = "<a href='#' class='button-small " + (actual === 0 ? "activo" : "gris") + "' onclick='return elegirSector(\"" + region + "\", 0);'>" + getText("map_all") + "</a> ";
    for (var i = 0; i < lista.length; i++) {
        html += "<a href='#' class='button-small " + (actual === i + 1 ? "activo" : "gris") + "' onclick='return elegirSector(\"" + region + "\", " + (i + 1) + ");'>" +
                nombreSector(lista[i]) + "</a> ";
    }
    return html;
}

// Mapa (entero o ampliado) con las marcas que caen dentro
function htmlMapa(region) {
    var est = estadoMapa[region];
    var lista = sectoresDe(region);
    var sector = est.sector && lista ? lista[est.sector - 1] : [0, 0, 0, 0, 1000, 1000];
    var propio = est.sector && lista && sector[6];
    var archivo = est.sector && lista ? region + "-" + est.sector : region;
    var marcas = "";
    var tiene = false;
    for (var id in est.lugares) {
        var c = zonasMapa && zonasMapa[id];
        if (!c) continue;
        tiene = true;
        // Las marcas con sector propio solo se ven en su imagen; las demás, en el mapa entero y en los recortes
        if (c[4] ? c[4] !== est.sector : propio) continue;
        // Se recorta la marca al sector para que no se salga de la imagen
        var x0 = Math.max(c[0], sector[2]), y0 = Math.max(c[1], sector[3]);
        var x1 = Math.min(c[0] + c[2], sector[2] + sector[4]), y1 = Math.min(c[1] + c[3], sector[3] + sector[5]);
        if (x1 <= x0 || y1 <= y0) continue;
        marcas += "<span class='marca" + (est.sel === id ? " sel" : "") + "' id='marca-" + id + "' style='left:" + (x0 - sector[2]) * 100 / sector[4] +
                  "%;top:" + (y0 - sector[3]) * 100 / sector[5] + "%;width:" + (x1 - x0) * 100 / sector[4] +
                  "%;height:" + (y1 - y0) * 100 / sector[5] + "%'></span>";
    }
    var html = "<div class='sectores'>" + botonesSectores(region, est.sector) + "</div>" +
               "<div class='mapa-marcado' id='mapa-" + region + "'><img src='mapas/" + archivo + ".jpg?v=4' alt='" + region + "'>" + marcas + "</div>";
    if (tiene) html += "<div class='tenue'>" + getText("tap_place") + "</div>";
    return html;
}

function elegirSector(region, numero) {
    if (!estadoMapa[region]) return false;
    estadoMapa[region].sector = numero;
    var contenedor = document.getElementById("mw-" + region);
    if (contenedor) contenedor.innerHTML = htmlMapa(region);
    return false;
}

// Mapa de una región con sectores; devuelve "" si no hay (se usa el mapa simple)
function mapaPorPartes(region, lugares) {
    if (!sectoresDe(region)) return "";
    var anterior = estadoMapa[region];
    estadoMapa[region] = { sector: sectorInicial(region, lugares), lugares: lugares || {}, sel: 0 };
    // Al cambiar de juego se conserva el sector si todavía tiene marcas
    if (anterior && anterior.sector && lugares) {
        var sigue = false;
        for (var id in lugares) {
            if (zonasMapa && zonasMapa[id] && sectorDeCaja(region, zonasMapa[id]) === anterior.sector) sigue = true;
        }
        if (sigue) estadoMapa[region].sector = anterior.sector;
    }
    return "<div id='mw-" + region + "'>" + htmlMapa(region) + "</div>";
}
