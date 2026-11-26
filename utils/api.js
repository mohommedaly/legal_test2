// Every call to the backend lives here. Each function resolves to the fetch Response,
// so callers check res.ok and read the body themselves.

// Requests go to this app's own /api routes; app/api/[...path]/route.js forwards them to the backend.
const apiFetch = (path, options) => fetch(path, options);

function postJson(path, body) {
    return apiFetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
}

const sessionPath = (id) => `/api/sessions/${encodeURIComponent(id)}`;

// Conversations
export const getSessions = () => apiFetch('/api/sessions');
export const createSession = (id, title) => postJson('/api/sessions', { id, title });
export const deleteSession = (id) => apiFetch(sessionPath(id), { method: 'DELETE' });
export const deleteAllSessions = () => apiFetch('/api/sessions', { method: 'DELETE' });
export const getMessages = (id) => apiFetch(`${sessionPath(id)}/messages`);
export const clearMessages = (id) => apiFetch(`${sessionPath(id)}/messages`, { method: 'DELETE' });

// Questions. No model_name is sent: the backend uses OLLAMA_MODEL from backend/.env.
export const askQuestion = ({ sessionId, question, model, history }) =>
    postJson('/api/ask', { session_id: sessionId, question, query: question, provider: model, model, history });

// Library
export const getDocumentStats = () => apiFetch('/api/documents/stats');

export function uploadDocuments(files) {
    const form = new FormData();
    files.forEach((f) => form.append('files', f, f.name));
    // No Content-Type header: the browser sets it, including the multipart boundary.
    return apiFetch('/api/documents/upload', { method: 'POST', body: form });
}
