// Pages answers a missing file with the home page (SPA mode). A browser holding an old copy of the site then gets HTML
// where it expects JavaScript or CSS and shows a blank page. Return a real 404 for missing files under /assets/ instead.
export async function onRequest({ request, env }) {
  const res = await env.ASSETS.fetch(request);
  if ((res.headers.get('content-type') || '').includes('text/html')) return new Response('Not found', { status: 404 });
  return res;
}
