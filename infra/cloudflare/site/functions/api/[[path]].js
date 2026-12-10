// Cloudflare Pages Function: forwards /api/* to the SWMS API worker.
// The browser only ever talks to this site, so there is no CORS to manage and
// the live-update (SSE) stream passes straight through.
export async function onRequest({ request, env }) {
  if (!env.API_ORIGIN || env.API_ORIGIN.startsWith('__')) {
    return Response.json({ error: 'The SWMS server is not online yet. Please try again later.' }, { status: 503 });
  }
  const url = new URL(request.url);
  return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGIN), request));
}
