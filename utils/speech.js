// Read-aloud for answers in English, Hindi and Hinglish (browser speech synthesis).
let availableVoices = [];

function populateVoices() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        availableVoices = window.speechSynthesis.getVoices() || [];
    }
}

/**
 * Finds the highest quality, most natural neural voice for Hindi, Hinglish, or English.
 * Prevents legacy robotic SAPI voices (Kalpana, Hemant, David, Zira) from overriding
 * ultra-realistic modern voices (Swara, Madhur, Neerja, Prabhat, Google).
 */
function findBestNaturalVoice(isHindi, isHinglish) {
    populateVoices();
    const voices = availableVoices;
    if (!voices || voices.length === 0) return null;

    if (isHindi) {
        // Pure Devanagari Hindi (हिंदी)
        // 1. Edge/Azure Online Natural Hindi Neural Voices
        const onlineNaturalHindi = voices.find(v => 
            (v.name.includes('Swara') || v.name.includes('Madhur')) && (v.name.includes('Natural') || v.name.includes('Online'))
        );
        if (onlineNaturalHindi) return onlineNaturalHindi;

        // 2. Google Hindi Voice (Chrome)
        const googleHindi = voices.find(v => 
            v.name.includes('Google') && (v.lang === 'hi-IN' || v.name.includes('हिन्दी') || v.name.includes('Hindi'))
        );
        if (googleHindi) return googleHindi;

        // 3. Any Neural/Natural Hindi Voice
        const anyNaturalHindi = voices.find(v => 
            (v.lang === 'hi-IN' || v.lang.startsWith('hi')) && (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Online'))
        );
        if (anyNaturalHindi) return anyNaturalHindi;

        // 4. Any modern non-Kalpana Hindi voice
        const otherHindi = voices.find(v => v.lang === 'hi-IN' && !v.name.includes('Kalpana'));
        if (otherHindi) return otherHindi;

        // 5. Fallback Hindi
        const fallbackHindi = voices.find(v => v.lang === 'hi-IN' || v.lang.startsWith('hi') || v.name.toLowerCase().includes('hindi'));
        if (fallbackHindi) return fallbackHindi;
    }

    if (isHinglish) {
        // Hinglish (Roman alphabet with Hindi legal terms, e.g. "Yeh ek bahut gambhir mamla hai...")
        // CRITICAL: Must use Indian English (en-IN) Natural voices!
        // Indian English voices naturally pronounce both English words and Romanized Hindi words
        // without spelling letters or using an awkward western/robotic accent.
        
        // 1. Edge Natural Indian English Voices (Neerja, Prabhat)
        const naturalIndianEnglish = voices.find(v => 
            (v.name.includes('Neerja') || v.name.includes('Prabhat')) && (v.name.includes('Natural') || v.name.includes('Online'))
        );
        if (naturalIndianEnglish) return naturalIndianEnglish;

        // 2. Google Indian English Voice (Chrome)
        const googleIndianEnglish = voices.find(v => 
            v.name.includes('Google') && (v.lang === 'en-IN' || v.name.includes('India'))
        );
        if (googleIndianEnglish) return googleIndianEnglish;

        // 3. Any Online Natural en-IN voice
        const anyNaturalEnIn = voices.find(v => 
            (v.lang === 'en-IN' || (v.lang.startsWith('en') && v.name.includes('India'))) && 
            (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Online'))
        );
        if (anyNaturalEnIn) return anyNaturalEnIn;

        // 4. Standard Indian English voices (Ravi, Heera, etc.)
        const standardEnIn = voices.find(v => v.lang === 'en-IN' || (v.name.toLowerCase().includes('india') && v.lang.startsWith('en')));
        if (standardEnIn) return standardEnIn;
    }

    // Standard English Default
    const naturalEnglish = voices.find(v => 
        (v.lang === 'en-IN' || v.name.includes('India')) && (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Google'))
    ) || voices.find(v => 
        v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Neural') || v.name.includes('Google'))
    ) || voices.find(v => v.lang === 'en-IN') || voices.find(v => v.lang.startsWith('en')) || voices[0];

    return naturalEnglish;
}

/**
 * Cleans and formats markdown legal text into natural, fluent speech script.
 * Expands legal acronyms (BNS -> B N S), fixes section numbers, removes code/tables/emojis,
 * and inserts clean pauses at headers and lists.
 */
function prepareLegalTextForSpeech(text) {
    if (!text) return '';

    let clean = text;

    // 1. Remove code blocks, markdown tables, raw HTML, links
    clean = clean.replace(/```[\s\S]*?```/g, ' ');
    clean = clean.replace(/`([^`]+)`/g, '$1');
    clean = clean.replace(/https?:\/\/\S+/g, ' ');
    clean = clean.replace(/<[^>]+>/g, ' ');

    // 2. Remove emojis and UI icons
    clean = clean.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/gu, ' ');

    // 3. Remove citations, match scores, drawer artifacts
    clean = clean.replace(/\[\s*(?:Source\s*)?\d+\s*\]/gi, ' ');
    clean = clean.replace(/Match:\s*\d+%/gi, ' ');
    clean = clean.replace(/---+\s*(?:Source|Sources)[\s\S]*?---+/gi, ' ');
    clean = clean.replace(/---+/g, '. ');

    // 4. Expand legal abbreviations to natural spoken forms
    clean = clean.replace(/\bSec\.\s*(\d+)/gi, 'Section $1');
    clean = clean.replace(/\bArt\.\s*(\d+)/gi, 'Article $1');
    clean = clean.replace(/(\b(?:Section|Article|Dhara)\s+\d+)\s*\(([a-zA-Z0-9]+)\)/gi, '$1 subsection $2');

    // Space out statutory acronyms so they are spoken crisply as letters
    clean = clean.replace(/\bBNS\b/g, 'B N S');
    clean = clean.replace(/\bBNSS\b/g, 'B N S S');
    clean = clean.replace(/\bBSA\b/g, 'B S A');
    clean = clean.replace(/\bIPC\b/g, 'I P C');
    clean = clean.replace(/\bCrPC\b/g, 'C R P C');
    clean = clean.replace(/\bCPC\b/g, 'C P C');
    clean = clean.replace(/\bFIR\b/g, 'F I R');
    clean = clean.replace(/\bUCC\b/g, 'Uniform Civil Code');
    clean = clean.replace(/\bIEA\b/g, 'I E A');
    clean = clean.replace(/\bIT\s+Act\b/gi, 'I T Act');
    clean = clean.replace(/\bv\.?\b|\bvs\.?\b/gi, 'versus');
    clean = clean.replace(/\br\/w\b/gi, 'read with');
    clean = clean.replace(/\bu\/s\b/gi, 'under section');

    // Currency
    clean = clean.replace(/\bRs\.?\s*(\d+[\d,]*)/gi, '$1 Rupees');
    clean = clean.replace(/\b₹\s*(\d+[\d,]*)/gi, '$1 Rupees');

    // 5. Structure markdown headings and lists as distinct sentences with natural pauses
    clean = clean.replace(/^#{1,6}\s*(.*)$/gm, '$1. ');
    clean = clean.replace(/^\s*[-*•]\s*(.*)$/gm, '$1. ');

    // Strip remaining markdown formatting symbols
    clean = clean.replace(/[*_~[\](){}|]/g, ' ');

    // Normalize whitespace
    clean = clean.replace(/\s+/g, ' ').trim();

    return clean;
}

/**
 * Splits long text into natural sentence groups of ~180-250 characters
 * to prevent Chromium Web Speech API from freezing mid-speech.
 */
function splitTextIntoSpeechChunks(text) {
    if (!text) return [];
    // Match sentence-ending punctuation (., ?, !, ।, newlines)
    const rawSentences = text.match(/[^.!?।\n]+[.!?।\n]*/g) || [text];
    const chunks = [];
    let currentChunk = '';

    for (const raw of rawSentences) {
        const sentence = raw.trim();
        if (!sentence) continue;

        if ((currentChunk + ' ' + sentence).length > 200 && currentChunk.length > 0) {
            chunks.push(currentChunk.trim());
            currentChunk = sentence;
        } else {
            currentChunk = currentChunk ? (currentChunk + ' ' + sentence) : sentence;
        }
    }
    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }
    return chunks;
}

const HINGLISH = /\b(kya|hai|hain|nahi|adhiniyam|kanoon|sanhita|dharayein|dhara|ke anusar|mein|hota|hogi|hoga|diya gaya|kar sakta|kyunki|lekin|aur|parantu|saza|jurmana|zamanat|giraftari|nyayalaya|adalat|pradhan|kalam|sarkar|bhi|btao|batao|apne|apna|apni|mera|meri|mere|insaan|hatya)\b/i;

let keepAlive = null;
let run = 0; // bumps on every start/stop so callbacks from an older run are ignored
let finished = null;

export function stopSpeaking() {
    run += 1;
    clearInterval(keepAlive);
    keepAlive = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    const done = finished;
    finished = null;
    if (done) done();
}

/** Speaks the text. Returns false if there is nothing to say; calls onDone when it ends or is stopped. */
export function speak(text, onDone) {
    stopSpeaking();
    const clean = prepareLegalTextForSpeech(text);
    const chunks = splitTextIntoSpeechChunks(clean);
    if (chunks.length === 0) return false;

    const isHindi = /[ऀ-ॿ]/.test(clean);
    const isHinglish = !isHindi && HINGLISH.test(clean);
    const lang = isHindi ? 'hi-IN' : isHinglish ? 'en-IN' : navigator.language || 'en-IN';
    const voice = findBestNaturalVoice(isHindi, isHinglish);
    const thisRun = run;
    finished = onDone;

    // Chrome stalls on long speech unless it is nudged
    keepAlive = setInterval(() => {
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
        }
    }, 10000);

    const play = (index) => {
        if (thisRun !== run) return;
        if (index >= chunks.length) {
            stopSpeaking();
            return;
        }
        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = voice ? voice.lang : lang;
        if (voice) utterance.voice = voice;
        utterance.rate = 0.94;
        utterance.onend = () => play(index + 1);
        utterance.onerror = () => play(index + 1);
        window.speechSynthesis.speak(utterance);
    };
    play(0);
    return true;
}
