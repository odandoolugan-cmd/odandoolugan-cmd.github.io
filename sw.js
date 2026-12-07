const CACHE_NAME = 'pro-scout-v1';
const ASSETS = [
    './',
    './index.html',
    './nucleo_global.js',
    './setun_core.js',
    './autoevolucion.js',
    './modo_ojeador.js',
    './ojeador_final.js',
    './consola_debug.js',
    './wasm_extra_pro.js',
    './setun_bitnet_pro.js',
    './wasm_ultra_pro.js',
    './extra_wasm.js',
    './jugadores_db.js',
    './pkg/academia_wasm.js',
    './pkg/academia_wasm_bg.wasm'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS);
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((response) => {
            return response || fetch(e.request);
        })
    );
});
