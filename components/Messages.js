import { useState } from 'react';
import { messageCitations, messageText } from '../utils/chat';
import Markdown from './Markdown';
import { Book, Copy, Scale, Speaker } from './icons';

export function Message({ msg, sourcesActive, onSources, speaking, onSpeak }) {
    const [copied, setCopied] = useState(false);
    const isUser = msg.role === 'user';
    const text = messageText(msg);
    const citations = messageCitations(msg);
    const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    const copy = () => {
        // The clipboard only exists on https or localhost
        navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className={`message-row ${isUser ? 'user' : 'bot'}${msg.isError ? ' error' : ''}`}>
            {!isUser && <div className="message-avatar" aria-hidden="true"><Scale /></div>}
            <div className="message-body-wrap">
                <div className="message-meta">
                    <strong>{isUser ? 'You' : 'Legal RAG'}</strong>
                    <span>{time}</span>
                </div>
                <div className="message-bubble">{isUser ? <p>{text}</p> : <Markdown text={text} />}</div>
                {!isUser && !msg.isError && (
                    <div className="message-actions-bar">
                        {citations.length > 0 && (
                            <button className={`btn-msg-action sources-btn${sourcesActive ? ' active' : ''}`} type="button" title="Show the provisions this answer relies on" onClick={onSources}>
                                <Book size={14} /><span>Sources ({citations.length})</span>
                            </button>
                        )}
                        <button className="btn-msg-action" type="button" title="Copy answer" onClick={copy}>
                            <Copy size={14} /><span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button className={`btn-msg-action${speaking ? ' is-speaking' : ''}`} type="button" title="Read answer aloud" onClick={onSpeak}>
                            <Speaker size={14} /><span>{speaking ? 'Stop' : 'Read aloud'}</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export function Typing() {
    return (
        <div className="message-row bot">
            <div className="message-avatar" aria-hidden="true"><Scale /></div>
            <div className="message-body-wrap">
                <div className="message-meta"><strong>Legal RAG</strong><span>Searching the statutes…</span></div>
                <div className="typing-bubble"><div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" /></div>
            </div>
        </div>
    );
}
