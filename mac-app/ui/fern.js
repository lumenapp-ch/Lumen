// Seite «Vertrauensperson verbinden»: aus den Einstellungen, beim Start (solange etwas offen ist) und mit der Bestätigung (#w=)
const zeichnen = () => { const a = location.hash.includes('w=') ? location.hash : ''; if (a) history.replaceState(null, '', location.pathname); window.lumenFern(document.getElementById('fern'), { antwort: a }); };
window.addEventListener('hashchange', () => { if (location.hash) zeichnen(); });
zeichnen();
