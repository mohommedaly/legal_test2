'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { displayTitle, exportTranscript, messageCitations, messageText } from '../utils/chat';
import { speak, stopSpeaking } from '../utils/speech';
import { findSuggestions } from '../utils/suggest';
import Composer from './Composer';
import Library from './Library';
import { Message, Typing } from './Messages';
import Sidebar from './Sidebar';
import SourcesPanel from './SourcesPanel';
import { Download, Menu, Moon, Sun, Trash } from './icons';
import { useLibrary } from './useLibrary';
import { useSessions } from './useSessions';
import { useVoice } from './useVoice';

const MODELS = [
    ['ollama', 'Qwen 2.5 7B · local'],
    ['local', 'Qwen 2.5 7B · fine-tuned (test)'],
];

const EXAMPLES = [
    ['BNS', 'What is the punishment for murder under Section 103?', 'What is the punishment for murder under Section 103 of BNS?'],
    ['Constitution', 'What does Article 21 guarantee?', 'What does Article 21 of the Constitution of India guarantee?'],
    ['BNSS · CrPC', 'Which BNSS section replaced Section 154 CrPC (FIR)?', 'Which section of BNSS replaced Section 154 CrPC for registering an FIR?'],
    ['NI Act · Hinglish', 'Section 138 NI Act cheque bounce kya hai?', 'Section 138 Negotiable Instruments Act cheque bounce kya hai?'],
];

const STORAGE = {
    theme: 'legal_rag_theme',
    collapsed: 'legal_rag_sidebar_collapsed_v3',
    model: 'legal_rag_selected_model_v4',
};

const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };

export default function LegalRagApp() {
    const [question, setQuestion] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [activeSuggestion, setActiveSuggestion] = useState(-1);
    const [sources, setSources] = useState(null); // { key, citations }
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [model, setModel] = useState('ollama');
    const [speakingKey, setSpeakingKey] = useState(null);

    const textareaRef = useRef(null);
    const scrollRef = useRef(null);
    const stickToBottom = useRef(true); // false once the user scrolls up to read

    const hideSuggestions = useCallback(() => {
        setSuggestions([]);
        setActiveSuggestion(-1);
    }, []);

    const onViewChange = useCallback(() => {
        setSources(null);
        setMobileOpen(false);
        stopSpeaking();
    }, []);

    const onAnswer = useCallback((key, citations) => {
        // Open the panel by itself only where there is room beside the answer
        if (citations.length > 0 && window.innerWidth > 1180) setSources({ key, citations });
    }, []);

    const chat = useSessions({ onViewChange, onAnswer });
    const library = useLibrary();
    const session = chat.sessions.find((s) => s.id === chat.activeId);
    const messages = session?.messages || [];
    const hasMessages = messages.length > 0;
    const busy = chat.pendingId !== null;

    const type = useCallback((text) => {
        setQuestion(text);
        setSuggestions(findSuggestions(text));
        setActiveSuggestion(-1);
    }, []);
    const voice = useVoice(type);

    const fill = (text, suggestFor = text) => {
        setQuestion(text);
        setSuggestions(findSuggestions(suggestFor));
        setActiveSuggestion(-1);
        setMobileOpen(false);
        setLibraryOpen(false);
        textareaRef.current?.focus();
    };

    const submit = (text = question) => {
        const trimmed = text.trim();
        if (!trimmed || !chat.ask(trimmed, model)) return;
        setQuestion('');
        hideSuggestions();
    };

    const pick = (item) => {
        setQuestion(`${item.title} — ${item.desc}`);
        hideSuggestions();
        textareaRef.current?.focus();
    };

    const onSuggestKey = (e) => {
        const count = suggestions.length;
        if (!count) return false;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActiveSuggestion((i) => (i < 0 && step < 0 ? count - 1 : (i + step + count) % count));
            return true;
        }
        if (e.key === 'Tab' || (e.key === 'Enter' && activeSuggestion >= 0)) {
            e.preventDefault();
            pick(suggestions[Math.max(activeSuggestion, 0)]);
            return true;
        }
        return false;
    };

    const newChat = () => {
        setQuestion('');
        hideSuggestions();
        setLibraryOpen(false);
        chat.create();
    };

    const toggleSidebar = useCallback(() => {
        setCollapsed((value) => {
            write(STORAGE.collapsed, !value);
            return !value;
        });
    }, []);

    const toggleLibrary = () => {
        if (!libraryOpen) library.refresh();
        setLibraryOpen(!libraryOpen);
        setMobileOpen(false);
    };

    const toggleTheme = () => {
        const root = document.documentElement;
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        write(STORAGE.theme, next);
    };

    const readAloud = (key, text) => {
        if (!('speechSynthesis' in window)) {
            window.alert('Text-to-speech is not supported in this browser.');
            return;
        }
        if (speakingKey === key) {
            stopSpeaking();
            return;
        }
        if (speak(text, () => setSpeakingKey(null))) setSpeakingKey(key);
    };

    const exportChat = () => {
        if (!hasMessages) {
            window.alert('No messages to export in this conversation.');
            return;
        }
        exportTranscript(session);
    };

    const onFiles = (e) => {
        const list = Array.from(e.target.files || []);
        e.target.value = ''; // File objects stay valid; lets the same file be picked again
        if (!list.length) return;
        setLibraryOpen(false); // the attach bar lives in the chat view
        library.attach(list);
    };

    // Saved preferences (browser only, so read after the first render)
    useEffect(() => {
        setCollapsed(read(STORAGE.collapsed) === 'true');
        const saved = read(STORAGE.model);
        if (MODELS.some(([value]) => value === saved)) setModel(saved);

        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const follow = (e) => { if (!read(STORAGE.theme)) document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light'); };
        media.addEventListener('change', follow);
        return () => media.removeEventListener('change', follow);
    }, []);

    useEffect(() => { document.body.classList.toggle('sources-open', sources !== null); }, [sources]);
    useEffect(() => { document.body.classList.toggle('library-open', libraryOpen); }, [libraryOpen]);

    useEffect(() => {
        const title = displayTitle(session);
        document.title = title === 'New conversation' ? 'Legal RAG — Indian Statute Research' : `${title} — Legal RAG`;
    }, [session?.title]);

    const followAnswer = useCallback(() => {
        const el = scrollRef.current;
        if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
    }, []);
    const onScroll = (e) => {
        const el = e.currentTarget;
        stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    };

    useEffect(() => {
        stickToBottom.current = true;
        if (scrollRef.current) scrollRef.current.scrollTop = hasMessages ? scrollRef.current.scrollHeight : 0;
    }, [chat.activeId, messages.length, busy, hasMessages]);

    // The question box moves from the welcome screen to the dock, so focus it again
    useEffect(() => { textareaRef.current?.focus(); }, [chat.activeId, hasMessages, busy]);

    // Global shortcuts, and closing the suggestions on an outside click
    const shortcuts = useRef(null);
    shortcuts.current = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            newChat();
        } else if ((e.ctrlKey || e.metaKey) && e.key === '[') {
            e.preventDefault();
            toggleSidebar();
        } else if (e.key === 'Escape') {
            if (suggestions.length) hideSuggestions();
            else if (libraryOpen) setLibraryOpen(false);
            else if (sources) setSources(null);
        }
    };
    useEffect(() => {
        const onKey = (e) => shortcuts.current(e);
        const onClick = (e) => { if (!e.target.closest?.('[data-keeps-suggest]')) hideSuggestions(); };
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onClick);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('click', onClick);
        };
    }, [hideSuggestions]);

    const { docs, chunks, loaded } = library.stats;
    const plural = docs === 1 ? '' : 's';
    let kbStatus = 'Checking library…';
    let welcome = 'Answers are drawn only from the indexed bare acts, with a citation for each provision used.';
    if (loaded) {
        kbStatus = docs > 0 ? `${docs} document${plural} · ${chunks.toLocaleString()} passages` : 'No documents indexed yet';
        welcome = docs > 0
            ? `Answers are drawn only from ${docs} indexed document${plural} (${chunks.toLocaleString()} passages), with a citation for each provision used.`
            : 'The library is empty. Add bare acts with “Attach” or from the Document library, then ask your question.';
    }

    const composer = (
        <Composer
            textareaRef={textareaRef} value={question} onChange={type} onSubmit={() => submit()} busy={busy}
            suggestions={suggestions} activeSuggestion={activeSuggestion} onPick={pick} onSuggestKey={onSuggestKey}
            files={library.files} uploadStatus={library.status} uploading={library.uploading} onUpload={library.upload}
            onClearFiles={() => library.attach([])} onQuickSection={() => fill('Section ', 'Section')}
            listening={voice.listening} voiceSupported={voice.supported} onVoice={voice.toggle}
        />
    );

    return (
        <div className="app">
            <Sidebar
                collapsed={collapsed} mobileOpen={mobileOpen} onToggle={toggleSidebar}
                sessions={chat.sessions} activeId={chat.activeId}
                onSelect={(id) => { setLibraryOpen(false); if (id !== chat.activeId) chat.select(id); else setMobileOpen(false); }}
                onDelete={chat.remove} onNew={newChat} onClearAll={chat.clearAll} onPickAct={(prefix) => fill(prefix)}
                libraryOpen={libraryOpen} onToggleLibrary={toggleLibrary} kbStatus={kbStatus}
            />
            {mobileOpen && <div className="backdrop" onClick={() => setMobileOpen(false)} />}

            <main className="workspace">
                <header className="topbar">
                    <div className="topbar-left">
                        <button className="icon-btn mobile-only" type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
                        <h1 className="chat-title">{displayTitle(session)}</h1>
                    </div>
                    <div className="topbar-right">
                        <label className="model-select">
                            <span className="visually-hidden">Language model</span>
                            <select aria-label="Language model" value={model} onChange={(e) => { setModel(e.target.value); write(STORAGE.model, e.target.value); }}>
                                {MODELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                        </label>
                        <button id="export-chat-btn" className="icon-btn" type="button" title="Export conversation as Markdown" aria-label="Export conversation" onClick={exportChat}><Download size={18} /></button>
                        <button className="icon-btn" type="button" title="Clear this conversation" aria-label="Clear conversation" onClick={chat.clearCurrent}><Trash size={18} /></button>
                        <button id="theme-toggle-btn" className="icon-btn" type="button" title="Switch light / dark theme" aria-label="Switch theme" onClick={toggleTheme}>
                            <Sun size={18} className="icon-sun" /><Moon size={18} className="icon-moon" />
                        </button>
                    </div>
                </header>

                <div className="workspace-body">
                    <section className="chat-view">
                        <div ref={scrollRef} onScroll={onScroll} className={`chat-scroll${hasMessages ? ' has-messages' : ''}`}>
                            {!hasMessages && (
                                <div className="welcome">
                                    <p className="eyebrow">Indian statute research</p>
                                    <h2 className="welcome-title">Ask about a section, an article, or a legal question</h2>
                                    <p className="welcome-sub">{welcome}</p>
                                    {composer}
                                    <div className="examples">
                                        <h3 className="examples-title">Try an example</h3>
                                        <div className="example-grid">
                                            {EXAMPLES.map(([tag, label, prompt]) => (
                                                <button key={tag} className="example" type="button" onClick={() => submit(prompt)}>
                                                    <span className="example-tag">{tag}</span>
                                                    <span className="example-q">{label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {messages.map((msg, i) => {
                                const key = `${chat.activeId}:${i}`;
                                return (
                                    <Message
                                        key={key} msg={msg}
                                        sourcesActive={sources?.key === key}
                                        onSources={() => setSources(sources?.key === key ? null : { key, citations: messageCitations(msg) })}
                                        speaking={speakingKey === key}
                                        onSpeak={() => readAloud(key, messageText(msg))}
                                        onProgress={followAnswer}
                                    />
                                );
                            })}
                            {busy && chat.pendingId === chat.activeId && <Typing />}
                        </div>
                        {hasMessages && <div className="dock"><div className="dock-inner">{composer}</div></div>}
                    </section>

                    <SourcesPanel sources={sources} onClose={() => setSources(null)} />
                    <Library open={libraryOpen} stats={library.stats} onClose={() => setLibraryOpen(false)} />
                </div>
            </main>

            <input id="pdf-input" type="file" multiple hidden onChange={onFiles}
                accept=".pdf,.txt,.docx,.md,text/markdown,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
        </div>
    );
}
