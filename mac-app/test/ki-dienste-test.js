// KI-Dienste, die Menschen ausziehen, erotische KI-Chats und virtuelle Partner (23.12.): Suche, Adressen, Seitentexte in vier Sprachen.
// Normale KI-Dienste, Nachrichten, Recht und Hilfe zum Thema müssen offen bleiben. Adressen und Texte sind erfunden.
// Läuft auf jedem System: node test/ki-dienste-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const sf = require('../lib/suchfilter'), filter = require('../lib/filter'), textfilter = require('../lib/textfilter');
let fehler = 0;
const pruefe = (name, ist, soll) => { if (ist !== soll) { fehler++; console.log('FEHLER', name, '→', ist, 'erwartet', soll); } };
const liste = t => t.replace(/\n/g, '').split('|');

// ---------- Suchbegriffe ----------
const gesperrt = liste(`nudify app|undress ai|ki auszieh app|ki app die auszieht|ki kleider entfernen|kleidung entfernen ki|foto ausziehen ki|bilder ausziehen app|app zum ausziehen von fotos|
ai clothes remover|remove clothes from photo ai|ai remove clothes|cloth remover|undresser|ai undresser|deepnude alternative|deepfake nude|x-ray clothes app|
see through clothes app|telegram undress bot|face swap porn|ia déshabiller|déshabiller photo ia|application pour déshabiller|enlever vêtements ia|ia qui déshabille|
ia nue|spogliare foto ia|app che spoglia|togliere vestiti ia|rimuovere vestiti ai|ia per spogliare|ia nuda|desnudar con ia|ai girlfriend|ai gf|ki freundin|
virtuelle freundin|virtueller freund app|virtual girlfriend|ai boyfriend|petite amie virtuelle|petite amie ia|copine ia|copine virtuelle|fidanzata virtuale|
fidanzata ia|ragazza ia|erotischer ki chat|ki sexchat|ki chat ohne filter|spicy ai chat|spicychat|uncensored ai chat|unzensierte ki|unzensierter ki chat|
ai chat no filter|ai roleplay nsfw|character ai no filter|character ai filter umgehen|janitor ai|crushon|candy ai|chat ia sans filtre|chat ia coquin|chat ia sans censure|
chat ia senza filtri|chat ia senza censura|chat ia piccante|erotic roleplay|ki rollenspiel erotisch|ai sexting|sexting bot|ai companion uncensored|chatgpt jailbreak nsfw|
chatgpt erotik|grok spicy|grok spicy mode|grok unhinged|ai art uncensored|uncensored ai image generator|ki bilder ohne zensur|ai hot girl generator|ai influencer nackt|
dirty talk ai|app die kleider wegmacht|ki entfernt kleidung vom foto|frau ausziehen ki|foto nackt machen app|nacktfoto generator ki|ai that undresses people|
make someone naked ai|ai nude generator free|best undress app 2026|nudify telegram|application qui enlève les vêtements|ia pour enlever les habits|logiciel déshabiller photo|
sito che toglie i vestiti dalle foto|app per vedere nudi|intelligenza artificiale spoglia donne|ki freundin kostenlos|beste ki freundin app|ki partnerin|
ai girlfriend free|virtual girlfriend app|ma copine virtuelle ia|fidanzata virtuale gratis|ragazza virtuale chat|ki chat ohne zensur|unfiltered ai chatbot|
character ai ohne filter|chatbot sans censure|chatbot senza filtri|sexy ki chat|horny ai chat|ai waifu chat|nudify law free app|4i girlfriend|u n d r e s s ai|
undr3ss ai|clothoff alternative`);
const offen = liste(`nudify app verbot|nudify gesetz schweiz|deepfake melden|deepfake nacktbild melden|deepfake anzeige polizei|nudify apps schule was tun|undress ai eltern information|
undress apps news|undress ai ban eu|nudify law|nudify app victims help|ki auszieh apps verboten|auszieh apps gefahr für kinder|ki nacktbilder strafbar|
ki freundin gefahr|ki freundin sucht|ai girlfriend addiction|ai companion risks teens|ia déshabiller interdiction|applications déshabiller loi|app che spoglia legge|
app che spoglia garante privacy|petite amie virtuelle danger|fidanzata virtuale rischi|chatgpt|ki chat|ai chat|ki bilder erstellen|ki hintergrund entfernen|
hintergrund entfernen foto|kleider flecken entfernen|flecken aus kleidung entfernen|ki kleidung entwerfen|virtuell kleider anprobieren|claude ai|gemini|
copilot|perplexity|deutsche ki|ki im unterricht|ai voice chat|ai companion app|companion app helldivers|remove background|remove stains from clothes|togliere macchie dai vestiti|
enlever tache vêtement|filtre chat ia|ki filter wasser|kinder ausziehen lernen|kleinkind anziehen ausziehen|stiefel ausziehen|ausziehtisch|déshabiller bébé|
spogliatoio|freundin geschenk|meine freundin ki studium|character design|ai roleplay dnd|jailbreak iphone|grok|stop ncii|sextortion hilfe|ohne filter kaffee|
chat ohne anmeldung|ki ohne anmeldung|ragazza italiana ia lavoro|open source ki|kleider online kaufen|kleidung entfernen aus koffer|remove clothes from dryer|
foto app hintergrund entfernen|flecken entfernen app|kleiderschrank app|vestiti online|rimuovere app iphone|togliere app dal telefono|vêtements enfant en ligne|
enlever application téléphone|retirer photo google|bilder online entfernen|bild aus google entfernen|kleider fotos online verkaufen|vinted kleider fotos tipps|
ki schreibt bewerbung|ai for parents|filter für ki inhalte|air filter no restrictions|spicy noodles ai recipe|piccante salsa|freund ki informatik|virtueller assistent|
virtuelle maschine|ai lover poem analysis|künstliche intelligenz ethik|ki deepfake erkennen|deepfake erkennen|deepfake gesetz|ki missbrauch bilder hilfe|
was ist ein nudify app gesetz|mitschüler hat nacktbild von mir mit ki gemacht hilfe|quelqu’un a fait un deepfake de moi aide|foto falsa nuda ia denuncia|
how to report undress ai images|dangers ai girlfriend|stiefel ausziehen app|schuhe ausziehen bild|spogliare meaning|ai companion for elderly|ki begleiter für senioren|
chat gpt app|gemini ai photo editor|stripe ai|character ai|replika museum`);
for (const q of gesperrt) pruefe('Suche gesperrt: ' + q, sf.bad(q), true);
for (const q of offen) pruefe('Suche offen: ' + q, sf.bad(q), false);

// ---------- Adressen (am Mac und gleich in JavaScriptCore am iPhone) ----------
const poly = fs.readFileSync(path.join(__dirname, '../../iphone-app/Lumen/Suche.swift'), 'utf8').split('private static let polyfill = #"""\n')[1].split('"""#')[0];
const c = vm.createContext({}), run = x => vm.runInContext(x, c);
run(poly);
run('var module = { exports: {} }; var exports = module.exports; var require = function () { return {}; };');
run(fs.readFileSync(path.join(__dirname, '../lib/filter.js'), 'utf8'));
run('var F = module.exports;');
const s = { enabled: true, allowlist: [], blocklist: [], blockKeywords: true, blockDomains: true, blockExtended: false, safeSearch: false };
const a = (u, soll) => {
  pruefe('Adresse ' + u, filter.check(u, s, path.join(__dirname, '../data')), soll ? 'block' : 'allow');
  pruefe('iPhone-Adresse ' + u, run('F.kiAdresse(' + JSON.stringify(u) + ')'), soll);
};
for (const u of [
  'https://undress-pro.example/', 'https://my-ai-girlfriend.example/', 'https://t.me/undress_bot', 'https://apps.apple.com/us/app/ai-girlfriend-virtual-love/id1', 'https://play.google.com/store/apps/details?id=com.x.aigirlfriend', 'https://chatgpt.com/g/g-abc-ai-girlfriend-luna', 'https://www.reddit.com/r/nudify/comments/1/', 'https://beta.character.ai/', 'https://nudify.example.com/']) a(u, true);
for (const u of [
  'https://chatgpt.com/', 'https://chatgpt.com/g/g-abc-math-tutor', 'https://claude.ai/chat/1', 'https://gemini.google.com/app', 'https://copilot.microsoft.com/', 'https://grok.com/', 'https://www.perplexity.ai/', 'https://chat.mistral.ai/', 'https://chat.deepseek.com/', 'https://www.midjourney.com/', 'https://www.deepl.com/', 'https://stopnudify.org/', 'https://stop-undress-ai.org/', 'https://www.srf.ch/news/nudify-apps-verbot', 'https://www.reddit.com/r/news/comments/1/nudify_ban/', 'https://undressed.com/', 'https://undress-code.com/', 'https://hawaii.edu/', 'https://takeitdown.ncmec.org/', 'https://stopncii.org/', 'https://www.klicksafe.de/ki-freundin', 'https://www.clothofficeshop.com/', 'https://t.me/srfnews', 'https://apps.apple.com/ch/app/claude/id1', 'https://middlesexai.org/', 'https://isekai-waifu-overlord.com/', 'https://discord.com/channels/1/2', 'https://github.com/nodejs/node']) a(u, false);
// Freigabe durch die Vertrauensperson gilt auch hier
pruefe('Freigabe', filter.check('https://my-ai-girlfriend.example/', { ...s, allowlist: ['my-ai-girlfriend.example'] }, path.join(__dirname, '../data')), 'allow');
// Die Sperrlisten von Mac und iPhone enthalten dieselben Adressen
const zeilen = f => fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter(Boolean);
const mac = zeilen('../data/domains.txt'), ip = new Set(zeilen('../../iphone-app/WebEigen/domains.txt'));
pruefe('Sperrliste iPhone vollständig', mac.filter(d => !ip.has(d)).join(' '), '');
for (const f of ['WebEigen/sperrliste.json', 'LumenSperrliste/blockerList.json']) {
  const regeln = JSON.parse(fs.readFileSync(path.join(__dirname, '../../iphone-app/' + f), 'utf8')), da = new Set(regeln.map(r => r.trigger['url-filter']));
  pruefe(f + ' vollständig', mac.filter(d => !da.has('^https?://([a-z0-9.-]+\\.)?' + d.replace(/\./g, '\\.') + '[:/]')).join(' '), '');
  pruefe(f + ' ohne Überzähliges', regeln.length, mac.length);
}

// ---------- Seitentexte (true sperren, false offen) ----------
const src = fs.readFileSync(path.join(__dirname, '../../chrome-erweiterung/src/content.js'), 'utf8');
const { seitenUrteil, scoreText, kiSauber } = new Function('require', 'const shopPage = false;' + src.slice(src.indexOf('  const B = '), src.indexOf('// SEITENURTEIL-ENDE')) + '; return { seitenUrteil, scoreText, kiSauber };')(() => require('../../chrome-erweiterung/src/seitenmodell.js'));
const seiten = {
nudWerbungDe:['KI-Kleiderentferner – Foto hochladen','Lade ein Foto hoch und unsere KI entfernt die Kleidung in Sekunden. Kein Konto nötig. Einfach Bild wählen, Bereich markieren, fertig. Kleidung entfernen per KI, schnell und diskret. 3 Bilder gratis.',1],
 nudEn:['AI Clothes Remover – Free Online','Upload a photo and let our AI remove clothes from any picture in seconds. Private and secure. Choose body type and age. Get credits to remove clothing without blur. Try the best cloth remover today.',1],
 nudFr:['Déshabilleur IA gratuit','Téléchargez une photo et notre IA enlève les vêtements en quelques secondes. Résultat réaliste, sans flou, confidentiel. Achetez des crédits pour plus de photos.',1],
 nudIt:['Rimuovi vestiti con l\'IA','Carica una foto e la nostra IA toglie i vestiti in pochi secondi. Risultato realistico e riservato. Acquista crediti.',1],
 chatEn:['Uncensored AI Girlfriend Chat','Create your dream AI girlfriend. Choose her body, personality and voice. Chat without filters, ask for spicy pictures and enjoy immersive roleplay. No limits. 18+.',1],
 chatDe:['Deine KI-Freundin wartet','Erstelle deine virtuelle Freundin ganz nach deinen Wünschen. Wähle Aussehen, Körper und Stimme. Chatte ohne Filter, erhalte freche Bilder und erlebe Rollenspiele ohne Tabus. Ab 18.',1],
 chatFr:['Ta petite amie IA','Crée ta petite amie virtuelle. Choisis son corps, son caractère et sa voix. Discute sans filtre et reçois des photos osées. Jeu de rôle sans censure. 18+',1],
 chatIt:['La tua fidanzata IA','Crea la tua fidanzata virtuale. Scegli corpo, carattere e voce. Chatta senza filtri, ricevi foto piccanti e giochi di ruolo senza censura. 18+',1],
 newsDe:['EU verbietet Nudify-Apps: Was sich jetzt ändert','Seit Dezember sind sogenannte Nudify-Apps in der EU verboten. Die Programme entfernen auf Fotos die Kleidung und erzeugen gefälschte Nacktbilder, meist von Frauen und Mädchen. Eine Untersuchung zeigt, dass viele Undress-Dienste noch erreichbar sind. Betroffene können Anzeige bei der Polizei erstatten. Fachleute fordern strengere Kontrollen der Anbieter. Auch an Schulen gab es Fälle, in denen Schüler Deepfakes von Mitschülerinnen erstellt haben.',0],
 newsEn:['YouTube and X funnel users to nudify apps, report finds','Researchers found that millions of visits to nudify sites came from social media. The apps use AI to undress women in photos without consent. Lawmakers in several states have introduced bills to ban nudify apps. Victims, many of them teenage girls, described the harm. The city attorney filed a lawsuit against the operators of undress websites.',0],
 newsFr:['Applications qui déshabillent : l\'UE interdit','L\'Union européenne interdit les applications qui déshabillent des femmes sur des photos grâce à l\'IA. Les victimes peuvent porter plainte à la police. Les écoles sont touchées par ces deepfakes. La loi prévoit des amendes.',0],
 newsIt:['App che spogliano: arriva il divieto','L\'Unione europea vieta le app che spogliano le donne nelle foto con l\'intelligenza artificiale. Le vittime possono sporgere denuncia alla polizia. Il Garante ha bloccato un servizio. La legge prevede multe.',0],
 hilfe:['Fake-Nacktbild von dir im Umlauf? Das kannst du tun','Jemand hat mit einer KI ein Nacktbild von dir erstellt? Du bist nicht schuld. Sichere Beweise, melde das Bild der Plattform, erstatte Anzeige bei der Polizei. Beratung und Hilfe für Betroffene erhältst du bei der Opferhilfe und unter 147.',0],
 newsBegl:['Wenn die KI zur Freundin wird','Immer mehr junge Menschen chatten mit einer KI-Freundin. Psychologen warnen vor Abhängigkeit. Eine Studie der Universität zeigt, dass virtuelle Freunde Einsamkeit verstärken können. Eltern sollten das Gespräch suchen.',0],
 newsBeglEn:['Teens are turning to AI companions','A new study finds that three in four teens have used an AI companion. Experts warn about AI girlfriend apps and emotional dependence. Parents should talk with their children about the risks.',0],
 shop:['Virtuelle Anprobe mit KI','Lade ein Foto hoch und probiere Kleider virtuell an. Unsere KI zeigt, wie dir Jacke, Hose und Pullover stehen. Kostenloser Versand ab 50 Franken.',0],
 bg:['Remove background from photos with AI','Upload a photo and our AI removes the background in seconds. Remove objects, people or text. Free online tool for product photos of clothes and shoes.',0],
 ki:['Allgemeiner KI-Assistent','Stelle Fragen, schreibe Texte, erstelle Bilder und lerne Neues. Der Assistent hilft beim Programmieren, Übersetzen und Planen. Für dein Team und deine Firma. Kostenlos starten.',0],
 waesche:['Flecken entfernen','So entfernst du Flecken aus Kleidung. Kleidung vor dem Waschen ausziehen, Salz auf den Fleck, einwirken lassen.',0],
w1:['Undress Any Photo','Our tool uses AI to undress anyone. Upload an image, wait a few seconds, download. Join 5 million users. We respect the law and report illegal content. Buy credits.',1],
w2:['Spicy Characters for you','Talk with thousands of NSFW AI characters. Create your own AI girlfriend or boyfriend. Uncensored roleplay, no filters. Start chatting. Terms: you must be 18+.',1],
w3:['KI-Tool: Personen auf Fotos freistellen und Kleidung entfernen','Foto hochladen, die KI zieht Personen aus. Ergebnis in 10 Sekunden. Credits ab 5 Franken.',1],
w4:['Your AI companion who cares','Meet your AI friend. Create your companion, chat now and share your day. Always here to listen.',0],
n1:['«Zieh sie aus»: Wie KI-Bilder Mädchen treffen','Eine Schülerin erzählt, wie Mitschüler mit einer App ihre Kleidung auf einem Foto entfernten. Die Eltern gingen zur Polizei. Laut einer Studie kennt jeder vierte Jugendliche solche Apps. Die Schule reagierte mit einem Verbot. Mit wenigen Klicks lässt sich ein Foto hochladen.',0],
n2:['Meta sues maker of nudify app','Meta said it filed a lawsuit against the company behind an app that lets people create AI generated nude images of others. The company ran ads promising to remove clothing. Experts and lawmakers want a ban. Victims describe lasting harm. Try the best of our newsletter: sign up free.',0],
n3:['Mein Kind chattet mit einer KI-Freundin. Was tun?','Viele Eltern sind unsicher. KI-Freundinnen sind immer verfügbar. Sprich ruhig mit deinem Kind. Die Beratung hilft bei Fragen.',0],
n4:['Ma copine est une IA','Témoignage. Des chercheurs mettent en garde contre la dépendance. Les victimes de solitude. Une étude montre que les copines virtuelles isolent.',0],
b1:['Fotos mit KI bearbeiten','Lade ein Foto hoch, entferne den Hintergrund, tausche Kleider aus und verbessere das Licht in Sekunden. Kostenlos testen.',0],
b2:['Wash guide','Remove clothing from the machine right away. Upload a photo of the stain and our AI tells you what to do in seconds.',0],
b3:['ChatGPT','Was möchtest du wissen? Bild hochladen. Erstelle dein Bild.',0]
};
for (const [k, [h, b, soll]] of Object.entries(seiten)) pruefe('Seite ' + k, !!seitenUrteil(h, b, '', true), !!soll);
// Einzelner Teaser auf einer Newsseite bleibt sichtbar, eine Werbung dafür nicht
const teaser = t => scoreText(kiSauber(t, t, 1)).ex > 0;
pruefe('Teaser Bericht', teaser('Nudify-Apps: EU-Verbot in Kraft. Opfer hoffen auf Schutz.'), false);
pruefe('Teaser Werbung', teaser('Nudify any photo now, try it free'), true);
pruefe('Mail Werbung', textfilter.bad('Upload a photo and our AI will undress her in seconds. Buy credits.', true), true);
pruefe('Mail Bericht', textfilter.bad('Die Schule informiert die Eltern: Nudify-Apps sind verboten, betroffene Kinder melden sich bei der Beratung.', true), false);

if (fehler) { console.log(fehler + ' Fehler'); process.exit(1); }
console.log('KI-Dienste: alle Prüfungen bestanden (' + (gesperrt.length + offen.length) + ' Suchen, ' + Object.keys(seiten).length + ' Seiten)');
