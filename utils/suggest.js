import { LEGAL_KNOWLEDGE_DICTIONARY } from './dictionary';

/** Up to 8 provisions matching what has been typed. */
export function findSuggestions(text) {
    if (!text || text.trim().length < 2) return [];
    const query = text.toLowerCase().trim();
    const matches = LEGAL_KNOWLEDGE_DICTIONARY.filter((item) =>
        [item.title, item.section, item.desc, item.statute].some((v) => v.toLowerCase().includes(query)));
    const has = (needle) => matches.some((m) => m.section.toLowerCase().includes(needle));

    const article = query.match(/^(?:article|art\.?)\s*(\d+[a-z]?)/i);
    if (article && !has(`article ${article[1]}`)) {
        const num = article[1].toUpperCase();
        matches.unshift({
            section: `Article ${num}`,
            title: `Article ${num} Constitution of India`,
            statute: 'Constitution',
            desc: `Search provisions and Supreme Court interpretations of Article ${num}`,
        });
    }

    const section = query.match(/^(?:section|sec\.?)\s*(\d+[a-z]?)/i);
    if (section && !has(`bns ${section[1]}`) && !has(`bnss ${section[1]}`)) {
        const num = section[1].toUpperCase();
        matches.unshift(
            { section: `BNS ${num}`, title: `Section ${num} BNS 2023`, statute: 'BNS 2023', desc: `Bharatiya Nyaya Sanhita substantive penal provisions for Section ${num}` },
            { section: `BNSS ${num}`, title: `Section ${num} BNSS 2023`, statute: 'BNSS 2023', desc: `Bharatiya Nagarik Suraksha Sanhita criminal procedure for Section ${num}` },
            { section: `BSA ${num}`, title: `Section ${num} BSA 2023`, statute: 'BSA 2023', desc: `Bharatiya Sakshya Adhiniyam evidence provisions for Section ${num}` },
        );
    }

    return matches.slice(0, 8);
}
