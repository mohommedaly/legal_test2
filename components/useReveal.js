import { useEffect, useRef, useState } from 'react';

const TICK_MS = 35;
const MAX_TICKS = 400; // long answers show several words per tick, so none takes much over 14 seconds

const revealed = new WeakSet(); // messages already typed out, so they never replay

// Closes bold or code that is still open, so the raw ** and ` marks don't flash while typing
function closeMarks(text) {
    let out = text.trimEnd();
    if ((out.match(/`/g) || []).length % 2) out += '`';
    if ((out.match(/\*\*/g) || []).length % 2) out += '**';
    return out;
}

/** Shows a new answer word by word. */
export function useReveal(msg, text, onProgress) {
    const words = text.match(/\s*\S+\s*/g) || [];
    const total = words.length;
    const [count, setCount] = useState(() => {
        const animate = msg.animate && !revealed.has(msg) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        return animate ? 0 : total;
    });
    const typing = count < total;
    const progress = useRef(onProgress);
    progress.current = onProgress;

    useEffect(() => {
        if (!typing) {
            if (msg.animate) revealed.add(msg);
            return;
        }
        const step = Math.max(1, Math.ceil(total / MAX_TICKS));
        const timer = setInterval(() => setCount((c) => Math.min(total, c + step)), TICK_MS);
        return () => clearInterval(timer);
    }, [typing, total, msg]);

    // Runs after the new words are on screen, including the last ones
    useEffect(() => { if (msg.animate) progress.current?.(); }, [count, msg]);

    return {
        visible: typing ? closeMarks(words.slice(0, count).join('')) : text,
        typing,
        finish: () => setCount(total),
    };
}
