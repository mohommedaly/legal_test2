import { displayTitle } from '../utils/chat';
import { Book, Close, Panel, Plus, Scale } from './icons';

const ACTS = [
    ['BNS', 'Bharatiya Nyaya Sanhita', 'BNS 2023 '],
    ['BNSS', 'Nagarik Suraksha Sanhita', 'BNSS 2023 '],
    ['BSA', 'Bharatiya Sakshya Adhiniyam', 'BSA 2023 '],
    ['COI', 'Constitution of India', 'Constitution of India Article '],
    ['HMA', 'Family and civil law', 'Hindu Marriage Act '],
];

export default function Sidebar({
    collapsed, mobileOpen, onToggle, sessions, activeId, onSelect, onDelete, onNew, onClearAll,
    onPickAct, libraryOpen, onToggleLibrary, kbStatus,
}) {
    return (
        <aside className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`} aria-label="Navigation">
            <div className="sidebar-head">
                <button className="brand" type="button" title="Legal RAG" onClick={() => collapsed && onToggle()}>
                    <span className="brand-mark"><Scale size={18} /></span>
                    <span className="brand-text">
                        <span className="brand-name">Legal RAG</span>
                        <span className="brand-sub">Indian statute research</span>
                    </span>
                </button>
                <button className="icon-btn sidebar-collapse" type="button" title="Collapse sidebar (Ctrl+[)" aria-label="Collapse sidebar" onClick={onToggle}>
                    <Panel size={18} />
                </button>
            </div>

            <button className="btn btn-primary new-chat" type="button" title="New conversation (Ctrl+K)" onClick={onNew}>
                <Plus />
                <span className="label">New conversation</span>
                <kbd className="kbd label">Ctrl K</kbd>
            </button>

            <div className="sidebar-scroll">
                <section className="side-section">
                    <div className="side-section-head">
                        <h2 className="side-title">Conversations</h2>
                        <button className="text-btn" type="button" title="Delete all saved conversations" onClick={onClearAll}>Clear all</button>
                    </div>
                    <div className="session-list">
                        {sessions.length === 0 && <div className="session-empty">No saved conversations yet.</div>}
                        {sessions.map((s) => {
                            const count = s.messages?.length || s.message_count || 0;
                            const date = new Date(s.createdAt || s.created_at || Date.now())
                                .toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                            return (
                                <div key={s.id} className={`session-item${s.id === activeId ? ' active' : ''}`} title={displayTitle(s)} onClick={() => onSelect(s.id)}>
                                    <div className="session-item-content">
                                        <span className="session-item-title">{displayTitle(s)}</span>
                                        <span className="session-item-meta">{date} · {count} message{count === 1 ? '' : 's'}</span>
                                    </div>
                                    <button className="session-btn-action" type="button" title="Delete conversation" aria-label="Delete conversation"
                                        onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}>
                                        <Close size={14} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section className="side-section">
                    <div className="side-section-head"><h2 className="side-title">Browse by act</h2></div>
                    <nav className="act-list">
                        {ACTS.map(([code, name, prefix]) => (
                            <button key={code} className="act-item" type="button" data-keeps-suggest onClick={() => onPickAct(prefix)}>
                                <span className="act-code">{code}</span>
                                <span className="label">{name}</span>
                            </button>
                        ))}
                    </nav>
                </section>
            </div>

            <div className="sidebar-foot">
                <button className={`nav-item library-link${libraryOpen ? ' active' : ''}`} type="button" title="Open the document library" onClick={onToggleLibrary}>
                    <Book />
                    <span className="label">Document library</span>
                </button>
                <p className="kb-status label">{kbStatus}</p>
            </div>
        </aside>
    );
}
