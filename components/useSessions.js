import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api';
import { NEW_TITLE, messageText } from '../utils/chat';

/** Conversations, the active one, and asking questions. State mirrors what the backend stores. */
export function useSessions({ onViewChange, onAnswer }) {
    const [sessions, setSessions] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [pendingId, setPendingId] = useState(null); // conversation waiting for an answer

    // Refs let async code read the latest values
    const sessionsRef = useRef([]);
    const activeRef = useRef(null);
    const pendingRef = useRef(null);
    const started = useRef(false);

    const commit = useCallback((next) => {
        sessionsRef.current = next;
        setSessions(next);
    }, []);
    const patch = useCallback((id, fn) => commit(sessionsRef.current.map((s) => (s.id === id ? { ...s, ...fn(s) } : s))), [commit]);

    const show = useCallback((id) => {
        activeRef.current = id;
        setActiveId(id);
        onViewChange();
    }, [onViewChange]);

    const select = useCallback(async (id) => {
        show(id);
        // The server saves a turn only once it is answered, so don't reload over a pending one
        if (pendingRef.current === id) return;
        try {
            const res = await apiFetch(`/api/sessions/${id}/messages`);
            if (res.ok) {
                const messages = await res.json();
                patch(id, () => ({ messages: messages || [] }));
            }
        } catch (e) {
            console.warn('Failed to load messages:', id, e);
        }
    }, [show, patch]);

    const create = useCallback(async () => {
        const id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        commit([{ id, title: NEW_TITLE, createdAt: new Date().toISOString(), messages: [] }, ...sessionsRef.current]);
        show(id);
        try {
            await apiFetch('/api/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, title: NEW_TITLE }),
            });
        } catch (e) {
            console.warn('Error creating session on server:', e);
        }
    }, [commit, show]);

    useEffect(() => {
        if (started.current) return; // React runs effects twice in development
        started.current = true;
        (async () => {
            let list = [];
            try {
                const res = await apiFetch('/api/sessions');
                if (res.ok) list = await res.json();
            } catch (e) {
                console.warn('Failed to load sessions from server:', e);
            }
            commit(list.map((s) => ({ ...s, messages: s.messages || [], createdAt: s.createdAt || s.created_at })));
            if (list.length > 0) await select(list[0].id);
            else await create();
        })();
    }, [commit, select, create]);

    const remove = useCallback(async (id) => {
        commit(sessionsRef.current.filter((s) => s.id !== id));
        try {
            await apiFetch(`/api/sessions/${id}`, { method: 'DELETE' });
        } catch (e) {
            console.warn('Error deleting session on server:', e);
        }
        if (activeRef.current !== id) return;
        if (sessionsRef.current.length > 0) await select(sessionsRef.current[0].id);
        else await create();
    }, [commit, select, create]);

    const clearCurrent = useCallback(async () => {
        const id = activeRef.current;
        if (!id) return;
        patch(id, () => ({ messages: [], message_count: 0, title: NEW_TITLE }));
        onViewChange();
        try {
            await apiFetch(`/api/sessions/${id}/messages`, { method: 'DELETE' });
        } catch (e) {
            console.warn('Error clearing session on server:', e);
        }
    }, [patch, onViewChange]);

    const clearAll = useCallback(async () => {
        if (!window.confirm('Are you sure you want to delete all saved conversations? This cannot be undone.')) return;
        try {
            await apiFetch('/api/sessions', { method: 'DELETE' });
        } catch (e) {
            console.warn('Error clearing all sessions on server:', e);
        }
        commit([]);
        await create();
    }, [commit, create]);

    /** Returns false if the question could not be sent. */
    const ask = useCallback((question, model) => {
        let id = activeRef.current;
        const session = sessionsRef.current.find((s) => s.id === id);
        if (!session || pendingRef.current) return false;

        // Earlier turns, for follow-up questions
        const history = session.messages.slice(-8).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: messageText(m) }));
        const append = (msg) => patch(id, (s) => ({ messages: [...s.messages, msg] }));

        if (session.messages.length === 0) {
            patch(id, () => ({ title: question.length > 40 ? `${question.slice(0, 40)}…` : question }));
        }
        append({ role: 'user', text: question, content: question, timestamp: new Date().toISOString() });
        pendingRef.current = id;
        setPendingId(id);

        (async () => {
            try {
                // No model_name is sent: the backend uses OLLAMA_MODEL from backend/.env.
                const res = await apiFetch('/api/ask', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ session_id: id, question, query: question, provider: model, model, history }),
                });
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.detail || `Server responded with status ${res.status}`);
                }
                const data = await res.json();
                if (data.session_id && data.session_id !== id) {
                    const oldId = id;
                    id = data.session_id;
                    patch(oldId, () => ({ id }));
                    if (activeRef.current === oldId) {
                        activeRef.current = id;
                        setActiveId(id);
                    }
                }
                const text = data.answer || data.text || 'No response generated.';
                const sources = data.sources || data.citations || data.chunks || [];
                append({ role: 'bot', text, content: text, sources, model, timestamp: new Date().toISOString() });
                const answered = sessionsRef.current.find((s) => s.id === id);
                if (answered && activeRef.current === id) onAnswer(`${id}:${answered.messages.length - 1}`, sources);
            } catch (error) {
                console.error('Query execution error:', error);
                append({
                    role: 'bot',
                    isError: true,
                    text: `**The question could not be answered.**\n\n${error.message}\n\nCheck that the server and Ollama are running, then try again. Naming the act and section (for example “Section 103 BNS”) gives the most precise results.`,
                    sources: [],
                    timestamp: new Date().toISOString(),
                });
            } finally {
                pendingRef.current = null;
                setPendingId(null);
            }
        })();
        return true;
    }, [patch, onAnswer]);

    return { sessions, activeId, pendingId, select, create, remove, clearCurrent, clearAll, ask };
}
