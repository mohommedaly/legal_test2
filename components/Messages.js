import { useEffect, useState } from 'react';
import { messageCitations, messageText } from '../utils/chat';
import Markdown from './Markdown';
import { Book, Copy, Scale, Speaker } from './icons';
import { useReveal } from './useReveal';

export function Message({ msg, sourcesActive, onSources, speaking, onSpeak, onProgress }) {
    const [copied, setCopied] = useState(false);
    const isUser = msg.role === 'user';
    const text = messageText(msg);
    const citations = messageCitations(msg);
    const { visible, typing, finish } = useReveal(msg, text, onProgress);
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
                <div className={`message-bubble${!isUser && typing ? ' streaming' : ''}`}>{isUser ? <p>{text}</p> : <Markdown text={visible} />}</div>
                {!isUser && typing && (
                    <div className="message-actions-bar">
                        <button className="btn-msg-action" type="button" onClick={finish}><span>Show full answer</span></button>
                    </div>
                )}
                {!isUser && !msg.isError && !typing && (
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
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(timer);
    }, []);
    // Based on elapsed time only: the backend does not report its progress
    const label = seconds < 8 ? 'Searching the statutes' : seconds < 30 ? 'Preparing the answer' : 'Still working';

    return (
        <div className="message-row bot">
            <div className="message-avatar thinking" aria-hidden="true"><Scale /></div>
            <div className="message-body-wrap">
                <div className="message-meta"><strong>Legal RAG</strong></div>
                <div className="thinking-line" role="status">
                    <span className="thinking-text">{label}…</span>
                    <span className="thinking-time" aria-hidden="true">{seconds}s</span>
                </div>
            </div>
        </div>
    );
}
