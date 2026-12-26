// «Zuerst verstehen»: Einführung ins Thema in acht kurzen Kapiteln und Tagesroutine (Seite verstehen.html, Mac, Windows, iPhone).
// Eigene Datei je Sprache (verstehen.en.js, .fr.js, .it.js) mit gleichem Aufbau; test/verstehen-test.js prüft das.
// Nur in der Ausrichtung «katholisch» (Wunsch der Person 22.12.): im Ton dezent, in der Sache direkt. Wer «christlich» oder
// «ohne Glauben» gewählt hat, behält die Seite «Warum es sich lohnt» (warum.html).
// Felder je Kapitel: bild Foto, t Titel, u Untertitel, h Inhalt (HTML), m Merksatz, f Frage, b Bibelwort [Wort, Stelle, Text],
//   hilfe/beichte Knöpfe «Anlaufstellen» und «Beichte und Begleitung», q Quellen.
// Bibel nur aus Allioli (en Douay-Rheims, fr Crampon, it Martini), Katechismus aus der amtlichen Ausgabe.
// Keine Heilungsversprechen, keine festen Tageszahlen, nie Ehe- oder Lebenspartner als Vertrauensperson.
window.LUMEN_VERSTEHEN = {
  titel: 'Zuerst verstehen', lead: 'Was dahintersteckt, was wirklich hilft und wie dein Tag dich dabei trägt.',
  vor: 'Acht kurze Kapitel, je zwei bis vier Minuten. Lies sie in deinem Tempo und in beliebiger Reihenfolge. Was du gelesen hast, merkt sich Lumen nur auf diesem Gerät.',
  hinweis: 'Diese Seite ersetzt keine Beratung. Wenn dich etwas stark belastet, findest du unter «Anlaufstellen» Menschen, die zuhören.',
  w: { beginnen: 'Beginnen', weiterlesen: 'Weiterlesen', uebersicht: 'Übersicht', kapitel: 'Kapitel {0} von {1}', weiter: 'Weiter: {0}', frage: 'Eine Frage an dich', quellen: 'Quellen zu diesem Kapitel', anlauf: 'Anlaufstellen', beichte: 'Beichte und Begleitung', min: '{0} Min.', gelesen: 'Gelesen', stand: '{0} von {1} gelesen', mehr: 'Mehr Gründe und Studien' },
  kap: [
    { bild: 'wald-waldweg', t: 'Worum es geht', u: 'Ein Anfang ohne Verurteilung', h: `
<p>Vielleicht bist du hier, weil du von Pornografie loskommen willst. Vielleicht willst du auch erst einmal verstehen, was sie mit dir macht. Beides ist ein guter Grund.</p>
<p>Pornografie zeigt Sexualität ohne Begegnung. Es gibt kein Gegenüber, das dich kennt, nichts braucht deinen Mut, und nach ein paar Minuten ist alles vorbei. Das macht sie so leicht zugänglich, und darum lässt sie viele leer zurück.</p>
<p>Sagen wir es offen: Pornografie tut niemandem gut, weder dir noch den Menschen auf den Bildern. Die Kirche nennt sie eine schwere Sünde. Gleichzeitig hört Gott nicht auf, dich zu lieben, und er gibt dich nicht auf. Beides ist wahr, und beides gehört zusammen.</p>
<p>Dass sie dich anzieht, heisst nicht, dass mit dir etwas nicht stimmt. Gott hat das sexuelle Verlangen in den Menschen gelegt, und es ist an sich etwas Gutes. Schwierig wird es, wenn es sich vom Leben löst: wenn du etwas tust, das du eigentlich nicht willst, und es allein mit dir herumträgst.</p>
<h2>Du bist damit nicht allein</h2>
<p>In einer Befragung von über 82 000 Menschen in 42 Ländern zeigten je nach Messweise 3 bis 17 von 100 Anzeichen, dass sie ihren Konsum nicht mehr gut im Griff haben. Es betrifft Männer häufiger, aber auch Frauen. Von den stark Betroffenen hatte höchstens jeder Zehnte je eine Behandlung gesucht.</p>
<h2>Nicht gegen Pornografie, sondern für die Freiheit</h2>
<p>Vielleicht hat sich bisher alles um das gedreht, was weg soll. Weg mit den Bildern, weg mit der Versuchung, weg mit diesem Teil deines Lebens. Das ist so verständlich. Und doch macht es auf die Dauer müde und traurig, denn irgendwann weiss man kaum noch, wofür man das alles auf sich nimmt.</p>
<p>Dabei steckt so viel mehr in dir als dieser Kampf. Vielleicht erinnerst du dich an eine Zeit, in der du jemandem in die Augen geschaut hast, und nichts stand dazwischen. Dieser Mensch wartet darauf, wieder atmen zu dürfen. Für ihn lohnt es sich zu kämpfen. Für dich lohnt es sich.</p>
<p>Man kann denselben Kampf in zwei Richtungen führen. Von aussen sieht beides gleich aus: Du sagst Nein. In dir drin ist es aber etwas ganz anderes.</p>
<div class="zweiwege"><div><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 10 10 38M10 18v20h20"/></svg><h3>Gegen Pornografie</h3><p>Du schaust auf das, was du loswerden willst, und hast es gerade darum ständig vor Augen.</p><p>Du fragst dich: «Wie lange halte ich das noch aus?»</p><p>Wenn du fällst, scheint alles verloren.</p></div><div><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38 38 10M18 10h20v20"/></svg><h3>Für die Freiheit</h3><p>Du schaust auf das, was du werden willst, und das andere verliert nach und nach an Gewicht.</p><p>Du fragst dich: «Was bringt mich heute einen Schritt näher?»</p><p>Wenn du fällst, ist dein Ziel immer noch da. Du stehst auf und gehst weiter.</p></div></div>
<p class="satz">Wohin du schaust, dorthin gehst du.</p>
<p>Kraft kosten beide Richtungen, und kämpfen musst du in beiden. Doch nur eine führt dich dorthin, wo du wirklich sein möchtest.</p>
<h2>Und wie fühlt sie sich an, diese Freiheit?</h2>
<p>Sie kommt selten mit einem grossen Knall. Jemand nimmt dein Handy in die Hand, und dir bleibt nicht mehr das Herz stehen. Du lachst, und es ist wieder dein ganzes Lachen.</p>
<p>Und eines Tages sitzt dir vielleicht ein Mensch gegenüber, den du von Herzen liebst. Du kannst dich ganz verschenken, weil du dir selbst wieder gehörst. Oder Gott ruft dich auf einen anderen Weg, und du kannst ihm mit ungeteiltem Herzen antworten: Hier bin ich.</p>`,
      m: 'Du musst dich nicht zuerst schämen, um etwas zu ändern. Es reicht, ehrlich hinzuschauen.',
      f: 'Was hat dich dazu gebracht, gerade jetzt etwas ändern zu wollen?',
      b: ['Wenn euch also der Sohn frei macht, so werdet ihr wahrhaft frei sein.', 'Joh 8,36', 'Du bist ein geliebtes Kind Gottes. Das steht fest, bevor du irgendetwas geschafft hast. Darum geht es auf diesem Weg um mehr als Verzicht. Es geht um die Freiheit zu lieben.'],
      q: ['Bőthe u. a. (2024), Addiction: 82 243 Personen, 42 Länder; 3,2 bis 16,6 % je nach Messung; 4 bis 10 % der Betroffenen hatten je eine Behandlung gesucht.'] },
    { bild: 'meer-brandung', t: 'Was im Kopf passiert', u: 'Warum Wollen allein oft nicht reicht', h: `
<p>Dein Gehirn merkt sich, was schnell Erleichterung bringt. Dazu speichert es auch das Drumherum: die Uhrzeit, das Zimmer, das Gerät, das Gefühl. Später genügt eines davon, und der Drang ist da, noch bevor du etwas entschieden hast.</p>
<h2>Wollen ist nicht dasselbe wie Mögen</h2>
<p>In einer Studie mit Männern, die wegen ihres Konsums Hilfe suchten, reagierte das Belohnungssystem stärker auf die <em>Ankündigung</em> solcher Bilder als bei anderen Männern. Bei den Bildern selbst gab es keinen Unterschied. Der Drang verspricht also oft mehr, als er hält. Viele kennen das: Es zieht stark, und danach bleibt wenig.</p>
<h2>Die gute Nachricht</h2>
<p>Was gelernt ist, kann schwächer werden. Jedes Mal, wenn du den Auslöser erlebst und etwas anderes tust, übt dein Gehirn einen neuen Weg. Das braucht Wochen und Monate, keine Tage.</p>
<div class="welle"></div>
<p>Und der Drang selbst ist wie eine Welle: Er steigt, wird stark und geht wieder zurück, auch wenn du nicht nachgibst.</p>`,
      m: 'Der Drang ist ein eingeübtes Signal. Er ist kein Befehl, und er sagt nichts darüber, wer du bist.',
      f: 'Welche Uhrzeit, welcher Ort oder welches Gefühl geht dem Drang bei dir oft voraus?',
      q: ['Gola u. a. (2017), Neuropsychopharmacology: 28 Männer in Behandlung, 24 ohne Problem. Kleine Studie, nur Männer; sie zeigt keine Ursache.', 'Lally u. a. (2010), European Journal of Social Psychology: Neue Gewohnheiten wurden im Mittel nach 66 Tagen selbstverständlich, mit grossen Unterschieden.', 'Bowen & Marlatt (2009), Psychology of Addictive Behaviors: Die «Welle» wurde beim Rauchen untersucht, nicht bei Pornografie.'] },
    { bild: 'berge-nebelmeer', t: 'Ist das eine Sucht?', u: 'Was man weiss und was offen ist', hilfe: true, h: `
<p>Die ehrliche Antwort: Fachleute sind sich nicht einig.</p>
<p>Die Weltgesundheitsorganisation kennt die «zwanghafte sexuelle Verhaltensstörung». Damit ist gemeint, dass jemand seine Impulse über längere Zeit, etwa sechs Monate oder mehr, nicht mehr steuern kann und stark darunter leidet oder im Alltag beeinträchtigt ist. Sie zählt zu den Störungen der Impulskontrolle, nicht zu den Süchten. Ob im Gehirn dasselbe geschieht wie bei einer Sucht, gilt als noch nicht geklärt.</p>
<h2>Auch das Gewissen spielt mit</h2>
<p>Wer etwas tut, das er selbst für falsch hält, leidet mehr darunter, auch wenn es selten vorkommt. Das ist gut belegt. Es heisst nicht, dass dein Gewissen sich irrt. Aber Schuldgefühle allein bedeuten noch keine Krankheit. Du darfst etwas ändern wollen, weil es nicht zu dem passt, wie du leben möchtest. Eine Diagnose brauchst du dafür nicht.</p>
<h2>Diese Zeichen solltest du ernst nehmen</h2>
<ul><li>Du nimmst dir oft vor aufzuhören, und es gelingt dir nicht.</li><li>Es braucht immer mehr Zeit oder immer stärkere Inhalte.</li><li>Schlaf, Arbeit, Ausbildung oder Beziehungen leiden.</li><li>Du brauchst es, um Gefühle auszuhalten.</li></ul>
<p>Wenn du dich hier über Monate wiedererkennst, sprich mit einer Fachperson. Lumen kann keine Diagnose stellen.</p>`,
      m: 'Du brauchst kein Etikett, um anzufangen. Und wenn du allein nicht weiterkommst, ist Hilfe holen ein kluger Schritt.',
      f: 'Welches der vier Zeichen kennst du von dir, und seit wann?',
      q: ['Kraus u. a. (2018), World Psychiatry: Einordnung der Störung in der ICD-11 der Weltgesundheitsorganisation.', 'Grubbs u. a. (2019), Archives of Sexual Behavior: Der Widerspruch zu den eigenen Werten hing stärker mit empfundenen Problemen zusammen als die Häufigkeit.'] },
    { bild: 'himmel-baum-am-weg-bei-sonnenaufgang', t: 'Was es mit dem Leben macht', u: 'Beziehungen, Blick, Zeit, Selbstachtung', h: `
<p>Nicht jeder erlebt dasselbe, und vieles lässt sich nur schwer beweisen. Diese fünf Bereiche nennen Betroffene oft:</p>
<ul><li><b>Zeit und Schlaf.</b> Aus fünf Minuten wird eine Stunde, oft in der Nacht. Am nächsten Tag fehlt die Kraft.</li><li><b>Der Blick auf andere.</b> Wer Menschen lange als Bilder betrachtet, sieht sie leichter auch im Alltag so. Viele leiden genau darunter.</li><li><b>Beziehungen.</b> Oft verletzt nicht nur der Konsum, sondern auch das Verstecken.</li><li><b>Selbstachtung.</b> Scham führt dazu, dass man sich zurückzieht. Das Alleinsein kann den nächsten Drang stärker machen.</li><li><b>Der Weg mit Gott.</b> Viele beten nach einem Fall nicht mehr, weil sie sich schämen. Dabei wartet Gott gerade dann auf dich.</li></ul>
<h2>Was die Forschung dazu sagt</h2>
<p>50 Studien zusammen zeigen: Männer, die mehr Pornografie schauen, sind im Schnitt etwas weniger zufrieden mit ihrer Beziehung und Sexualität. Bei Frauen zeigte sich dieser Zusammenhang nicht. Was Ursache ist und was Folge, bleibt offen. Es kann in beide Richtungen gehen.</p>
<h2>Und die Menschen auf den Bildern?</h2>
<p>Hinter jedem Bild steht ein Mensch mit einer Geschichte. Von aussen siehst du nicht, ob jemand frei zugestimmt hat oder unter Druck stand. Jeder von ihnen ist nach Gottes Bild geschaffen, genau wie du.</p>`,
      m: 'Du hörst nicht nur mit etwas auf. Du kannst Zeit, Schlaf, einen freieren Blick und ehrlichere Nähe gewinnen.',
      f: 'Was davon möchtest du als Erstes zurückgewinnen?',
      q: ['Wright u. a. (2017), Human Communication Research: Auswertung von 50 Studien mit rund 50 000 Personen.', 'Die fünf Bereiche beruhen auf Erfahrungsberichten, nicht auf einer einzelnen Studie.'] },
    { bild: 'wasser-morgennebel', t: 'Warum gerade dann?', u: 'Der Kreislauf hinter dem Drang', h: `
<p>Der Drang wirkt oft wie aus dem Nichts. Meistens hat er aber eine Vorgeschichte, und die gleicht sich von Mal zu Mal:</p>
<ol class="kreis"><li>Leere, Stress oder Müdigkeit</li><li>Allein mit dem Handy</li><li>«Nur kurz schauen»</li><li>Nachgeben</li><li>Scham und Rückzug</li></ol>
<p>Die Scham am Ende macht einsam und müde. Damit beginnt der Kreis von vorne.</p>
<h2>Oft geht es gar nicht um Sexualität</h2>
<p>Bei problematischem Konsum spielen neben Lust auch Stress, Langeweile und der Wunsch mit, unangenehme Gefühle nicht zu spüren. Dann ist der Drang ein schlechter Übersetzer. Er sagt «Bilder» und meint Ruhe, Trost, Nähe oder Schlaf.</p>
<p>Halte darum kurz inne und frag dich: Bin ich hungrig? Verärgert? Allein? Müde? Auf jede dieser Fragen gibt es eine bessere Antwort als den Bildschirm.</p>
<h2>Am Anfang ist es am leichtesten</h2>
<p>Bei «nur kurz schauen» braucht es schon viel Kraft. Ganz am Anfang reicht ein kleiner Schritt: das Handy weglegen, hinausgehen, jemanden anrufen. Genau hier hilft dir eine gute Tagesroutine.</p>`,
      m: 'Frag nicht nur: «Wie widerstehe ich?» Frag auch: «Was brauche ich gerade wirklich?»',
      f: 'Was fehlt dir meistens, kurz bevor der Drang kommt?',
      q: ['Bőthe u. a. (2021), Journal of Sex Research: Beweggründe in drei Stichproben mit zusammen über 2600 Personen; die Zusammenhänge waren schwach bis mittel.', 'Der Kreislauf ist ein vereinfachtes Modell aus der Rückfallvorbeugung.'] },
    { bild: 'wasser-alter-steg-am-fluss', t: 'Was wirklich hilft', u: 'Und was du dir sparen kannst', hilfe: true, beichte: true, h: `
<ul><li><b>Hürden einbauen.</b> Ein Filter löst nicht alles. Er verschafft dir aber die Sekunden, in denen du dich anders entscheiden kannst.</li><li><b>Vorher entscheiden.</b> «Wenn ich abends allein bin und unruhig werde, dann rufe ich jemanden an.» Solche Pläne wirken deutlich besser als gute Vorsätze.</li><li><b>Einem Menschen davon erzählen.</b> Am besten jemandem, der verschwiegen ist und zu dir hält: einem Freund oder einer Freundin des gleichen Geschlechts, einem Mentor, einem Seelsorger. Deinen Ehepartner, deinen festen Freund oder deine feste Freundin solltest du nicht zur Vertrauensperson machen.</li><li><b>Die Lücke füllen.</b> Wer nur etwas weglässt, behält ein Loch zurück. Bewegung, Freunde, eine Aufgabe und gute Müdigkeit füllen es.</li><li><b>Beten und beichten.</b> Ein kurzes Gebet am Morgen und am Abend genügt für den Anfang. Und wenn du fällst, geh bald zur Beichte. Dort darfst du wirklich neu anfangen.</li><li><b>Fachliche Begleitung.</b> Eine Auswertung von 20 Studien fand, dass Verhaltenstherapie und verwandte Verfahren den Konsum deutlich verringern können. Viele dieser Studien haben allerdings Schwächen.</li></ul>
<h2>Was dich eher bremst</h2>
<ul><li><b>Sich fertigmachen.</b> Härte gegen dich selbst führt eher zurück in den Kreislauf.</li><li><b>«Jetzt ist es auch egal.»</b> Ein Fall ist ein Moment. Gib deswegen nicht den ganzen Weg auf.</li><li><b>Wundermeldungen.</b> Feste Tageszahlen, nach denen das Gehirn «neu gestartet» ist, sind nicht belegt.</li></ul>
<h2>Womit du rechnen darfst</h2>
<p>Die ersten Tage verlaufen sehr verschieden. In einer Studie zeigten sich in der ersten Woche ohne Pornografie im Durchschnitt keine Entzugszeichen. Wer vorher täglich geschaut und schon Mühe damit hatte, spürte eher ein starkes Verlangen. Beides ist kein Urteil über dich.</p>`,
      m: 'Freiheit wächst aus Gnade und aus kleinen Schritten: Hürden, Pläne, Menschen und ein Alltag, der dich trägt.',
      f: 'Wem könntest du davon erzählen? Ein Name genügt.',
      b: ['… wandelt euch um durch die Erneuerung eures Geistes …', 'Röm 12,2', 'Beten nimmt dir den Kampf nicht ab, aber du führst ihn nicht mehr allein. Fang klein an: ein ehrlicher Satz am Morgen und einer am Abend.'],
      q: ['Gollwitzer & Sheeran (2006), Advances in Experimental Social Psychology: Wenn-Dann-Pläne, 94 Untersuchungen.', 'Journal of Behavioral Addictions (2025), 14(2), 630–643: Psychotherapie bei problematischem Konsum, 20 Studien, 2021 Personen, hohes Verzerrungsrisiko.', 'Fernandez u. a. (2023), Archives of Sexual Behavior: 176 Studierende, sieben Tage. Viele hielten die Woche nicht ganz durch.', 'Marlatt & Gordon (1985), Relapse Prevention; Breines & Chen (2012), Personality and Social Psychology Bulletin: Umgang mit Rückschlägen.'] },
    { bild: 'verlorener-sohn', lage: 'center 22%', min: 4, t: 'Jeder kann frei werden', u: 'Warum es Hoffnung gibt, auch für dich', beichte: true, h: `
<p>Jeder kann frei werden. Auch nach vielen Jahren, auch nach vielen Rückfällen. Das heisst nicht: sofort, ohne Kampf oder ohne Hilfe. Aber keine Gewohnheit hat das letzte Wort über dich. Die Kirche sagt das nicht leichthin. Sie vertraut darauf, dass Christus Menschen frei macht.</p>
<h2>Dein Leib ist ein Geschenk</h2>
<p>Nach katholischem Glauben ist der Leib kein Feind und Sexualität nichts Schmutziges. Gott hat beides gut geschaffen, für die Liebe. Paulus schreibt:</p>
<blockquote>Oder wisset ihr nicht, dass eure Glieder ein Tempel des Heiligen Geistes sind, der in euch ist, den ihr von Gott habt …?<cite>1 Kor 6,19</cite></blockquote>
<p>Darum nennt der Katechismus Pornografie eine schwere Verfehlung. Sie verletzt die Würde aller: der Menschen, die gezeigt werden, derer, die daran verdienen, und derer, die zuschauen. Also auch deine. Die Kirche sagt Nein dazu, weil sie Ja sagt zu dir.</p>
<h2>Keuschheit heisst Freiheit</h2>
<p>Viele hören bei diesem Wort nur ein Verbot. Gemeint ist etwas Grosses: Leib, Herz und Wille finden zusammen, und du kannst lieben, ohne jemanden zu benutzen. Das gilt für Ledige, Verheiratete und Gottgeweihte, für jeden auf seine Weise.</p>
<blockquote>Die Keuschheit schliesst eine Schulung in der Selbstbeherrschung ein, die eine Erziehung zur menschlichen Freiheit ist.<cite>Katechismus, Nr. 2339</cite></blockquote>
<h2>Es darf langsam wachsen</h2>
<p>Der Katechismus ist hier erstaunlich nüchtern. Selbstbeherrschung nennt er eine Aufgabe, die das ganze Leben dauert. Er spricht von einem Wachstum in Stufen, auf denen man unvollkommen ist und auch fällt. Und er weiss, dass Gewohnheiten die Verantwortung mindern können. Wie schwer ein Fall wiegt, musst du darum nicht allein beurteilen. Sprich mit deinem Beichtvater darüber.</p>
<h2>Du musst es nicht allein schaffen</h2>
<blockquote>Es genügt dir meine Gnade; denn die Kraft kommt in der Schwachheit zur Vollendung.<cite>2 Kor 12,9</cite></blockquote>
<p>Reinheit ist eine Aufgabe und zugleich ein Geschenk. Die Gnade ersetzt deine Schritte nicht, sie trägt sie. Ein guter Plan, ein treuer Freund oder eine Therapie stehen ihr nicht im Weg. Gott wirkt auch durch sie.</p>
<h2>Beichte und Eucharistie</h2>
<p>In der Beichte vergibt dir Christus wirklich, jedes Mal, wenn du bereust und neu anfangen willst. Warte nach einem Fall nicht, bis du dich besser fühlst. Geh bald. Ein fester Beichtvater kennt deinen Weg und kann dich begleiten.</p>
<p>In der Eucharistie schenkt sich Christus dir selbst. Sie stärkt die Liebe und hilft dir, treu zu bleiben. Wer sich einer schweren Sünde bewusst ist, geht vorher zur Beichte.</p>
<h2>Fallen und aufstehen</h2>
<blockquote>Denn siebenmal fällt der Gerechte und steht wieder auf.<cite>Spr 24,16</cite></blockquote>
<p>Der heilige Augustinus war lange an seine Gewohnheiten gebunden. Als junger Mann betete er: «Gib mir Keuschheit und Enthaltsamkeit, aber noch nicht jetzt.» Er wollte frei sein und hatte Angst davor. Gott liess ihn nicht los, und aus ihm wurde einer der grossen Lehrer der Kirche.</p>`,
      m: 'Jeder kann frei werden. Auch du. Und du darfst heute wieder anfangen.',
      f: 'Was würdest du heute tun, wenn du wirklich glaubst, dass du frei werden kannst?',
      q: ['Bibel nach Allioli: 1 Kor 6,19; 2 Kor 12,9; Spr 24,16.', 'Katechismus der Katholischen Kirche: Nr. 2337 und 2339 (Keuschheit), 2342, 2343 und 2345 (Weg und Gnade), 2354 (Pornografie), 1735 (Verantwortung), 1385, 1394 und 1395 (Eucharistie), 1468 (Beichte).', 'Augustinus, Bekenntnisse, 8. Buch, Kapitel 5 und 7.', 'Dieses Kapitel ist eine Ermutigung aus dem Glauben. Es verspricht keine Heilung zu einem bestimmten Zeitpunkt.'] }
  ],
  tag: { bild: 'himmel-sonnenaufgang', min: 3, t: 'Dein Tag', u: 'Eine Routine, die dich trägt',
    p: ['Der Kampf am Abend entscheidet sich oft schon vorher. Eine gute Routine nimmt dir viele kleine Entscheidungen ab, gerade dann, wenn du müde bist.', '<b>Wähle höchstens drei Schritte.</b> Wer alles auf einmal ändern will, hört oft bald wieder auf.'],
    zeiten: [
      { n: 'Morgen', x: 'Der erste Griff gibt dem Tag die Richtung. Wer im Bett zu scrollen beginnt, lässt andere entscheiden, womit der Kopf sich füllt.', s: ['Das Handy bleibt liegen, bis ich angezogen bin', 'Zwei Minuten Morgengebet, bevor ich etwas anderes tue', 'Vorausschauen: Wann wird es heute eng?'] },
      { n: 'Tagsüber', x: 'Ein erfüllter Tag schützt, ein überfüllter nicht. Pausen und Bewegung bauen Druck ab, bevor er sich am Abend meldet.', s: ['Zehn Minuten zügig gehen, am besten draussen', 'In Ruhe essen, ohne Bildschirm', 'Heute mit einem Menschen wirklich reden'] },
      { n: 'Heimkommen', x: 'Dieser Übergang wird oft unterschätzt. Die Anspannung fällt ab, niemand schaut zu, und die Hand greift zum Handy.', s: ['Das Handy bekommt einen festen Platz im Gang', 'Zuerst umziehen, etwas trinken, durchatmen', 'Etwas mit den Händen tun: kochen, aufräumen, musizieren'] },
      { n: 'Abend', x: 'Müde und allein: Für viele ist das die schwerste Zeit. Darum entscheidest du jetzt schon, wie der Abend aussieht, und nicht erst um elf Uhr.', s: ['Ab einer festen Uhrzeit keine Bildschirme mehr', 'Zwei Minuten Rückblick im Tagebuch und ein kurzes Gebet', 'Buch, Gespräch oder Spiel statt Serie'] },
      { n: 'Nacht', x: 'Genug Schlaf hilft dir, Impulse zu bremsen. In einer kleinen Studie schliefen Studierende rascher ein und etwas länger, wenn sie das Handy eine halbe Stunde vor dem Schlafen weglegten.', s: ['Das Handy lädt ausserhalb des Schlafzimmers', 'Jeden Tag etwa zur gleichen Zeit ins Bett', 'Wenn ich wach liege: aufstehen, Licht an, etwas lesen'] }
    ],
    andersT: 'Wenn der Tag anders ist',
    anders: ['<b>Schichtarbeit:</b> Nicht die Uhrzeit zählt, sondern die Reihenfolge: heimkommen, herunterfahren, Handy weg, schlafen.', '<b>Wochenende und Ferien:</b> Ohne Plan wird die Zeit lang. Nimm dir für jeden freien Tag etwas vor, am besten mit jemandem.', '<b>Allein zu Hause oder auf Reisen:</b> Sag deiner Vertrauensperson vorher Bescheid und macht einen kurzen Anruf ab.', '<b>Wenn es nicht klappt:</b> Ein ausgelassener Tag macht wenig aus. Nimm am nächsten Tag einfach den kleinsten Schritt wieder auf.'],
    q: ['He u. a. (2020), PLoS ONE: 38 Studierende, vier Wochen; rund 12 Minuten rascher eingeschlafen, 18 Minuten länger geschlafen. Kleine Pilotstudie.', 'Lally u. a. (2010), European Journal of Social Psychology: Ein einzelner ausgelassener Tag änderte kaum etwas.', 'Wood & Neal (2007), Psychological Review: Gewohnheiten hängen an Orten und Situationen.'],
    meine: 'Meine Schritte ({0} von 3)', leer: 'Noch nichts gewählt. Tippe an, was zu dir passt.', uebernehmen: 'In meinen Plan übernehmen', gespeichert: 'Gespeichert. Du findest deine Schritte unter «Kurse» in «Mein Plan für schwere Momente».', fehler: 'Das hat nicht geklappt. Versuch es bitte noch einmal.', kurse: 'Weiter zu «90 Tage Freiheit»' }
};
