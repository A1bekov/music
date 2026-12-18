/* A1bekovMusic — service worker: офлайн-оболочка. Данные, аудио и API Supabase всегда идут из сети. */
const V = 'a1m-shell-v2';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.hostname.endsWith('supabase.co')) return;                       // база, файлы и realtime — только сеть
  if (req.mode === 'navigate'){                                         // страница: сначала сеть, без сети — копия
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put('./', copy)); return r; })
      .catch(() => caches.match('./').then(r => r || Response.error())));
    return;
  }
  if (u.origin === location.origin || u.hostname === 'cdn.jsdelivr.net'){   // иконки, манифест, скрипт Supabase: из кэша и обновить
    e.respondWith(caches.open(V).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
