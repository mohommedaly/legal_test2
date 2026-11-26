// Helpers for the shapes the backend returns.
export const NEW_TITLE = 'New Legal Query';

export const messageText = (m) => m.text || m.content || m.answer || '';
export const messageCitations = (m) => m.sources || m.citations || m.chunks || [];
export const displayTitle = (s) => (s && s.title && s.title !== NEW_TITLE ? s.title : 'New conversation');

export function citationTitle(c, idx) {
    return c.legal_reference || c.doc_name || c.document_name || c.act_name || c.source || `Source ${idx + 1}`;
}

export function citationScore(c) {
    if (c.score === undefined || c.score === null || c.score === '') return '';
    if (typeof c.score === 'number') return c.score <= 1 ? `${Math.round(c.score * 100)}%` : `${c.score}`;
    return String(c.score);
}

export function modelName(key) {
    const lower = String(key || 'ollama').toLowerCase();
    if (lower === 'ollama') return 'Qwen 2.5 7B via Ollama';
    if (lower === 'local') return 'Qwen 2.5 7B fine-tuned (finetune/serve_hf.py)';
    if (lower.includes('groq')) return 'Groq';
    if (lower.includes('gemini')) return 'Gemini';
    return key;
}

/** Downloads one conversation as a Markdown file. */
export function exportTranscript(session) {
    let out = `# Legal RAG — Conversation Transcript\n**Topic:** ${session.title}\n`;
    out += `**Date:** ${new Date().toLocaleString()}\n**Messages:** ${session.messages.length}\n\n---\n\n`;
    for (const msg of session.messages) {
        const sender = msg.role === 'user' ? 'You' : `Legal RAG (${modelName(msg.model)})`;
        const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : '';
        out += `### ${sender} [${time}]\n\n${messageText(msg)}\n\n`;
        const citations = messageCitations(msg);
        if (citations.length) {
            out += `**Citations:**\n`;
            for (const c of citations) out += `- *${citationTitle(c, 0)}*: ${c.text || c.content || c.snippet || ''}\n`;
            out += `\n`;
        }
        out += `---\n\n`;
    }
    const url = URL.createObjectURL(new Blob([out], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `Legal_RAG_Transcript_${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
