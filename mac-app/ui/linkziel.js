// Zeigt das Ziel eines Links (nur Text, nichts wird geladen)
window.lumen.on('linkZiel', u => { document.getElementById('z').textContent = String(u || ''); });
