// Worker hinter hoernlashexa.m-vetter.workers.dev: liefert site/ aus.
// Die gemeinsame Bestenliste liegt beim Pages-Projekt (D1), deshalb gehen
// Anfragen an /api/ dorthin weiter. So gibt es nur eine Bestenliste.
const PAGES = 'https://hoernlas-hexa.pages.dev';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return fetch(new Request(PAGES + url.pathname + url.search, request));
    }
    return env.ASSETS.fetch(request);
  },
};
