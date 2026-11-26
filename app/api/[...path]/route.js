// Forwards every /api/* request to the backend. This runs on the Next.js server,
// so the browser never sees the backend address.

// NEXT_PUBLIC_API_BASE_URL is still read so that an older .env keeps working.
const API_BASE_URL = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

async function proxy(request) {
    const { pathname, search } = request.nextUrl;

    const headers = new Headers(request.headers);
    // These describe the browser's connection to Next.js, not ours to the backend.
    ['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'expect', 'origin'].forEach((h) => headers.delete(h));
    // Free ngrok tunnels can answer with a warning page unless this is set.
    headers.set('ngrok-skip-browser-warning', 'true');

    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    let res;
    try {
        res = await fetch(API_BASE_URL + pathname + search, {
            method: request.method,
            headers,
            // Streamed through, so uploads are not held in memory.
            body: hasBody ? request.body : undefined,
            duplex: hasBody ? 'half' : undefined,
            cache: 'no-store',
        });
    } catch (error) {
        console.error('Backend request failed:', request.method, pathname, error);
        return Response.json({ detail: 'Could not reach the backend server.' }, { status: 502 });
    }

    const responseHeaders = new Headers(res.headers);
    // fetch has already decompressed the body, so these no longer match it.
    ['content-encoding', 'content-length', 'transfer-encoding', 'connection'].forEach((h) => responseHeaders.delete(h));
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: responseHeaders });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
