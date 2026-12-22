module.exports.DIENSTE = {
  whatsapp: 'https://web.whatsapp.com/', telegram: 'https://web.telegram.org/k/', threema: 'https://web.threema.ch/',
  messenger: 'https://www.messenger.com/', facebook: 'https://www.facebook.com/', fbchats: 'https://www.facebook.com/messages/',
  instagram: 'https://www.instagram.com/', igchats: 'https://www.instagram.com/direct/inbox/', discord: 'https://discord.com/login',
  googlemsg: 'https://messages.google.com/web/authentication', snapchat: 'https://www.snapchat.com/web', slack: 'https://slack.com/signin',
  teams: 'https://teams.microsoft.com/', x: 'https://x.com/i/flow/login', threads: 'https://www.threads.com/login', reddit: 'https://www.reddit.com/login/',
  tiktok: 'https://www.tiktok.com/login', linkedin: 'https://www.linkedin.com/login', element: 'https://app.element.io/', googlechat: 'https://chat.google.com/',
  wire: 'https://app.wire.com/', bluesky: 'https://bsky.app/', pinterest: 'https://www.pinterest.com/login/', viber: 'https://www.viber.com/', signal: 'https://signal.org/', skype: 'https://web.skype.com/'
};
module.exports.INFO = `(() => { const t = (document.body ? document.body.innerText : '').replace(/\\s+/g, ' ').trim(); const z = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).length;
  return { url: location.href.split('?')[0].slice(0, 160), titel: document.title.slice(0, 80), text: t.slice(0, 420), zeichen: t.length, eingaben: z('input:not([type=hidden])'), knoepfe: z('button,[role=button]'), canvas: z('canvas'), unscharf: z('[data-kf="wait"],[data-kf="bad"]'), breite: innerWidth, inhalt: document.documentElement.scrollWidth, kennung: navigator.userAgent.slice(0, 200) }; })()`;
