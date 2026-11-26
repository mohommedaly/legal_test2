// The small Markdown subset the answers use. Builds React elements, so model output is never raw HTML.

function inline(text) {
    return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
        if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
        if (/^`[^`]+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>;
        return part;
    });
}

function parse(text) {
    const blocks = [];
    let group = null; // consecutive quote or list lines
    const add = (type, line) => {
        if (!group || group.type !== type) {
            group = { type, lines: [] };
            blocks.push(group);
        }
        group.lines.push(line);
    };

    for (const raw of text.split('\n')) {
        const line = raw.trim();
        const ul = line.match(/^[-*•]\s+(.*)$/);
        const ol = line.match(/^\d+[.)]\s+(.*)$/);
        const heading = line.match(/^(#{1,3}) (.*)$/);
        if (line.startsWith('>')) add('blockquote', line.replace(/^>\s?/, ''));
        else if (ul) add('ul', ul[1]);
        else if (ol) add('ol', ol[1]);
        else {
            group = null;
            if (heading) blocks.push({ type: `h${heading[1].length}`, lines: [heading[2]] });
            else if (line) blocks.push({ type: 'p', lines: [line] });
        }
    }
    return blocks;
}

export default function Markdown({ text }) {
    return parse(text || '').map(({ type: Tag, lines }, i) => {
        if (Tag === 'blockquote') {
            return (
                <blockquote key={i} className="legal-highlight-callout">
                    <div className="callout-inner">
                        {lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}
                    </div>
                </blockquote>
            );
        }
        if (Tag === 'ul' || Tag === 'ol') {
            return <Tag key={i} className={`legal-${Tag}`}>{lines.map((l, j) => <li key={j}>{inline(l)}</li>)}</Tag>;
        }
        return <Tag key={i}>{inline(lines[0])}</Tag>;
    });
}
