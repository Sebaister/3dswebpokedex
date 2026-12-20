// Tipo abierto en cada generación (para no cerrarlo al cambiar de idioma)
var tipoAbierto = {};

// Notas de types.json en inglés (las de español vienen en el archivo)
var notasEn = {
    "gen1-normal": "Normal moves do not affect Ghosts",
    "gen2-acero": "Steel was introduced in Gen 2 to balance the Dragon type",
    "gen2-siniestro": "Introduced in Gen 2 to balance the Psychic type",
    "gen6-hada": "Introduced in Gen 6 to balance Dragon and Dark",
    "gen6-acero": "In Gen 6, Steel no longer resists Dark and Ghost"
};

var secciones = [
    { campo: 'weak', texto: 'weak_against' },
    { campo: 'resist', texto: 'resistant_to' },
    { campo: 'strong', texto: 'strong_against' },
    { campo: 'immune', texto: 'immune_to' }
];

// Muestra el tipo seleccionado
function showType(genId, type) {
    var container = document.getElementById(genId + '-details');
    var details = container.getElementsByClassName('type-detail');
    for (var i = 0; i < details.length; i++) {
        details[i].style.display = 'none';
    }

    var element = document.getElementById(genId + '-' + type);
    if (element) {
        element.style.display = 'block';
        element.scrollIntoView();
        tipoAbierto[genId] = type;
    }
}

function createTypeButtons(genId, types) {
    var container = document.getElementById(genId + '-types');
    if (!container) return;

    container.innerHTML = '';

    for (var i = 0; i < types.length; i++) {
        var type = types[i];
        var button = document.createElement('button');
        button.className = 'type-btn ' + type;
        button.textContent = nombreTipo(type);
        button.onclick = function(t) {
            return function() {
                showType(genId, t);
            };
        }(type);
        container.appendChild(button);
        // El espacio permite saltar de línea entre botones
        container.appendChild(document.createTextNode(' '));
    }
}

function createTypeDetails(genId, typeData) {
    var container = document.getElementById(genId + '-details');
    if (!container) return;

    container.innerHTML = '';

    for (var type in typeData) {
        if (!typeData.hasOwnProperty(type)) continue;

        var data = typeData[type];
        var detailDiv = document.createElement('div');
        detailDiv.id = genId + '-' + type;
        detailDiv.className = 'type-detail';
        detailDiv.style.display = tipoAbierto[genId] === type ? 'block' : 'none';

        var html = '<div class="type-header ' + type + '">' + nombreTipo(type) + '</div>';

        for (var s = 0; s < secciones.length; s++) {
            var campo = secciones[s].campo;
            var lista = data[campo];
            if (!lista || !lista.length) continue;

            html += '<div class="type-section"><strong>' + getText(secciones[s].texto) + '</strong><div class="type-list">';
            for (var j = 0; j < lista.length; j++) {
                html += '<div class="type-tag ' + campo + ' ' + lista[j] + '">' + nombreTipo(lista[j]) + '</div> ';
            }
            html += '</div></div>';
        }

        if (data.note) {
            var nota = currentLang === 'en' ? notasEn[genId + '-' + type] || data.note : data.note;
            html += '<div class="note">' + nota + '</div>';
        }

        detailDiv.innerHTML = html;
        container.appendChild(detailDiv);
    }
}

// Dibuja las tres generaciones con el idioma actual
function renderizarTipos() {
    var data = window.typeData;
    if (!data) return;

    var gens = ['gen1', 'gen2', 'gen6'];
    for (var i = 0; i < gens.length; i++) {
        createTypeButtons(gens[i], Object.keys(data[gens[i]] || {}));
        createTypeDetails(gens[i], data[gens[i]]);
    }
}

function loadData() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'types.json?v=4', true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                try {
                    window.typeData = JSON.parse(xhr.responseText);
                    renderizarTipos();
                } catch (e) {
                    mostrarError(getText('error_load_data'));
                }
            } else {
                mostrarError(getText('error_load_data'));
            }
        }
    };
    xhr.onerror = function() {
        mostrarError(getText('error_connection'));
    };
    xhr.send();
}

// Función para mostrar errores de manera amigable
function mostrarError(mensaje) {
    var containers = ['gen1-types', 'gen2-types', 'gen6-types'];
    for (var i = 0; i < containers.length; i++) {
        var container = document.getElementById(containers[i]);
        if (container) {
            container.innerHTML = '<div class="error">' + mensaje + '</div>';
        }
    }
}

// Iniciar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadData);
} else {
    loadData();
}
