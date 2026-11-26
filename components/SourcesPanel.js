import { useState } from 'react';
import { citationScore, citationTitle } from '../utils/chat';
import { Close } from './icons';

function Citation({ c, idx }) {
    const [open, setOpen] = useState(false);
    const title = citationTitle(c, idx);
    const sub = [c.act_name, c.section_title].filter((s) => s && s !== title).join(' · ');
    const score = citationScore(c);
    // Strip Markdown heading markers (e.g. "## Article 21: …") from source text
    const text = (c.text || c.content || c.snippet || '').replace(/^\s*#{1,6}\s*/gm, '').trim();

    return (
        <article className={`cite${open ? ' expanded' : ''}`}>
            <div className="cite-head">
                <span className="cite-num">{idx + 1}</span>
                <div>
                    <div className="cite-title">{title}</div>
                    {sub && <div className="cite-sub">{sub}</div>}
                </div>
                {score && <span className="cite-score" title="Retrieval match">{score}</span>}
            </div>
            {text && <div className="cite-text">{text}</div>}
            {text.length > 360 && (
                <button className="cite-toggle" type="button" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show full text'}</button>
            )}
        </article>
    );
}

/** `sources` is { key, citations } for the selected answer, or null. */
export default function SourcesPanel({ sources, onClose }) {
    const list = sources?.citations || [];
    let subtitle = 'Citations for the selected answer appear here.';
    if (sources) {
        subtitle = list.length ? `${list.length} provision${list.length === 1 ? '' : 's'} used for this answer` : 'No provisions were cited for this answer.';
    }

    return (
        <aside className="sources-panel" aria-label="Sources">
            <div className="panel-head">
                <div>
                    <h2 className="panel-title">Sources</h2>
                    <p className="panel-sub">{subtitle}</p>
                </div>
                <button className="icon-btn" type="button" aria-label="Close sources" onClick={onClose}><Close /></button>
            </div>
            <div className="panel-body">
                {list.length === 0 && <p className="panel-empty">No sources for this answer.</p>}
                {list.map((c, i) => <Citation key={`${sources.key}-${i}`} c={c} idx={i} />)}
            </div>
        </aside>
    );
}
