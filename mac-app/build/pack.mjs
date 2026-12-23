import { packager } from '@electron/packager';
import { flipFuses, FuseVersion, FuseV1Options } from '@electron/fuses';
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.LUMEN_OUT || path.join(APP, 'out');
const VERSION = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).version;
// Was macOS beim Fragen nach Kontakten und Kalender zeigt (Hilfsprogramm «Lumen Daten Helper», native/daten), in allen vier Sprachen
const zugriff = (kontakte, kalender) => ({ NSContactsUsageDescription: kontakte, NSCalendarsUsageDescription: kalender, NSCalendarsFullAccessUsageDescription: kalender });
const ZUGRIFF = {
  de: zugriff('Wenn du die Kontakte verknüpfst, gleicht Lumen sie mit den Kontakten auf deinem Mac ab. Lumen schickt sie an keinen fremden Dienst.', 'Lumen zeigt deine Termine im Lumen-Kalender an und trägt neue Termine dort ein, wenn du das möchtest. Lumen schickt sie an keinen fremden Dienst.'),
  en: zugriff('If you link your contacts, Lumen syncs them with the contacts on your Mac. Lumen doesn’t send them to any outside service.', 'Lumen shows your appointments in the Lumen calendar and adds new ones if you want. Lumen doesn’t send them to any outside service.'),
  fr: zugriff('Si tu relies tes contacts, Lumen les synchronise avec les contacts de ton Mac. Lumen ne les envoie à aucun service externe.', 'Lumen affiche tes rendez-vous dans le calendrier de Lumen et y ajoute de nouveaux rendez-vous si tu le souhaites. Lumen ne les envoie à aucun service externe.'),
  it: zugriff('Se colleghi i contatti, Lumen li sincronizza con i contatti del tuo Mac. Lumen non li invia a nessun servizio esterno.', 'Lumen mostra i tuoi appuntamenti nel calendario di Lumen e ne aggiunge di nuovi, se lo desideri. Lumen non li invia a nessun servizio esterno.')
};
for (const arch of ['arm64','x64']) {
  const out = await packager({ dir: APP, out: OUT, platform: 'darwin', arch, overwrite: true, asar: false,
    name: 'Lumen', appBundleId: 'ch.lumen.app', appVersion: VERSION, appCategoryType: 'public.app-category.utilities',
    icon: path.join(APP, 'build', 'Lumen.icns'), prune: true,
    ignore: [/^\/\.npmrc$/, /^\/build($|\/)/, /^\/node_modules($|\/)/, /^\/out($|\/)/, ...(arch === 'x64' ? [/^\/ki-motor($|\/)/] : [])], electronVersion: '45.8.2', // ki-motor (KI-Hilfe) nur mit Apple-Chip;     // Damit macOS Lumen in der Liste "Standard-Webbrowser" anzeigt
    extendInfo: { NSCameraUsageDescription: 'Lumen braucht die Kamera nur für Videotreffen in Zoom und Messengern, die du in Lumen öffnest, und zum Lesen von QR-Codes. Die Bilder bleiben auf deinem Mac.', NSMicrophoneUsageDescription: 'Lumen braucht das Mikrofon für Videotreffen und Anrufe in Zoom und Messengern, die du in Lumen öffnest, zum Diktieren und für den Sprachassistenten «Hey Lumen». Die Spracherkennung läuft auf deinem Mac, deine Stimme wird nicht gesendet.', NSAppleEventsUsageDescription: 'Lumen öffnet einen Termin in der Kalender-App, wenn du das möchtest. Alles bleibt auf deinem Mac.', ...ZUGRIFF.de, NSLocationUsageDescription: 'Lumen zeigt das Wetter und die Karte für deinen Standort an. Der Standort bleibt auf deinem Mac.', NSLocationWhenInUseUsageDescription: 'Lumen zeigt das Wetter und die Karte für deinen Standort an. Der Standort bleibt auf deinem Mac.', CFBundleURLTypes: [{ CFBundleURLName: 'Web-Adresse', CFBundleTypeRole: 'Viewer', CFBundleURLSchemes: ['http', 'https'] }], CFBundleDocumentTypes: [{ CFBundleTypeName: 'HTML-Dokument', CFBundleTypeRole: 'Viewer', LSHandlerRank: 'Alternate', LSItemContentTypes: ['public.html', 'public.xhtml'] }] } });
  // Sicherheit: Lumen lässt sich nicht über NODE_OPTIONS oder --inspect von aussen steuern.
  // «Als Node laufen» bleibt an, weil der Wächter (root) so gestartet wird.
  for (const dir of out) {
    for (const [sprache, texte] of Object.entries(ZUGRIFF)) {
      const lproj = path.join(dir, 'Lumen.app', 'Contents', 'Resources', sprache + '.lproj'); fs.mkdirSync(lproj, { recursive: true });
      fs.writeFileSync(path.join(lproj, 'InfoPlist.strings'), Object.entries(texte).map(([k, v]) => `"${k}" = ${JSON.stringify(v)};\n`).join(''));
    }
    await flipFuses(path.join(dir, 'Lumen.app'), {
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false
    });
  }
  console.log(out);
}
