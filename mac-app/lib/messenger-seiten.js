// Chats (Wunsch 22.12.): Fotos, Videos und Status erscheinen in Messengern sofort und scharf. Lumen prüft im Hintergrund
// und verdeckt nur, was eindeutig ist. Gilt nur, wenn Fenster UND Seitenteil zum Messenger gehören: Ein fremder Rahmen in
// einem Chat und ein Messenger-Rahmen in einer fremden Seite bekommen den normalen Filter.
// Offene Netzwerke (Instagram, Snapchat, Discord …) gehören bewusst nicht dazu. Am iPhone: BrowserModel.messengerSeite.
const HOSTS = ['web.whatsapp.com', 'web.telegram.org', 'web.threema.ch', 'web.threema.com', 'www.messenger.com', 'messenger.com', 'messages.google.com'];
const host = url => { try { const u = new URL(String(url || '')); return u.protocol === 'https:' ? u.hostname.toLowerCase() : ''; } catch { return ''; } };
const messengerSeite = (seite, rahmen) => HOSTS.includes(host(seite)) && (rahmen === undefined || HOSTS.includes(host(rahmen)));
module.exports = { HOSTS, messengerSeite };
