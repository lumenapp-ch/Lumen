// Warteschlange der Bilderkennung: gibt ihr einen Auftrag nach dem anderen und startet sie neu, wenn sie abstürzt oder hängt (23.12.).
// Früher blieb sie nach einem Absturz bis zum Neustart von Lumen aus, und in der Stufe «Normal» erschienen Bilder danach ungeprüft.
// Weil immer nur ein Auftrag läuft, ist nach einem Absturz klar, welcher ihn ausgelöst hat: Er bekommt einen zweiten Versuch,
// danach die Antwort { ok: false, ausfall: true }. Wer so eine Antwort bekommt, verdeckt das Bild.
const AUSFALL = { ok: false, ausfall: true, error: 'ausfall' };

// starten({ weg }) baut die Bilderkennung auf und gibt { bereit: Promise, senden(auftrag), beenden() } zurück; weg() meldet ihren Absturz,
// weg(true) dass ihr Fenster zuging. Das passiert beim Beenden von Lumen: Sofort ein neues zu öffnen, würde das Beenden verhindern, darum erst nach einer Pause.
module.exports = function erkennung({ starten, haengt = 60000, pause = 15000, nachlauf = 5000, uhr = setTimeout }) {
  const eilig = [], normal = [], jobs = new Map(); // jobs: alle, auf deren Antwort noch jemand wartet
  let motor = null, laeuft = null, nr = 0, ruht = false, abstuerze = [];

  function motorDa() {
    if (motor || ruht) return motor;
    const m = motor = { bereit: false };
    Object.assign(m, starten({ weg: zu => ausgefallen(m, zu) }));
    const warten = m.bereit; m.bereit = false;
    warten.then(() => { if (m === motor) { m.bereit = true; weiter(); } }, () => ausgefallen(m, true)); // nicht geladen, auch weil Lumen gerade zugeht
    return m;
  }
  function weiter() {
    if (laeuft || !motorDa() || !motor.bereit) return;
    const job = eilig.shift() || normal.shift();
    if (!job) return;
    if (!jobs.has(job.id)) return weiter(); // wartet niemand mehr darauf
    laeuft = job; job.versuche++;
    clearTimeout(job.uhr); job.uhr = uhr(job.ablauf, job.frist);
    const m = motor;
    job.wache = uhr(() => { if (laeuft === job && motor === m) ausgefallen(m); }, Math.max(haengt, job.frist));
    m.senden({ id: job.id, ...job.auftrag });
  }
  function fertig(id, ergebnis) {
    const job = jobs.get(id);
    if (job) { jobs.delete(id); clearTimeout(job.uhr); job.antwort(ergebnis); }
  }
  function ausgefallen(m, zu) {
    if (m !== motor) return;
    motor = null;
    const job = laeuft; laeuft = null;
    try { m.beenden(); } catch {}
    if (job) {
      clearTimeout(job.wache);
      if (job.versuche < 2 && jobs.has(job.id)) (job.auftrag.prio ? eilig : normal).unshift(job); else fertig(job.id, AUSFALL);
    }
    if (zu) { ruht = true; const u = uhr(() => { ruht = false; weiter(); }, nachlauf); if (u && u.unref) u.unref(); return; }
    // Stürzt sie immer wieder ab, kurz Pause machen, damit der Computer nicht heissläuft
    const jetzt = Date.now(); abstuerze = [...abstuerze.filter(t => jetzt - t < 60000), jetzt];
    if (abstuerze.length > 5) { ruht = true; uhr(() => { ruht = false; weiter(); }, pause); } else motorDa();
  }
  return {
    start: () => { motorDa(); },
    // Der Grafikprozess ist weg: Die Rechnungen auf der Grafikkarte wären danach falsch, darum neu starten
    neuStarten: () => { if (motor) ausgefallen(motor); },
    pruefen: (auftrag, frist = 30000) => new Promise(antwort => {
      const job = { id: ++nr, auftrag, frist, antwort, versuche: 0 };
      jobs.set(job.id, job);
      // Die Frist zählt erst, wenn der Auftrag an der Reihe ist. Vorher wartet er, solange die Bilderkennung läuft (Hänger beendet
      // die Wache oben): Auf langsamen Computern erschienen sonst in «Normal» die letzten Bilder einer vollen Seite ungeprüft.
      job.ablauf = () => {
        const da = motor && motor.bereit;
        if (da && !job.versuche) job.uhr = uhr(job.ablauf, frist);
        else fertig(job.id, da && job.versuche === 1 ? { ok: false, error: 'timeout' } : AUSFALL);
      };
      job.uhr = uhr(job.ablauf, frist);
      (auftrag.prio ? eilig : normal).push(job); weiter();
    }),
    antwort: (id, ergebnis) => {
      if (laeuft && laeuft.id === id) { clearTimeout(laeuft.wache); laeuft = null; }
      fertig(id, ergebnis); weiter();
    }
  };
};
