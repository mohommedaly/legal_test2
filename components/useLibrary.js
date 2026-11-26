import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api';

/** Library statistics, plus the attached files waiting to be added. */
export function useLibrary() {
    const [stats, setStats] = useState({ loaded: false, docs: 0, chunks: 0, documents: [] });
    const [files, setFiles] = useState([]);
    const [status, setStatus] = useState('');
    const [uploading, setUploading] = useState(false);
    const clearTimer = useRef(null);

    const refresh = useCallback(async () => {
        try {
            const res = await apiFetch('/api/documents/stats');
            if (!res.ok) return;
            const data = await res.json();
            setStats({
                loaded: true,
                chunks: data.total_chunks > 0 ? data.total_chunks : 0,
                docs: data.total_acts > 0 ? data.total_acts : data.total_documents > 0 ? data.total_documents : 0,
                documents: data.top_documents || data.documents || [],
            });
        } catch (e) {
            console.warn('Failed to fetch document stats:', e);
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    const attach = useCallback((list) => {
        clearTimeout(clearTimer.current);
        setFiles(list);
        setStatus('');
    }, []);

    const upload = useCallback(async () => {
        if (files.length === 0) return;
        const form = new FormData();
        files.forEach((f) => form.append('files', f, f.name));
        setUploading(true);
        setStatus(`Indexing ${files.length} file${files.length === 1 ? '' : 's'}…`);
        try {
            const res = await apiFetch('/api/documents/upload', { method: 'POST', body: form });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = typeof data.detail === 'string' ? data.detail
                    : Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join('; ') : '';
                throw new Error(detail || `the server responded with status ${res.status}`);
            }
            const results = data.results || [];
            const added = results.filter((r) => r.status === 'success');
            const skipped = results.filter((r) => r.status === 'skipped');
            const failed = results.filter((r) => r.status === 'error');
            const parts = [];
            if (added.length) parts.push(`Added ${added.length} file${added.length === 1 ? '' : 's'} (${data.chunks_added.toLocaleString()} passages).`);
            if (skipped.length) parts.push(`Skipped ${skipped.map((r) => r.filename).join(', ')}: already in the library.`);
            if (failed.length) parts.push(`Failed: ${failed.map((r) => `${r.filename} — ${r.detail}`).join('; ')}`);
            setStatus(parts.join(' ') || 'Done.');
            refresh();
            if (!failed.length) clearTimer.current = setTimeout(() => attach([]), 3500);
        } catch (error) {
            console.error('File upload error:', error);
            setStatus(`Could not add the files: ${error.message}`);
        } finally {
            setUploading(false);
        }
    }, [files, refresh, attach]);

    return { stats, refresh, files, status, uploading, attach, upload };
}
