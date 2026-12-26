// Ein Tag mit Routine (Startseite und Routinen): Beim Scrollen leuchtet der Schritt auf, bei dem man gerade ist. Das Bild wechselt
// vom Morgen zum Heimkommen und zur Kerze am Abend, die Schritt für Schritt schwächer wird.
// Ohne dieses Skript stehen alle Schritte gleich hell da, mit dem Bild vom Morgen.
(() => {
  const liste = document.querySelector('.rou ol'), bilder = [...document.querySelectorAll('.rou .fo i')], schritte = [...liste.children];
  const HEIM = 2, ABEND = 3, HELL = [1, .85, .68, .3, .1];
  liste.classList.add('lauf');
  const mal = () => {
    const grenze = innerHeight * (innerWidth <= 1100 ? .72 : .6);
    const n = Math.max(0, schritte.findLastIndex(s => s.getBoundingClientRect().top < grenze));
    schritte.forEach((s, i) => s.classList.toggle('an', i === n));
    const zeit = n < HEIM ? 0 : n < ABEND ? 1 : 2;
    bilder.forEach((b, i) => { b.style.opacity = i !== zeit ? 0 : i < 2 ? 1 : HELL[n - ABEND]; });
  };
  let wartet = false;
  addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(() => { wartet = false; mal(); }); } }, { passive: true });
  addEventListener('resize', mal); mal();
})();
