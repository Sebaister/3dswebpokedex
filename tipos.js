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
