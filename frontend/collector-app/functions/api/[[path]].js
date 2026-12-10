// Cloudflare Pages Function: forwards /api/* to the SWMS API worker.
// The browser only ever talks to this site, so there is no CORS to manage and
// the live-update (SSE) stream passes straight through.
export async function onRequest({ request, env }) {
  if (!env.API_ORIGIN) return new Response('API_ORIGIN is not configured', { status: 500 });
  const url = new URL(request.url);
  return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request));
}
