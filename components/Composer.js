import { useEffect, useRef } from 'react';
import { ArrowUp, Close, Clip, FileIcon, Hash, Mic } from './icons';

const PLACEHOLDER = 'e.g. Section 103 BNS, Article 21, or “What is the punishment for cheating?” — English, Hindi or Hinglish';

export default function Composer({
    textareaRef, value, onChange, onSubmit, busy, suggestions, activeSuggestion, onPick, onSuggestKey,
    files, uploadStatus, uploading, onUpload, onClearFiles, onQuickSection, listening, voiceSupported, onVoice,
}) {
    const listRef = useRef(null);

    // Grow with the text, up to the CSS maximum
    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
    }, [value, textareaRef]);

    useEffect(() => {
        listRef.current?.children[activeSuggestion]?.scrollIntoView({ block: 'nearest' });
    }, [activeSuggestion]);

    const onKeyDown = (e) => {
        if (onSuggestKey(e)) return;
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
        }
    };

    return (
        <div className="composer-wrap">
            {suggestions.length > 0 && (
                <div className="suggest" data-keeps-suggest>
                    <div className="suggest-head">
                        <span>Matching provisions</span>
                        <span className="suggest-hint"><kbd className="kbd">Tab</kbd> or <kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> to select</span>
                    </div>
                    <div className="suggest-list" ref={listRef}>
                        {suggestions.map((item, i) => (
                            <div key={`${item.section}-${i}`} className={`popover-item${i === activeSuggestion ? ' active' : ''}`} onClick={() => onPick(item)}>
                                <span className="popover-badge">{item.statute}</span>
                                <div className="popover-item-text">
                                    <span className="popover-item-title">{item.title}</span>
                                    <span className="popover-item-sub">{item.desc}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {files.length > 0 && (
                <div className="attach-bar">
                    <div className="attach-head">
                        <span>{files.length} file{files.length === 1 ? '' : 's'} ready to add to the library</span>
                        <div className="attach-actions">
                            <button className="btn btn-primary btn-sm" type="button" disabled={uploading} onClick={onUpload}>Add to library</button>
                            <button className="icon-btn icon-btn-sm" type="button" aria-label="Remove attached files" onClick={onClearFiles}><Close size={14} /></button>
                        </div>
                    </div>
                    <div className="attach-chips">
                        {files.map((f, i) => (
                            <div className="file-chip" key={`${f.name}-${i}`}>
                                <FileIcon size={14} />
                                <span>{f.name} · {(f.size / (1024 * 1024)).toFixed(2)} MB</span>
                            </div>
                        ))}
                    </div>
                    <div className="attach-status" role="status">{uploadStatus}</div>
                </div>
            )}

            <form className="composer" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
                <label htmlFor="question" className="visually-hidden">Your question</label>
                <textarea id="question" ref={textareaRef} data-keeps-suggest rows={2} maxLength={3500} required autoComplete="off"
                    value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
                    placeholder={listening ? 'Listening… speak in English, Hindi or Hinglish' : PLACEHOLDER} />
                <div className="composer-bar">
                    <div className="composer-tools">
                        <label htmlFor="pdf-input" className="tool-btn" title="Attach a PDF, DOCX, TXT or MD file to add to the library">
                            <Clip /><span>Attach</span>
                        </label>
                        <button className="tool-btn" type="button" title="Look up a section by number" data-keeps-suggest onClick={onQuickSection}>
                            <Hash /><span>Section</span>
                        </button>
                    </div>
                    <div className="composer-send">
                        <button className={`icon-btn voice-btn${listening ? ' listening' : ''}`} type="button" aria-label="Voice input" onClick={onVoice}
                            title={voiceSupported ? 'Voice input (English / Hindi)' : 'Voice recognition not supported in this browser'}
                            style={voiceSupported ? undefined : { opacity: 0.5 }}>
                            <Mic size={18} />
                            {listening && <span className="voice-ring" />}
                        </button>
                        <button type="submit" className="send-btn" title="Send (Enter)" aria-label="Send question" disabled={busy}><ArrowUp size={18} /></button>
                    </div>
                </div>
            </form>
            <p className="composer-note">Legal information, not legal advice. Verify against the official text before relying on it.</p>
        </div>
    );
}
