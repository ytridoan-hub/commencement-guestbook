// The database keys exist only where Lovable hosts the app. A copy built elsewhere (Vercel)
// serves the pages itself and hands every server-function call to the Lovable-hosted app.
export const HOSTED_BACKEND_URL = "https://commencement-guestbook.lovable.app";

type Env = Record<string, string | undefined>;

/** Where server-function calls should be sent, or undefined when this server can answer them. */
export function hostedBackendFor(env: Env): string | undefined {
  const override = env["HOSTED_BACKEND_URL"]?.trim().replace(/\/+$/, "");
  if (override) return override;
  // Vercel sets VERCEL itself; a database key typed into its settings is never the real one.
  if (env["VERCEL"]) return HOSTED_BACKEND_URL;
  return env["SUPABASE_SERVICE_ROLE_KEY"] ? undefined : HOSTED_BACKEND_URL;
}

// Browser-origin headers describe the visitor's site, not this server-to-server call.
const DROPPED_REQUEST_HEADERS =
  /^(host|connection|content-length|origin|referer|cookie|accept-encoding|sec-fetch-.*|x-forwarded-.*|x-vercel-.*|forwarded)$/i;
const DROPPED_RESPONSE_HEADERS = /^(content-encoding|content-length|transfer-encoding|set-cookie|connection)$/i;

export async function forwardToHostedBackend(request: Request, base: string): Promise<Response> {
  const url = new URL(request.url);
  const headers = new Headers();
  request.headers.forEach((value, name) => {
    if (!DROPPED_REQUEST_HEADERS.test(name)) headers.set(name, value);
  });
  // This server already ran its own cross-site check before forwarding; the hosted app's check
  // rejects calls that carry no browser origin signal at all.
  headers.set("sec-fetch-site", "same-origin");
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(`${base}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    ...(hasBody ? { body: await request.arrayBuffer() } : {}),
    redirect: "manual",
  });
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, name) => {
    if (!DROPPED_RESPONSE_HEADERS.test(name)) responseHeaders.set(name, value);
  });
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
