import './globals.css';

export const metadata = { title: 'Legal RAG — Indian Statute Research' };
export const viewport = { width: 'device-width', initialScale: 1 };

// Apply the saved or OS theme before first paint to avoid a flash.
const THEME_SCRIPT = `(function () {
    var t = null;
    try { t = localStorage.getItem('legal_rag_theme'); } catch (e) {}
    if (t !== 'light' && t !== 'dark') {
        t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', t);
})();`;

export default function RootLayout({ children }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&family=JetBrains+Mono:wght@400;500&display=swap" />
            </head>
            <body>{children}</body>
        </html>
    );
}
