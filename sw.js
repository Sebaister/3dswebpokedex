// Copia local para usar la web sin conexión en teléfonos y computadoras (la 3DS no lo usa).
// - Páginas: primero la red, para ver siempre lo último; sin red, la copia.
// - Archivos con ?v=: no cambian, se sirven de la copia. Al cambiar el número se borra la anterior.
// - Imágenes sin ?v=: la copia al momento y se renueva por detrás.
var CACHE = "pokedex-1";

self.addEventListener("install", function() { self.skipWaiting(); });

self.addEventListener("activate", function(evento) {
    evento.waitUntil(caches.keys().then(function(nombres) {
        return Promise.all(nombres.filter(function(n) { return n !== CACHE; }).map(function(n) { return caches.delete(n); }));
    }).then(function() { return self.clients.claim(); }));
});

function guardar(cache, peticion, respuesta) {
    if (!respuesta || respuesta.status !== 200) return respuesta;
    var url = new URL(peticion.url);
    var copia = respuesta.clone();
    var limpiar = url.search ? cache.keys().then(function(claves) {
        return Promise.all(claves.filter(function(c) {
            var otra = new URL(c.url);
            return otra.pathname === url.pathname && otra.search !== url.search;
        }).map(function(c) { return cache.delete(c); }));
    }) : Promise.resolve();
    limpiar.then(function() { return cache.put(peticion, copia); }).catch(function() {});
    return respuesta;
}

self.addEventListener("fetch", function(evento) {
    var peticion = evento.request;
    if (peticion.method !== "GET" || new URL(peticion.url).origin !== self.location.origin) return;

    evento.respondWith(caches.open(CACHE).then(function(cache) {
        function deLaRed() {
            return fetch(peticion).then(function(r) { return guardar(cache, peticion, r); });
        }
        if (peticion.mode === "navigate") {
            return deLaRed().catch(function() {
                return cache.match(peticion, { ignoreSearch: true });
            });
        }
        return cache.match(peticion).then(function(copia) {
            if (copia && new URL(peticion.url).search) return copia;
            var red = deLaRed();
            if (!copia) return red;
            evento.waitUntil(red.catch(function() {}));
            return copia;
        });
    }));
});
