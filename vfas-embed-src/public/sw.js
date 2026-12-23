// Service Worker mínimo para habilitação PWA (Instalação na Área de Trabalho e Tela Inicial)
// Mantém estratégia network-only para que novas versões sejam sempre carregadas imediatamente.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Pass-through direto para a rede; garante dados e bundles sempre atualizados
});
