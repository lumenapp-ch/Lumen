// Abend mit der Kerze (Startseite und Routinen): Beim Scrollen leuchtet der Schritt auf, bei dem man gerade ist, und die Kerze wird schwächer.
// Ohne dieses Skript stehen alle Schritte gleich hell da.
(() => {
  const liste = document.querySelector('.rou ol'), kerze = document.querySelector('.rou .fo'), schritte = [...liste.children];
  const HELL = [1, .85, .68, .3, .1];
  liste.classList.add('lauf');
  const mal = () => {
    const grenze = innerHeight * (innerWidth <= 1100 ? .72 : .6);
    const n = Math.max(0, schritte.findLastIndex(s => s.getBoundingClientRect().top < grenze));
    schritte.forEach((s, i) => s.classList.toggle('an', i === n));
    kerze.style.opacity = HELL[n];
  };
  let wartet = false;
  addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(() => { wartet = false; mal(); }); } }, { passive: true });
  addEventListener('resize', mal); mal();
})();
