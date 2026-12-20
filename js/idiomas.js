// Todos los textos de la web. El latino parte del español de España y cambia lo que difiere.
var TIPOS_NOMBRE = {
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

var TEXTOS = {
inicio: {
    "es": {
        "title": "Pokédex 3DS",
        "gen1": "Gen 1",
        "gen2": "Gen 2-5",
        "gen6": "Gen 6+",
        "search": "Buscar Pokémon",
        "list": "Lista",
        "favs": "Favoritos",
        "team": "Mi equipo",
        "calc": "Calculadora",
        "maps": "Mapas",
        "charts": "Tipos:",
        "of_day": "Pokémon del día",
        "gen1_title": "Generación 1",
        "gen2_title": "Generaciones 2-5",
        "gen6_title": "Generación 6+",
        "back": "Volver",
        "changes": "<strong>Cambios:</strong><br>• Tipo Hada añadido<br>• Cambios en Acero<br>• Cambios en Planta<br>• Nuevas inmunidades",
        "changes2": "<strong>Cambios:</strong><br>• Se suman Acero y Siniestro<br>• Fantasma ahora afecta a Psíquico<br>• Fuego ahora resiste Hielo<br>• Cambios entre Bicho y Veneno",
        "weak_against": "Débil contra:",
        "resistant_to": "Resistente a:",
        "strong_against": "Fuerte contra:",
        "immune_to": "Inmune a:",
        "error_load_data": "Error al cargar los datos",
        "error_connection": "Error de conexión"
    },
    "en": {
        "title": "Pokédex 3DS",
        "gen1": "Gen 1",
        "gen2": "Gen 2-5",
        "gen6": "Gen 6+",
        "search": "Search Pokémon",
        "list": "List",
        "favs": "Favorites",
        "team": "My team",
        "calc": "Calculator",
        "maps": "Maps",
        "charts": "Types:",
        "of_day": "Pokémon of the day",
        "gen1_title": "Generation 1",
        "gen2_title": "Generations 2-5",
        "gen6_title": "Generation 6+",
        "back": "Back",
        "changes": "<strong>Changes:</strong><br>• Fairy type added<br>• Steel type changes<br>• Grass type changes<br>• New immunities",
        "changes2": "<strong>Changes:</strong><br>• Steel and Dark types added<br>• Ghost now affects Psychic<br>• Fire now resists Ice<br>• Bug and Poison changes",
        "weak_against": "Weak against:",
        "resistant_to": "Resistant to:",
        "strong_against": "Strong against:",
        "immune_to": "Immune to:",
        "error_load_data": "Error loading data",
        "error_connection": "Connection error"
    }
},
busqueda: {
    "es": {
        "title": "Buscar Pokémon", "recent": "Vistos hace poco", "no_game_data": "No hay datos de zonas para", "back": "Inicio", "search": "Buscar",
        "menu": "Lista", "team": "+Equipo", "in_team": "-Equipo",
        "team_full": "Lleno 6/6",
        "tab_info": "Info", "tab_stats": "Stats", "tab_types": "Tipos", "tab_evo": "Evo",
        "pokemon_not_found": "Pokémon no encontrado", "enter_name_number": "Por favor ingrese un nombre o número",
        "no_data": "No hay datos cargados", "error_load_data": "Error al cargar los datos",
        "error_connection": "Error de conexión", "loading": "Cargando...",
        "hp": "PS", "attack": "Ataque", "defense": "Defensa", "special_attack": "At. Especial",
        "special_defense": "Def. Especial", "speed": "Velocidad", "total": "Total",
        "weak": "Débil:", "immune": "Inmune:", "no_weak": "Sin debilidades",
        "check_type_chart": "Revisar tabla de tipos", "interactions": "Interacciones de Tipo",
        "weak_against": "Débil contra:", "resistant_to": "Resistente a:", "immune_to": "Inmune a:",
        "strong_against": "Fuerte contra:", "family": "Línea evolutiva:", "no_evolutions": "No evoluciona.",
        "category": "Categoría", "height": "Altura", "weight": "Peso", "abilities": "Habilidades",
        "hidden": "oculta", "catch_rate": "Ratio de captura", "gender": "Género", "genderless": "Sin género",
        "egg_groups": "Grupos huevo", "egg_cycles": "Eclosión", "cycles": "ciclos", "steps": "pasos",
        "happiness": "Amistad inicial", "growth": "Crecimiento", "base_exp": "Exp. base",
        "legendary": "Legendario", "mythical": "Singular", "evs": "EVs que da al vencerlo:",
        "range": "Rango posible", "level": "Nivel",
        "special": "Especial",
        "view_as": "Ver como en:",
        "current": "actual",
        "changes": "Cambios entre generaciones",
        "until": "Hasta Gen",
        
        "tap_place": "Toca un lugar ◉ para verlo en el mapa",
        "tab_zones": "Zonas",
        "tab_forms": "Formas",
        "no_forms": "No tiene otras formas.",
        "choose_form": "Toca una forma para ver su ficha:",
        "no_zones": "Sin datos de aparición salvaje. Puede obtenerse por evolución, crianza, intercambio o evento.",
        "see_previous": "Mira las zonas de:",
        "base_zones": "Zonas de la especie, no de esta forma en concreto.",
        "not_in_game": "Sin datos de aparición en",
        "game": "Juego:",
        "region": "Región",
        "other_region": "Otras",
        "lv": "Nv.",
        "hint": "Escribe un nombre o número abajo."
    },
    "en": {
        "title": "Search Pokémon", "recent": "Recently viewed", "no_game_data": "No location data for", "back": "Home", "search": "Search",
        "menu": "List", "team": "+Team", "in_team": "-Team",
        "team_full": "Full 6/6",
        "tab_info": "Info", "tab_stats": "Stats", "tab_types": "Types", "tab_evo": "Evo",
        "pokemon_not_found": "Pokémon not found", "enter_name_number": "Please enter a name or number",
        "no_data": "No data loaded", "error_load_data": "Error loading data",
        "error_connection": "Connection error", "loading": "Loading...",
        "hp": "HP", "attack": "Attack", "defense": "Defense", "special_attack": "Sp. Attack",
        "special_defense": "Sp. Defense", "speed": "Speed", "total": "Total",
        "weak": "Weak:", "immune": "Immune:", "no_weak": "No weaknesses",
        "check_type_chart": "Check type chart", "interactions": "Type Interactions",
        "weak_against": "Weak against:", "resistant_to": "Resistant to:", "immune_to": "Immune to:",
        "strong_against": "Strong against:", "family": "Evolution line:", "no_evolutions": "Does not evolve.",
        "category": "Category", "height": "Height", "weight": "Weight", "abilities": "Abilities",
        "hidden": "hidden", "catch_rate": "Catch rate", "gender": "Gender", "genderless": "Genderless",
        "egg_groups": "Egg groups", "egg_cycles": "Hatching", "cycles": "cycles", "steps": "steps",
        "happiness": "Base friendship", "growth": "Growth", "base_exp": "Base exp.",
        "legendary": "Legendary", "mythical": "Mythical", "evs": "EVs yielded:",
        "range": "Possible range", "level": "Level",
        "special": "Special",
        "view_as": "View as in:",
        "current": "current",
        "changes": "Changes across generations",
        "until": "Up to Gen",
        
        "tap_place": "Tap a ◉ place to see it on the map",
        "tab_zones": "Areas",
        "tab_forms": "Forms",
        "no_forms": "No other forms.",
        "choose_form": "Tap a form to see it:",
        "no_zones": "No wild encounter data. It may be obtained by evolution, breeding, trade or event.",
        "see_previous": "See the areas for:",
        "base_zones": "Areas of the species, not of this particular form.",
        "not_in_game": "No encounter data in",
        "game": "Game:",
        "region": "Region:",
        "other_region": "Other",
        "lv": "Lv.",
        "hint": "Type a name or number below."
    }
},
pokedex: {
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
        "error_load_data": "Error al cargar los datos", "error_connection": "Error de conexión"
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
        "error_load_data": "Error loading data", "error_connection": "Connection error"
    }
}
};

// Diferencias del español latino en cada página
var LATINO = {
    inicio: {
        "changes": TEXTOS.inicio.es.changes.replace("Tipo Hada añadido", "Se agregó el tipo Hada"),
        "changes2": TEXTOS.inicio.es.changes2.replace("Bicho y Veneno", "Insecto y Veneno")
    },
    busqueda: {
        "enter_name_number": "Ingresa un nombre o número",
        "check_type_chart": "Ver tabla de tipos",
        "egg_groups": "Grupos de huevo"
    },
    pokedex: {
        "no_favs": "Todavía no tienes favoritos. Marca ☆ en la ficha de un Pokémon.",
        "no_team": "Tu equipo está vacío. Presiona +Equipo en la ficha de un Pokémon."
    },
    tipos: { "lucha": "Pelea", "bicho": "Insecto" }
};
