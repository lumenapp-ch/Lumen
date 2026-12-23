// Kopfleiste jeder Seite: bleibt beim Scrollen oben stehen, Menü am Handy, Sprachwahl. Ohne dieses Skript führen die Links im Fuss überallhin.
(() => {
  const nav = document.getElementById('nav'), knopf = nav.querySelector('.mt'), sprache = nav.querySelector('.spr'), menue = knopf.textContent;
  const offen = o => {
    nav.classList.toggle('offen', o); sprache.open = o;
    knopf.setAttribute('aria-expanded', o); knopf.textContent = o ? knopf.dataset.zu : menue;
  };
  knopf.onclick = () => offen(!nav.classList.contains('offen'));
  const leiste = () => { if (!nav.classList.contains('offen')) nav.classList.toggle('fest', scrollY > innerHeight * .7); };
  addEventListener('scroll', leiste, { passive: true }); leiste();
  addEventListener('click', e => {
    if (e.target.closest('#nav a')) offen(false);
    else if (!nav.contains(e.target)) { if (nav.classList.contains('offen')) offen(false); else sprache.open = false; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') offen(false); });
  // Das Logo führt auf der Startseite ganz nach oben, statt sie neu zu laden
  const logo = nav.querySelector('.lg');
  logo.onclick = e => {
    if (logo.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    e.preventDefault(); history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
})();
