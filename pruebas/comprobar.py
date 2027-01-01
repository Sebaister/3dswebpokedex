# -*- coding: utf-8 -*-
"""Comprueba la web antes de publicarla:  py pruebas/comprobar.py

Solo usa la biblioteca estándar. Sale con código 1 si algo está mal.
"""
import io
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TIPOS = ("normal fuego agua planta electrico hielo lucha veneno tierra volador "
         "psiquico bicho roca fantasma dragon siniestro acero hada").split()
PAGINAS = ["index.html", "busqueda.html", "pokedex.html"]
TOTAL = 1025

errores = []


def error(texto):
    errores.append(texto)


def ruta(*partes):
    return os.path.join(RAIZ, *partes)


def leer(relativa):
    with io.open(ruta(relativa), encoding="utf-8", newline="") as archivo:
        return archivo.read()


def existe(relativa):
    return os.path.isfile(ruta(relativa))


def clave_tipo(tipo):
    return (tipo.lower().replace(u"á", "a").replace(u"é", "e").replace(u"í", "i")
            .replace(u"ó", "o").replace(u"ú", "u"))


def bloque(numero):
    return (numero - 1) // 100


def textos_del_proyecto():
    for carpeta, subcarpetas, archivos in os.walk(RAIZ):
        subcarpetas[:] = [c for c in subcarpetas if c != ".git"]
        for nombre in archivos:
            if nombre.endswith((".js", ".css", ".html", ".json", ".md", ".py", ".yml", ".webmanifest")):
                yield os.path.relpath(os.path.join(carpeta, nombre), RAIZ).replace("\\", "/")


# ---------- Archivos ----------

def comprobar_codificacion():
    for relativa in textos_del_proyecto():
        with open(ruta(relativa), "rb") as archivo:
            crudo = archivo.read()
        if crudo.startswith(b"\xef\xbb\xbf"):
            error(relativa + ": tiene BOM")
        try:
            crudo.decode("utf-8")
        except UnicodeDecodeError:
            error(relativa + ": no es UTF-8")
        if relativa.endswith(".json"):
            try:
                json.loads(crudo.decode("utf-8"))
            except ValueError as fallo:
                error("%s: JSON no válido (%s)" % (relativa, fallo))


# El navegador de la 3DS solo entiende ES5
PROHIBIDO = [
    (r"(?m)^\s*(let|const)\s", "let/const"),
    (r"=>", "función flecha"),
    (r"`", "plantilla de texto"),
    (r"\.(includes|startsWith|endsWith|padStart|padEnd|find|findIndex|repeat|closest|remove)\(", "método posterior a ES5"),
    (r"\.classList\b", "classList"),
    (r"(?<![\w.])fetch\(", "fetch"),
    (r"\bnew (Promise|Map|Set)\b", "Promise/Map/Set"),
    (r"\bObject\.(assign|entries|values)\b", "Object.assign/entries/values"),
    (r"\bArray\.from\b", "Array.from"),
    (r"\bfor\s*\(\s*var\s+\w+\s+of\s", "for...of"),
]


def sin_cadenas_ni_comentarios(codigo):
    patron = r"""//[^\n]*|/\*.*?\*/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/[gimy]*"""
    return re.sub(patron, '""', codigo, flags=re.S)


def comprobar_es5():
    for nombre in sorted(os.listdir(ruta("js"))):
        if not nombre.endswith(".js"):
            continue
        codigo = sin_cadenas_ni_comentarios(leer("js/" + nombre))
        for patron, descripcion in PROHIBIDO:
            for hallazgo in re.finditer(patron, codigo):
                linea = codigo.count("\n", 0, hallazgo.start()) + 1
                error("js/%s: %s (línea aproximada %d)" % (nombre, descripcion, linea))


def comprobar_paginas():
    versiones = set()
    for pagina in PAGINAS:
        html = leer(pagina)
        versiones.update(re.findall(r'(?:js|css)/[\w-]+\.(?:js|css)\?v=(\d+)', html))
        for destino in re.findall(r'(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"', html):
            if destino and not destino.startswith(("http:", "https:")) and not existe(destino):
                error("%s: enlaza a %s, que no existe" % (pagina, destino))
        identificadores = re.findall(r'\sid="([^"]+)"', html)
        for repetido in sorted(set(i for i in identificadores if identificadores.count(i) > 1)):
            error("%s: id repetido '%s'" % (pagina, repetido))
    if len(versiones) != 1:
        error("Las páginas no usan el mismo ?v=: %s" % ", ".join(sorted(versiones)))

    # Todos los archivos que pide el código existen
    for nombre in os.listdir(ruta("js")):
        codigo = leer("js/" + nombre)
        for destino in re.findall(r'["\']((?:datos|sprites|iconos|mapas)/[\w/.-]+\.(?:json|png|jpg))', codigo):
            if not existe(destino):
                error("js/%s: pide %s, que no existe" % (nombre, destino))
    for destino in re.findall(r'url\(\.\./([^)]+)\)', leer("css/estilos.css")):
        if not existe(destino):
            error("css/estilos.css: pide %s, que no existe" % destino)


# Cada página tiene los mismos textos en todos los idiomas, y no falta ninguno de los que se usan
def comprobar_idiomas():
    codigo = leer("js/idiomas.js")
    inicio = codigo.index("var TEXTOS = {")
    fin = codigo.index("// Diferencias del español latino")
    parte = codigo[inicio:fin]
    paginas = {}
    trozos = re.split(r"(?m)^(inicio|busqueda|pokedex): \{", parte)
    for i in range(1, len(trozos), 2):
        pagina, cuerpo = trozos[i], trozos[i + 1]
        es, en = re.split(r'(?m)^    "en": \{', cuerpo)
        claves = {}
        for idioma, texto in (("es", es), ("en", en)):
            limpio = re.sub(r':\s*"(?:\\.|[^"\\])*"', ":0", texto)
            lista = re.findall(r'"(\w+)":0', limpio)
            for repetida in sorted(set(c for c in lista if lista.count(c) > 1)):
                error("idiomas.js: '%s' repetida en %s/%s" % (repetida, pagina, idioma))
            claves[idioma] = set(lista)
        for clave in sorted(claves["es"] ^ claves["en"]):
            error("idiomas.js: '%s' solo está en un idioma (%s)" % (clave, pagina))
        paginas[pagina] = claves["es"]

    usan = {
        "inicio": ["inicio.js", "tablas.js"],
        "busqueda": ["busqueda.js", "mapas.js", "ataques.js"],
        "pokedex": ["pokedex.js", "equipo.js", "mapas.js", "ataques.js"],
    }
    for pagina, archivos in usan.items():
        for nombre in archivos:
            for clave in re.findall(r"getText\(['\"](\w+)['\"]\)", leer("js/" + nombre)):
                if clave not in paginas.get(pagina, set()) and not clave.endswith("_"):
                    error("js/%s: falta el texto '%s' en la página %s" % (nombre, clave, pagina))


# ---------- Datos ----------

def cargar(relativa):
    return json.loads(leer(relativa))


def simplificar(nombre):
    return re.sub(u"[\\s.\\-':%’]", "", nombre.lower()).replace(u"é", "e")


def comprobar_datos():
    pokedata = cargar("datos/pokedata.json")
    formas = cargar("datos/formas.json")
    habilidades = cargar("datos/habilidades.json")

    if [p["id"] for p in pokedata] != list(range(1, TOTAL + 1)):
        error("pokedata.json: los números no van seguidos del 1 al %d" % TOTAL)
    nombres = [simplificar(p["nombre"]) for p in pokedata]
    for repetido in sorted(set(n for n in nombres if nombres.count(n) > 1)):
        error("pokedata.json: dos Pokémon se buscan igual: " + repetido)
    conocidos = set(nombres)

    claves = [p["id"] for p in pokedata] + [int(c) for c in formas]
    for clave in claves:
        carpeta = "formas" if clave > 10000 else str(1 + [i for i, t in enumerate(
            [151, 251, 386, 493, 649, 721, 809, 905, 1025]) if clave <= t][0]) + "gen"
        for sprite in ("sprites/%s/%d.png" % (carpeta, clave), "sprites/shiny/%d.png" % clave):
            if not existe(sprite):
                error("Falta " + sprite)

    for p in pokedata:
        for tipo in p["tipos"]:
            if clave_tipo(tipo) not in TIPOS:
                error("%s: tipo desconocido %s" % (p["nombre"], tipo))
        for paso in p["evolucion"]:
            if simplificar(paso["b"]) not in conocidos:
                error("%s: evoluciona a '%s', que no existe" % (p["nombre"], paso["b"]))

    for clave, forma in formas.items():
        if not 1 <= forma[0] <= TOTAL:
            error("formas.json %s: especie %s" % (clave, forma[0]))
        for ranura in forma[5]:
            if str(ranura[0]) not in habilidades:
                error("formas.json %s: habilidad %s desconocida" % (clave, ranura[0]))

    fichas = {}
    for n in range(11):
        fichas.update(cargar("datos/fichas/p%d.json" % n))
    for p in pokedata:
        ficha = fichas.get(str(p["id"]))
        if not ficha:
            error("Sin ficha: %d %s" % (p["id"], p["nombre"]))
            continue
        for campo in ("ge", "d"):
            if len(ficha[campo]) != 3 or not all(ficha[campo]):
                error("%s: '%s' no está en los tres idiomas" % (p["nombre"], campo))
        for ranura in ficha["a"]:
            if str(ranura[0]) not in habilidades:
                error("%s: habilidad %s desconocida" % (p["nombre"], ranura[0]))
    for clave, datos in habilidades.items():
        if len(datos) < 6 or not all(datos[:6]):
            error("habilidades.json %s: falta algún idioma" % clave)

    tablas = cargar("datos/types.json")
    for gen, cuantos in (("gen1", 15), ("gen2", 17), ("gen6", 18)):
        tabla = tablas[gen]
        if len(tabla) != cuantos:
            error("types.json %s: %d tipos en vez de %d" % (gen, len(tabla), cuantos))
        # 'fuerte contra' de un tipo y 'débil contra' del otro dicen lo mismo
        for atacante, datos in tabla.items():
            for defensor in datos["strong"]:
                if atacante not in tabla.get(defensor, {}).get("weak", []):
                    error("types.json %s: %s es fuerte contra %s pero no al revés" % (gen, atacante, defensor))
            for otro in datos["weak"]:
                if atacante not in tabla.get(otro, {}).get("strong", []):
                    error("types.json %s: %s es débil contra %s pero no al revés" % (gen, atacante, otro))

    regiones = cargar("datos/regiones.json")
    for region, lista in regiones.items():
        for numero in lista:
            if not 1 <= numero <= TOTAL:
                error("regiones.json %s: número %s" % (region, numero))

    comprobar_zonas()
    comprobar_ataques(formas)


def comprobar_zonas():
    comun = cargar("datos/zonas/comun.json")
    mapa = cargar("datos/zonas/mapa.json")
    sectores = cargar("datos/zonas/sectores.json")
    for n in range(11):
        datos = cargar("datos/zonas/p%d.json" % n)
        for identificador, lugar in datos["l"].items():
            if len(lugar) < 4 or not all([lugar[0], lugar[1], lugar[3]]):
                error("zonas/p%d.json: lugar %s sin nombre en algún idioma" % (n, identificador))
        for pokemon, grupos in datos["p"].items():
            if bloque(int(pokemon)) != n:
                error("zonas/p%d.json: el Pokémon %s no va en este bloque" % (n, pokemon))
            for juegos, lugares in grupos:
                for juego in juegos:
                    if str(juego) not in comun["v"]:
                        error("zonas/p%d.json: juego %s desconocido" % (n, juego))
                for lugar in lugares:
                    if str(lugar[0]) not in datos["l"]:
                        error("zonas/p%d.json: lugar %s desconocido" % (n, lugar[0]))
                    if str(lugar[1]) not in comun["m"]:
                        error("zonas/p%d.json: método %s desconocido" % (n, lugar[1]))
    for identificador, caja in mapa.items():
        x, y, ancho, alto = caja[:4]
        if ancho <= 0 or alto <= 0 or x < 0 or y < 0 or x + ancho > 1000 or y + alto > 1000:
            error("zonas/mapa.json: lugar %s se sale del mapa %s" % (identificador, caja))
    for region, lista in sectores.items():
        if not existe("mapas/%s.jpg" % region):
            error("Falta mapas/%s.jpg" % region)
        for numero, sector in enumerate(lista, 1):
            if not existe("mapas/%s-%d.jpg" % (region, numero)):
                error("Falta mapas/%s-%d.jpg" % (region, numero))


def comprobar_ataques(formas):
    movimientos = cargar("datos/ataques/movimientos.json")
    for nombre in os.listdir(ruta("datos", "ataques")):
        if nombre == "movimientos.json":
            continue
        for pokemon, ficha in cargar("datos/ataques/" + nombre).items():
            for metodo, lista in ficha.items():
                for valor in lista:
                    ataque = valor % 1000 if metodo == "n" else valor
                    if str(ataque) not in movimientos:
                        error("ataques/%s: ataque %d desconocido" % (nombre, ataque))
    for identificador, ataque in movimientos.items():
        if ataque[0] not in TIPOS or ataque[1] not in (1, 2, 3) or not all(ataque[5:8]):
            error("movimientos.json %s: datos incompletos %s" % (identificador, ataque))


def main():
    for comprobacion in (comprobar_codificacion, comprobar_es5, comprobar_paginas,
                         comprobar_idiomas, comprobar_datos):
        try:
            comprobacion()
        except Exception as fallo:  # un formato inesperado también es un error
            error("%s: %r" % (comprobacion.__name__, fallo))
    if errores:
        print("%d problema(s):" % len(errores))
        for texto in errores[:80]:
            print(" - " + texto)
        return 1
    print("Todo correcto.")
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
