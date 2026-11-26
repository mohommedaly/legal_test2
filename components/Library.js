import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus } from './icons';

export default function Library({ open, stats, onClose }) {
    const [filter, setFilter] = useState('');
    const searchRef = useRef(null);

    useEffect(() => {
        if (open) searchRef.current?.focus();
    }, [open]);

    const docs = stats.documents;
    const query = filter.toLowerCase().trim();
    const rows = docs.filter((d) =>
        (d.title || d.name || d.document_name || '').toLowerCase().includes(query) || (d.category || '').toLowerCase().includes(query));

    return (
        <section className={`library-view${open ? '' : ' hidden'}`} aria-label="Document library">
            <div className="library-inner">
                <div className="library-head">
                    <div>
                        <p className="eyebrow">Library</p>
                        <h2 className="library-title">Indexed documents</h2>
                        <p className="library-sub">Statutes and articles available to answer questions.</p>
                    </div>
                    <button className="btn btn-ghost" type="button" title="Back to conversation (Esc)" onClick={onClose}>
                        <ArrowLeft /><span>Back to conversation</span>
                    </button>
                </div>

                <div className="stat-grid">
                    <div className="stat"><span className="stat-label">Documents</span><span className="stat-value">{stats.docs.toLocaleString()}</span></div>
                    <div className="stat"><span className="stat-label">Indexed passages</span><span className="stat-value">{stats.chunks.toLocaleString()}</span></div>
                    <div className="stat"><span className="stat-label">Embedding model</span><span className="stat-value stat-small">Multilingual MPNet · 768d</span></div>
                    <div className="stat"><span className="stat-label">Retrieval</span><span className="stat-value stat-small">Keyword + vector, reranked</span></div>
                </div>

                <div className="library-tools">
                    <input ref={searchRef} className="input" type="search" value={filter} onChange={(e) => setFilter(e.target.value)}
                        placeholder="Filter documents, e.g. BNS, Constitution, Contract" />
                    <label htmlFor="pdf-input" className="btn btn-primary"><Plus /><span>Add document</span></label>
                </div>

                <div className="table-wrap">
                    <table className="doc-table">
                        <thead><tr><th>Document</th><th>Category</th><th>Pages</th><th>Passages</th><th>Status</th></tr></thead>
                        <tbody>
                            {rows.length === 0 && (
                                <tr><td colSpan={5} className="table-empty">
                                    {docs.length === 0 ? 'No documents yet. Use “Add document” to index a bare act.' : `No documents match “${query}”.`}
                                </td></tr>
                            )}
                            {rows.map((doc, i) => {
                                const chunks = doc.chunks ?? doc.chunk_count ?? '—';
                                return (
                                    <tr key={i}>
                                        <td className="doc-name-cell">{doc.title || doc.name || doc.document_name || 'Legal Document'}</td>
                                        <td><span className="doc-category-badge">{doc.category || 'Bare Act'}</span></td>
                                        <td>{doc.pages || '—'}</td>
                                        <td><strong>{typeof chunks === 'number' ? chunks.toLocaleString() : chunks}</strong></td>
                                        <td><span className="doc-status-badge">Indexed</span></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="library-note">Supported formats: PDF, DOCX, TXT, MD. Attached files are added from the question box once you choose “Add to library”.</p>
            </div>
        </section>
    );
}
