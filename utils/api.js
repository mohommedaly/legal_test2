// Backend address from .env (NEXT_PUBLIC_API_BASE_URL).
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

export function apiFetch(path, options = {}) {
    const headers = new Headers(options.headers || {});
    // Free ngrok tunnels answer browser requests with a warning page unless this is set.
    headers.set('ngrok-skip-browser-warning', 'true');
    return fetch(API_BASE_URL + path, { ...options, headers });
}
