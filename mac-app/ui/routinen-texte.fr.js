// « Mes routines » : version française de routinen-texte.js (même structure, voir là-bas).
window.LUMEN_ROUTINEN = {
  w: {
    titel: 'Mes routines', lead: 'Une routine donne une direction à ta matinée et te porte le soir, quand tu es fatigué. Tu as déjà décidé avant.',
    womit: 'Par quoi commences-tu ?', eine: 'Une seule suffit pour commencer.',
    noch: 'Encore une ?', nochText: 'Laisse à la première quelques semaines pour prendre racine. Tu peux en ajouter une autre à tout moment.',
    ruht: 'En pause. Lumen ne t’affiche rien à ce sujet et n’envoie aucune notification.', aendern: 'Modifier', kleinstes: 'Aujourd’hui, juste le plus petit pas', alle: 'Toutes les étapes, finalement',
    mitteilungen: 'Notifications et horaires', hilft: 'Pourquoi cela aide', warum: 'Pourquoi les routines comptent tant pour nous', zurueck: 'Retour',
    beispiele: 'Des exemples à reprendre', beispieleText: 'Touche un exemple et change ce qui ne te convient pas.',
    beginnt: 'Par quoi commence-t-elle ?', beginntText: 'Quelque chose que tu fais de toute façon chaque jour. C’est là que tu accroches ta routine.', eigenerMoment: 'Ou un moment à toi', nehmen: 'Reprendre',
    dann: 'Et ensuite ?', dannText: 'Choisis une à trois étapes, dans l’ordre que tu veux.', voll: 'Trois suffisent. Touche une étape pour l’enlever.', ersterSchritt: 'Ta première étape apparaîtra ici',
    eigener: 'Ou une idée à toi', dazu: 'Ajouter', schwer: 'Et les jours difficiles ?', schwerText: 'Alors cette seule étape suffit. Ainsi, tu ne perds pas le fil.',
    beginnen: 'Je commence ainsi', sichern: 'Enregistrer', weg: 'Supprimer cette routine'
  },
  zeiten: {
    morgen: { n: 'Matin', w: 'Le premier geste donne la direction de la journée.', fertig: 'C’est fait. La journée peut commencer.', passt: 'Te correspond : le matin a souvent été difficile pour toi.',
      a: ['Après le lever', 'Après m’être brossé les dents', 'Après le premier café'],
      s: [{ t: 'Boire un verre d’eau', w: 'Facile à faire, même à moitié endormi.' }, { t: 'Une courte prière du matin', w: 'Avant le téléphone, deux minutes suffisent.', ohne: ['Deux minutes de silence', 'Avant le téléphone, à la fenêtre ouverte.'] }, { t: 'Sortir dix minutes', w: 'La lumière et le mouvement réveillent.' }, { t: 'Faire mon lit', w: 'Une chose est déjà faite.' }, { t: 'Prévoir : quand la journée sera-t-elle difficile ?', w: 'Alors le moment difficile te surprend moins.' }],
      bsp: [['Peu de temps', [0, 1]], ['En mouvement', [3, 2, 4]]],
      t: 'Le matin donne la direction', x: 'Si tu commences à faire défiler ton écran au lit, tu laisses d’autres décider de ce qui remplit ta tête. Dix minutes sans écran suffisent, et la journée commence avec toi. Selon des études, les nouvelles habitudes s’installent aussi mieux le matin.',
      zb: 'Par exemple : se lever, boire de l’eau, prier un instant, sortir.', zbOhne: 'Par exemple : se lever, boire de l’eau, rester un instant en silence, sortir.' },
    heim: { n: 'Retour à la maison', w: 'La tension retombe, et la main cherche le téléphone.', fertig: 'C’est fait. Maintenant, tu es vraiment là.', passt: 'Te correspond : ce moment a souvent été difficile pour toi.',
      a: ['Quand la porte est fermée', 'Après avoir enlevé mes chaussures', 'Après avoir changé d’habits'],
      s: [{ t: 'Poser le téléphone à sa place dans l’entrée', w: 'Ce qui n’est pas dans la main attire moins.' }, { t: 'Me changer et boire quelque chose', w: 'La journée de travail est finie.' }, { t: 'Faire quelque chose de mes mains', w: 'Cuisiner, ranger ou jouer de la musique remplit l’heure vide.' }, { t: 'Parler avec quelqu’un', w: 'Un appel suffit.' }],
      bsp: [['Personne d’autre à la maison', [0, 2, 3]], ['Longue journée de travail', [0, 1]]],
      t: 'On sous-estime le retour à la maison', x: 'La porte se ferme, la tension retombe, et personne ne regarde. C’est exactement là que la main cherche le téléphone. Un enchaînement fixe te ramène vraiment chez toi avant que l’heure vide ne commence.',
      zb: 'Par exemple : poser le téléphone à sa place, se changer, boire quelque chose, cuisiner.', zbOhne: 'Par exemple : poser le téléphone à sa place, se changer, boire quelque chose, cuisiner.' },
    abend: { n: 'Soir', w: 'Quand on est seul et fatigué, c’est souvent le plus dur.', fertig: 'C’est fait. Dors bien.', passt: 'Te correspond : le soir a souvent été difficile pour toi.',
      a: ['Après la vaisselle', 'Après m’être brossé les dents', 'Après les informations'],
      s: [{ t: 'Charger le téléphone dans l’entrée', w: 'Ainsi, il n’est pas à côté de toi la nuit.' }, { t: 'Deux phrases dans le journal', w: 'Qu’est-ce qui a été bon, qu’est-ce qui a été dur ?' }, { t: 'Une courte prière du soir', w: 'Remettre la journée en de bonnes mains.', ohne: ['Une minute de silence', 'Laisser la journée derrière soi, en paix.'] }, { t: 'Préparer mes habits pour demain', w: 'Le matin commence plus facilement.' }, { t: 'Lire quelques pages', w: 'Un livre s’arrête de lui-même, un fil d’actualité non.' }],
      bsp: [['M’endormir au calme', [0, 2, 4]], ['Bien finir la journée', [0, 1, 3]]],
      t: 'Le soir protège la nuit', x: 'Tu es fatigué, peut-être seul, et pour beaucoup, c’est le moment le plus difficile. C’est pourquoi tu n’attends pas onze heures pour décider. Ce qui t’attire la nuit est alors déjà dans l’entrée.',
      zb: 'Par exemple : charger le téléphone dans l’entrée, écrire deux phrases, prier, éteindre la lumière.', zbOhne: 'Par exemple : charger le téléphone dans l’entrée, écrire deux phrases, une minute de silence, éteindre la lumière.' }
  },
  gruende: [
    { t: 'Le combat devient plus facile', x: 'Tu dois quand même te battre, mais tu n’as pas à décider de nouveau chaque jour.', glaube: ['Tu ne décides qu’une fois', 'Ensuite, tu n’as plus à te demander chaque jour par quoi commencer.'] },
    { t: 'Ta tête apprend avec toi', x: 'Ce que tu fais souvent au même endroit finit par se faire presque tout seul. Le bien aussi.' },
    { t: 'Un petit pas suffit', x: 'Trois étapes sont assez. Un jour manqué ne te fait guère reculer.' }
  ],
  warum: {
    muede: ['Du matin au soir, ta routine te porte', 'Ce qui commence bien le matin t’aide souvent toute la journée. Tu débutes par une chose que tu as choisie toi-même, avant les messages et les demandes des autres.', 'Le soir aussi devient plus facile. À ce moment-là, tu es fatigué, peut-être seul, et chaque décision demande de la force. C’est pourquoi les bonnes résolutions échouent souvent au moment où tu en as le plus besoin.', 'C’est là qu’une routine t’aide. Tu as déjà décidé, quand tu allais bien. Le soir, il ne te reste qu’à faire le petit pas suivant.'],
    verzicht: ['Renoncer fait de la place, une routine la remplit', 'Quand tu laisses quelque chose de côté, du temps se libère. C’est beau, mais au début c’est aussi vide, et l’ancien revient volontiers dans ce vide. C’est pourquoi le renoncement et les habitudes vont ensemble dans Lumen. À la place qui se libère, tu mets quelque chose de bon.'],
    kreis: { t: 'Comment naît une habitude', x: 'Quelque chose la déclenche, tu fais quelque chose, et cela t’apporte quelque chose. Souvent, tu ne peux pas empêcher le déclencheur. Mais tu peux t’exercer à ce qui vient après.',
      teile: ['Déclencheur', 'Ce que tu fais', 'Ce que cela t’apporte'],
      alt: { n: 'Une ancienne habitude', l: ['Fatigué et seul au lit', 'Prendre le téléphone en main', 'Distrait un instant, puis vide'], x: 'Le déclencheur est la fatigue. Le téléphone promet le repos, mais il te prend ton sommeil. Et chaque fois, le chemin qui y mène devient plus court.' },
      neu: { n: 'Une nouvelle routine', l: ['La vaisselle est faite', 'Charger le téléphone dans l’entrée, écrire deux phrases', 'La journée est finie, et tu t’endors'], x: 'Le déclencheur est quelque chose qui arrive de toute façon chaque soir. Tu n’as donc pas à y penser. Et chaque fois, ce chemin-là devient aussi plus court.' } },
    dreiT: 'Trois moments qui décident de ta journée',
    forschung: { t: 'Ce qu’en dit la recherche', x: 'Nous ne nous fions pas seulement à notre ressenti. Neuf travaux appuient ce que beaucoup connaissent de leur propre quotidien.', glaube: 'Nous ne nous fions pas seulement à notre ressenti. Sept travaux appuient ce que beaucoup connaissent de leur propre quotidien.',
      luecken: 'Une structure laisse moins de vides', tragen: 'Les habitudes portent',
      grenze: 'La plupart de ces travaux montrent des liens et ne prouvent pas une cause. Nous n’avons pas trouvé d’étude qui teste directement les routines contre la pornographie. Une routine ne remplace ni un conseil ni une thérapie.', grenzeGlaube: 'La plupart de ces travaux montrent des liens et ne prouvent pas une cause. Une routine ne remplace ni un conseil ni une thérapie.' },
    erwarten: { t: 'À quoi tu peux t’attendre', l: [
      ['Les premiers jours', 'C’est inhabituel, et tu dois encore y penser. C’est normal. Choisis des étapes si petites que tu y arrives même fatigué.'],
      ['Après quelques semaines', 'Il est plus facile de commencer, parce que le déclencheur te le rappelle. C’est le moment de persévérer et de ne rien ajouter de nouveau.'],
      ['Après environ deux mois', 'Chez beaucoup, cela se fait maintenant presque tout seul. Pour certains, cela va bien plus vite, pour d’autres, il faut presque un an. Les deux sont bien.'],
      ['Si tu manques un jour', 'Un seul jour ne change presque rien. Le lendemain, fais simplement le plus petit pas. Si tu tombes, tu ne repars pas de zéro.']] },
    leichter: { t: 'Ce qui rend les choses plus faciles', l: [
      ['Accroche-la à ce qui existe déjà', 'Après t’être brossé les dents, après la vaisselle, quand la porte est fermée. Ainsi, tu n’as besoin ni d’un réveil ni d’une bonne journée.'],
      ['Commence plus petit que tu ne voudrais', 'Trois étapes au plus. Ce que tu réussis même un mauvais jour restera.'],
      ['Simplifie-toi la tâche', 'Mets le câble de charge dans l’entrée et le livre sur l’oreiller. On fait plus volontiers ce qui est déjà prêt.'],
      ['Parles-en à quelqu’un', 'Ta personne de confiance peut savoir à quoi tu t’exerces et te demander où tu en es. Tu décides de ce que tu racontes. Lumen ne lui envoie rien à ce sujet.']] },
    anders: { t: 'Et si ta journée est différente ?', l: [
      ['Travail en équipes', 'L’heure n’est pas importante, l’ordre oui : rentrer, ralentir, poser le téléphone, dormir.'],
      ['Week-end et vacances', 'Ce sont justement les jours libres qui deviennent facilement longs. Garde au moins la première et la dernière étape.'],
      ['En déplacement', 'Dans une chambre d’hôtel, le lieu habituel manque. Décide à l’avance où sera le téléphone et appelle quelqu’un le soir.']] },
    glaube: ['La foi en vit aussi', 'Depuis toujours, les chrétiens prient à heures fixes, le matin et le soir. Cela n’enlève rien à la prière. Ainsi, elle a lieu aussi les jours où tu ne ressens rien.'],
    dauerQuelle: 'Sur la durée et les jours manqués : Singh et autres, 2024, et Lally et autres, 2010.', los: 'Créer une routine maintenant'
  },
  luecken: {
    fernandez: { z: '104 journaux', t: 'Les heures vides sont des heures difficiles', x: 'Des chercheurs ont lu les journaux d’hommes qui voulaient arrêter la pornographie. L’un d’eux a écrit qu’être au lit sans rien avoir à faire était un puissant déclencheur. Pour tenir, ils misaient par exemple sur le mouvement, les amis, une occupation et un sommeil régulier.', q: 'Fernandez et autres, 2021' },
    bothe: { z: '2646 personnes', t: 'L’ennui attire', x: 'Chasser l’ennui fait partie des raisons pour lesquelles on regarde de la pornographie. Ceux qui le font pour cela en regardent plutôt plus souvent et ont plutôt plus de peine à garder le contrôle.', q: 'Bőthe et autres, 2021' },
    kowalczyk: { z: '108 personnes', t: 'Le temps non planifié rend les choses plus difficiles', x: 'Dans une étude avec des personnes qui voulaient se libérer des opioïdes, celles du groupe sans médicament supplémentaire qui avaient beaucoup de temps non planifié ont tenu moins longtemps. Avec un travail ou des proches à charge, cela allait bien plus longtemps.', q: 'Kowalczyk et autres, 2017' },
    bmc: { z: '910 503 personnes', t: 'Une journée réglée fait du bien', x: 'Une analyse portant sur 32 pays montre que là où le rythme habituel était perturbé, l’abattement et l’anxiété étaient un peu plus fréquents.', q: 'BMC Medicine, 2024' }
  },
  tragen: {
    wood: { z: '35 à 43 %', t: 'Une grande partie de la journée relève de l’habitude', x: 'C’est la part de ce que des étudiants notaient heure par heure qu’ils faisaient presque chaque jour et le plus souvent au même endroit. Ce à quoi tu t’exerces marque donc une grande partie de ta journée.', q: 'Wood, Quinn et Kashy, 2002' },
    neal: { z: '5 études', t: 'Les habitudes tiennent quand la force manque', x: 'Pendant des semaines d’examens éprouvantes, des étudiants faisaient encore plus souvent ce dont ils avaient fermement l’habitude. Cela valait pour les bonnes comme pour les mauvaises habitudes. Il vaut donc la peine d’exercer les bonnes à l’avance.', q: 'Neal, Wood et Drolet, 2013' },
    gollwitzer: { z: '94 tests', t: 'Un moment fixe aide', x: 'Quand on décide à l’avance quand, où et comment on fera quelque chose, on atteint plus souvent son but. La différence était moyenne à grande. C’est exactement ainsi qu’est construite une routine dans Lumen : « Après la vaisselle, je charge le téléphone dans l’entrée. »', q: 'Gollwitzer et Sheeran, 2006' },
    galla: { z: '2274 personnes', t: 'La maîtrise de soi tient beaucoup à l’habitude', x: 'Les personnes qui se maîtrisent bien ont souvent aussi de bonnes habitudes et doivent moins se forcer. Les six études montrent un lien. Elles ne prouvent pas ce qui en est la cause.', q: 'Galla et Duckworth, 2015' },
    singh: { z: 'Environ 2 mois', t: 'C’est le temps qu’il faut à beaucoup', x: 'Dans une analyse de 20 études, la durée médiane était de 59 à 66 jours, certains en ont eu besoin de 4 ou de 335. Le matin, et quand on les choisissait soi-même, les habitudes devenaient le plus souvent plus fortes.', q: 'Singh et autres, 2024' }
  }
};
