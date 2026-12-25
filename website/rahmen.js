// Kopfleiste jeder Seite: bleibt beim Scrollen oben stehen. Am Handy macht sie beim Lesen nach unten Platz (.weg).
(() => {
  const nav = document.getElementById('nav');
  let vorher = scrollY;
  const leiste = () => {
    nav.classList.toggle('fest', scrollY > innerHeight * .7);
    if (Math.abs(scrollY - vorher) > 6) { nav.classList.toggle('weg', scrollY > vorher); vorher = scrollY; }
  };
  addEventListener('scroll', leiste, { passive: true }); leiste();
  // Das Logo führt auf der Startseite ganz nach oben, statt sie neu zu laden
  const logo = nav.querySelector('.lg');
  logo.onclick = e => {
    if (logo.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    e.preventDefault(); history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  // Grosse Hintergrundbilder (.spaet) erst laden, wenn sie in die Nähe kommen
  const spaet = document.querySelectorAll('.spaet'), zeig = e => e.classList.remove('spaet');
  if (!('IntersectionObserver' in window)) spaet.forEach(zeig);
  else {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); zeig(e.target); } }), { rootMargin: '900px 0px' });
    spaet.forEach(e => o.observe(e));
  }
})();
