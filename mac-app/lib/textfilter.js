// Textprüfung für Mails, PDFs und Dokumente: ERZEUGT aus chrome-erweiterung/src/content.js (build/textfilter-erzeugen.js), nicht von Hand ändern
'use strict';
const shopPage = false;
const SEITENMODELL = (() => { const module = { exports: {} };
// Gelerntes Urteil über den ganzen Text einer Seite (26.12.): Bericht, Ratgeber, Laden oder wirklich unpassend?
// Die Wortlisten in content.js finden heikle Seiten zuverlässig, halten aber auch Zeitungsberichte, Fachtexte oder einen
// Kaffee namens «Boquete» dafür. Dieses Modell liest darum bei jeder Seite, die ganz gesperrt würde, den gesamten Text.
// Es kann eine Sperre nur aufheben, nie eine auslösen. Alles läuft auf dem Gerät, nichts wird verschickt.
// Gelernt an 46 000 öffentlichen Webseiten (FineWeb-2 und C4) in vier Sprachen, dazu 710 von Hand eingeordnete Grenzfälle.
// WOERTER und GEWICHTE gehören der Reihe nach zusammen (ein Byte je Wort, positiv = eher unpassend).
const MASS = 0.081385, START = -1.9272;
// Zweite Stufe: Textwert, Zahl verschiedener harter Wörter, Dichte eindeutiger Wörter, eindeutige im Titel, verschiedene heikle Wörter
const ZWEITE = [0.9817, 0.0349, 0.4482, 1.4537, 0.8219], START2 = -0.1518;
const WOERTER = [
  'aachen aalst abbonamento abend abenteuer aber abito able abonnement about above abruzzo absolut abspritzen abspritzt abwechslung accedi accesa accetto',
  'accompagnatore accompagnatori accompagnatrice accompagnatrici accoppiati according achat achern acqua acquario acquires across actions activities',
  'activité activités actress actrice actrices adblock addicted addison addition addosso adelaide adesso adliswil administration ado adolescent',
  'adolescente adolescentes adolescenti adolescents adolescenziali adopteunmec adora adorano adorare adores adori adoro ados adressen adriana ads adult',
  'adulte adultere adulteres adultes adultfriendfinder adulti adulto adultère affamata affare affinité affären afin aflam africain africaine africani',
  'africano afrikanische agde age agee agen agency agentur agenzia agenzie agit agrigento agropoli aguascalientes aicha aide aime aiment ainsi aires aisha',
  'aisne aix ajaccio akademiker akt aktfotos aktiv alanah alba albacete albanese albertville albi albis album alcova alessandria alexis alfort alfortville',
  'algerienne alghero alina allaperto allargare alleine allemande alles alleud allgau allgäu alluring almeria aloha along alpes alsace alsdorf also alt',
  'alte alten alter altere altopascio alyssa ama amano amant amante amanti amateur amateure amateuren amateurin amateurs amateursex amatoriale amatoriali',
  'amatrices amatuer amature amazing amber amberg ambito americain americaine americane americani ames amica amicale amiche amici amicizia amicizie amico',
  'amie amiens amigos amitié amo among amore amour amoureuses amoureux amriswil amsterdam amuser ana anal anale anales anali analplug analsex analverkehr',
  'analyse analysis anastasia anblick ancona and andare andiamo android anfassen anflug angel angelina angers anglet angouleme angoulême anhalt anima',
  'animati animato anime animierte anissa aniston anita anmelden anmeldung ann annecy annemasse anni anno annoiata annoiati annonay annonce annonces',
  'announced annuaire annual annuci annunci annuncio année années ano anonimato anonym anonymous anorexique anruf anrufen ans ansbach anschauen',
  'anschreiben ansehen ansichten anti antibes antony anuncios anus anya anzeige anzeigen anziana anziane anziani anziano anzuziehen aosta aperta aperte',
  'apos app appartamento appassionata appena appenzell application apprezzi approach apps appuntamento aprirmi après aquila arab arabe arabes arabische',
  'arabo architecture ardeche ardennes ardentemente are area areas arezzo argenteuil argentina ariete arles armor arnsberg arousal arouse aroused arousing',
  'arrapante arrapate arrapati arrapato arras arrivata arsch arschfick arschloch arsizio article articles articolo artikel arts arya aschersleben ascoli',
  'ashley asian asians asiaten asiatica asiatiche asiatici asiatiques asiatisch asiatische asiatischen asiatischer asiatisches asino aspettando aspettare',
  'aspetto aspx ass asses assfucked asshole association assolutamente assouvir asti athis atk atletico att attachee attendere attendo attirano attirare',
  'attività attractive attraktiv attraktive attraktiver attrarre attratta attrezzi attrici aubagne aubervilliers aubrey auf aufgeben aufgeschlossen',
  'aufgeschlossene aufregende aufregendes aufregung aufsteigend aug augen augenfarbe augenschmaus augsburg aulnay aunty auprès aus ausgehen ausgelebt',
  'ausgezogen ausleben ausländische ausprobieren aussi austoben author auto autoplay autoreggenti autoroute autres aux auxerre ava avait avale avaler',
  'avellino avere aversa aveva avi avidamente avignon avrai avril avventure award awesome azienda aziende baar babe babes babysitter bacheca',
  'bachecaincontri bachecha bacheka bachekaincontri baciare baciarmi bacio backeca backpage bad badante baden badoo badooo bagascia baggersee bagnata',
  'bagnato bagno bagnolet bains baise baisee baisent baiser baisé baisée bakeca bakecaincontri bakecaincontrii bakecaincontrilucca bakeka bakekaincontri',
  'balena balingen ballbusting balls bamberg bambola bambolina band bandant bandantes bande bander bang banged bangkok bangla bank bar barba barcellona',
  'bare bareback bari baring base based basis bassano bastia bate bauch bauer bautzen baveuse bayern bayonne bazoocam bbc bbw bcbg bcn bdsm beach beau',
  'beaune beauties beautiful beauty beauvais beaux beccare becoquin bed beeg been befriedigen befriedigt befriedigung begging begierde begleitservice',
  'begleitungen beglücken behaart behaarte behaarten behinderte beide beim beine beischlaf beispielsweise bekanntschaft bekanntschaften bekommen bekommst',
  'bekommt bel belen belfort bell bella belle belles belli bellinzone bellissima bellissime bellissimi bello belluno bends bene benedetto benefit benefits',
  'benehmen benevento bensheim benutzen bere bereit bereits bereitwillig bereuen bergamo bergen bergheim bergisch berlin bernau berühmtheit berühren',
  'besançon besorgen besorgt best beste besten bester bestätige besuchbar besuchbare besuchbaren besuche besuchen bethune betrunken betrügen bett between',
  'beugte beur beurette beute bevo beziehung beziehungen beziers biarritz biella bienne biete big biggest bikini bilder bildertausch bildkontakte',
  'billancourt billig billige bimann bin bionda bionde biondi birichina bisceglie bischen bisessuale bisessuali bisex bisexual bisexuel bisexuell',
  'bisexuelle bisexuelles bisexuels bisogno bisognosa bisous bisschen bist bitch bite bitterfeld bizarr bizarre black blase blasen blind blond blondasse',
  'blonde blonden blonder blondes blondie blondine blondinen blondinette blow blowing blowjob blowjobs bläser bläst blümchensex board boario bobigny bocca',
  'bocchino bocholt bodensee bodies body bodybuilder bodysuit bogoss bogota bois boizenburg bollente bollenti bollywood bologna bolzano bomba bombasse',
  'bombshell bon bondage bondy boner bonn bonne boob boobies boobs book books boop booty bordeaux bordel bordell bordelle bordelli bordello borken borse',
  'borsen both bottrop bouche bouffe bouffer boulogne bouncing bourg bourgeoise bourges bourgogne bourgoin boy boyfriend boyfriends boys bra braine',
  'branchement brand brandi brandy branle branler branlette brasil brasile brasiliana brasiliane brasilianerin brasilianische brauchst braunau braune',
  'braunschweig brava brazilian brazzers breanne breast breasted breasts bree bremen bremerhaven brescia bresse brest bretagne brianza bridgette brieuc',
  'brindisi britney brive brooke brothel brothels browse bruchsal bruck bruder bruna brune brunes brunetta brunette brunettes brunn brust bruste',
  'brustwarzen brutta brutti bruxelles brühl brünett brünette brünetten brünettes brüste brüsten bsx bubba bubble buceta buco buddies buddy budget buenos',
  'building built buio bukkake bulgara bum bums bumsen bumst buon buonanotte buongiorno buscar busen business businesses busto busty but butin butt',
  'butthole buttocks bästa béziers böser bünde cachette cachée cadre caen cagliari cagna cagnes calabria calais calda calde caldi caldissima caldo',
  'caliente calienti call callboy called callgirl callgirls calore calvados calze cam cambrai camchat cameltoe camera cames camgirl camgirls camionisti',
  'campania cams caméra can canaglia cancel candaulisme candauliste candice candy cannes cannet cantal capelli capezzoli capital capitolo capote capri',
  'caprice capricorno carcassonne care caress caresse caresser caresses caressing carezze carina carino carpi carrara carsex cartagena cartoni cartoon cas',
  'casa casale casalinga casalinghi case caserta cases casino cassidy cassino castani castelfranco casting casual casuali catania catanzaro categorie',
  'categories cathy catsuit cattiva cattivo caught cause cavalca cazzi cazzo cazzone cazzoni cazzuto cbt cecilia cecina celeb celebrity celebrità celebs',
  'celibataire celibataires celibe cellulare celui cena center centocelle centre centro cerca cercami cercando cercano cercare cercasi cerchi cerco',
  'cercoincontri cergy certains cervello cesena cest cet cette cfnm chaleur challenge challenges chalon chambery chambéry champagne change changes chaque',
  'charente charge charleroi charmante charming chartres chat chateauroux chatline chatrandom chatroom chatrooms chatroulette chaträume chats chatta',
  'chattare chatte chatten chattes chattiamo chatting chaturbate chaud chaudasse chaude chaudes chauds cheating cheeks cheerleader cheerleaders chelles',
  'chemnitz cher cherche cherchent cherches chi chiacchiere chiama chiamami chiamano chiamare chiamarmi chiamatemi chiami chiamo chiavare chiavari',
  'chiavarmi chiavata chibre chica chick chicks chiedermi chiedete chiedo chienne chiennes chieti children chinesische chinois chinoise chiunque chloe',
  'choisy choix chretien christina christliche chubby church chut châlons ciao cieco ciegas cile cim cindy cinema cinese cinesi cinisello ciotat circoncis',
  'cita citas cite citt citta cittadini ciucciare civitanova civitavecchia cken clamart classement classes classifica classy clear cleavage clermont',
  'clients climax clip clips clit clito clitoral clitoride clitoris closeup clothed clothes cloud club clubs coccole cochem cochon cochone cochonne',
  'cochonnes cochons cock cockring cocu code coed coglioni cognata coi cokine col colf collaboration collaboratrice collant collection college collego',
  'colmar colombes colombia com come comics commedie comment comments commerce commercial commessa commission committee communication como compagna',
  'compagnia compagno companies companion company comparatif compiegne compilation compilations compiègne completamente complete completement completi',
  'completissima complex complicità comportarmi comportati compte comte con conditions condividere condom conegliano conference coniugi conjugale conny',
  'conocer conosce conoscere conoscermi conoscersi conosci conoscono consenting consigli construction contacte contacto contactos contacts contatta',
  'contattami contattata contattatemi contatti contatto content contre contro conversazione convertire copain copine copines coppia coppie copulation',
  'copyright coq coquin coquine coquines coquins corbeil cordoba corna corneo cornificare cornuto cornée corona corpo corporate correre correze corri',
  'corse corset corsico corteggiamento cosa cose cosenza cosicché cosplay cost costs cosworth cote cottbus couch cougar cougars couille couilles couleur',
  'couleurs council country county couple couples courcelles cours course court courtesan courtrai cousine covid cowgirl craigslist crailsheim craving',
  'crazy creampie creampies created creating creative credi credo cremona creteil criceto crie crossdresser crotone création cuckold cuisses cul culetto',
  'culi culo culotte culottes culs culture cum cumming cummings cums cumshot cumshots cuneo cuni cunilingus cunni cunnilingus cunt cupid cupidigia curiosa',
  'current curso curvaceous curves curvy customers cut cute cutie cuties cuxhaven cybersex czech célibataire célibataires célébrité cétait dachau daddies',
  'daddy dailymotion dall dalla dame damen dancing daniels dann dans danseuse darfst darmstadt darti das data datant datazione date dates dati datieren',
  'datiert datierung dating datingapp datingseiten datingsite datingsites dativ datum dauerfreundschaft dauergeil davanti davoir day decisa decision dee',
  'deep deepthroat deepthroating defonce defoncer deggendorf dehnen dei dein deine deinem deinen deiner del delemont dell della delle dello dem demande',
  'demoiselle demütigen den denis denke denken denkst denn dentro department depiction depilato deplace depraved depucelage depuis der dernier derriere',
  'des desenzano desi desidera desiderando desiderare desideri desiderio desidero desiderosa desideroso design designs desio desire desires dessau dessin',
  'det detail details detesto detmold deutsch deutsche deutscher deutschland devant develop developing development devi devote devoten devoter dhommes',
  'dial diamond dich dick dicke dicken dicker dicks dico dicono die dielsdorf dienste dieppe dietro différents digiland digilander digital digitale dijon',
  'dilaté dildo dildos dimenticherai dinge dinger dingue dinscription dinslaken dir direct director directory dirty disapprovo discover discreet discret',
  'discreta discrete discreto discrezione discrète discrétion discuter disease disinibita diskret diskrete diskreten diskreter diskretes diskretion dispo',
  'disponibile disposta dissoluta dita ditalini divano divertenti divertiamoci divertimento divertire divertirmi divertirsi divertirti divertono divorced',
  'divorcée divorcées divorziate divorziato dizier doccia docile document documents doggie doggy doggystyle doigts doit dolce dolci doll dolls dom',
  'domicile domicilio domina dominant dominante dominanten dominanter dominas dominateur domination dominatrice dominatrix dominicaine dominicana donau',
  'donc dong donna donne données doppel doppelpenetration dorcel dordogne dorme dormo dorsten dortmund dotati dotato douai douche dove dovrei dovresti',
  'download drague draguer draguignan drammatico drancy drauf dreckige drecksau dreier dresden dreux dripping dritt drole drome drtuber drummondville',
  'drunk drückte dubai dude dudes duisburg dun dune dunkelhaarige dunkerque durch durex duri during duro dusseldorf dvd dwt dâge décembre défonce défoncer',
  'défoncée démonter désirs développement dünne düren düsseldorf each early eau ebacheca ebakeca ebano ebenholz ebersbach ebony ebook ecarte eccita',
  'eccitante eccitanti eccitare eccitarmi eccitata eccitati eccitatissima eccitazione eccito eccomi echange echanger echangistes echat echt echte echten',
  'echter economic ecuador edizione education educato effective effeminati effet efficient effretikon egal ehe ehefrau ehefrauen ehemann ehingen ehrlich',
  'eiaculazione eichel eier eiern einfach einsame einsamen einsatz eintragen eisenach ejac ejaculate ejaculation ejaculations ejakulation ejakulieren',
  'ekstase elemosina elenco elizabethtown elle eller elster embrasser emden emilia emma emo empflix employees empoli emsland enceinte encore encounters',
  'encule endurant energy enge engen engineering enjoy enjoys enkel enkeln enne enormi ensure enter entierement entjungfern entra entrain entreprise',
  'entreprises entspannende entwickelt entwicklung envie environment environnement epernay epinal epouse equipment era erding erect erection erfahrene',
  'erfahrung erfahrungen erfurt erfülle erhalten erika erl erlebe erleben erlebnis erlebt ernsthafte ero erogene eros erot eroti erotic erotica erotiche',
  'erotici erotico erotik erotika erotikanzeigen erotikchat erotikfilme erotikkontakte erotikmassage erotikportal erotiktreff erotique erotiques erotisch',
  'erotische erotischen erotischer erotisches erotisk erotismo erregende erregt erregte erregung errotici erstes erwachsene erwarte erwarten erwischt',
  'erzgeb erziehung erzählst esclave esclusivamente esco escord escort escorte escortes escortforum escortgirl escorts escortservice escot esel',
  'esibizionista esibizioniste eskort eskorte esonerare espace espagnole espanol esperienze esperta espion esplicite esporadico essen essential essere',
  'essonne essonnes est estremo estroversa etampes etc etero etienne etter ettlingen etudiant etudiante etwas età euch eure euro europäisch euros eva',
  'evadere evasione event events evitate evito evreux example excitant excitante excitation excite exciter excité excitée excitées exclusive exemple exhib',
  'exhibe exhibitionist exhibitionnisme existing exotic experimentierfreudig expertise experts explicit explodiert exposes exposing extraconiugali extrait',
  'extrem extreme eyed eyes faccia facciamo facciano faccio facebook facendomi facesitting facial faciale faciales facials facili faenza fai fake families',
  'family famosa famose famosi fanno fano fantasia fantasie fantasien fantasies fantasme fantasmer fantasmes fantasy fapping farbige fare farlo farmela',
  'farmelo farmi farsi farti farò fat fatevi favolosa featuring feet fehlt feinstem feldkirchen fellatio fellation fellations fem female females femdom',
  'feminin feminisierung femme femmes femmina femmine femminile femminili fente fermo ferrara fesse fessee fesseln fesselspiele fesses fessée feste',
  'feticcio fetichisme fetichiste feticista fetisch fetische fetish fetishes fett fette fetten fettes feucht feuchte feuchten ffm fica fick fickanzeigen',
  'fickdate fickdates ficke ficken ficker fickfreundin fickgeile fickkontakte fickmaschine ficks ficksahne fickst fickt ficktreff ficktreffen fidanzata',
  'fidanzati fidanzato field figa fighe fighetta figlia figur filipina filippine fille film filmato filmchen filme filmen filmer filmes filmi filmini',
  'filmino films fils filthy final financial finanzielles find finde finden findest fing finger fingered fingering fingern fingers fingert fion firenze',
  'first firstname fishnet fisicati fisico fist fister fisting fitte fiumicino five fkk flash flashing flatrate flensburg fleshlight flirt flirtare',
  'flirten flirting flirts flirtseiten flittchen flotten flotter flv focosa focus foga foggia folle following fonction fontaine fontenay food footjob for',
  'forcee foreplay forli form format formation forme formosa formose forum forzato fossés foto fotoannunci fotocamera fotoshooting fotte fotto fotze',
  'fotzen foufoune foundation four fourre fourrer foursome foxx foxxx foxy fragte francais francaise francaises france francese francesi franche',
  'franconville frankenberg frankenthal frankfurt französisch français française frasi fratello frau frauen fre freaky frech freche frechen free frei',
  'freiburg freie freier freizügigen frejus fremd fremde fremden fremdficken fremdgehen french frequentare frequento frere fretta freu freuden',
  'freudenstadt freue freund freunde freundin freundinnen freyung friday friend frisky frivol frivole froci frocio from från ftv fuck fucked fucker',
  'fuckers fuckin fucking fucks fuerteventura fulda full fummeln fun fund fur furry furth further futa futanari futurama future fußerotik fußfetisch fwb',
  'féminine fétiche fétichisme fétichiste fétichistes för fühlen fühlst fühlte fürth füße gabbia gagging gai gaile galerie galerien galeries gallerie',
  'galleries gallery gallipoli galore gambe game games gang gangbang ganz ganzkörper ganzkörpermassage garce garcon gargan garges garonne gars garter',
  'garçon garçons gau gay gays gaysex gdl geblasen gebumst gef gefallen gefesselt gefickt gefällt gefühle gegenseitig gegenseitige gegenstück geheime',
  'gehen geil geile geilem geilen geiler geiles geilsten geisha geislingen gela geleckt gelegentliche gelosa geloso gelsenkirchen gelutscht gemella gemiti',
  'genau general generation geneve genieen genieße genießen genießt genitali genitals gennevilliers genova gente gentleman gentlemen genug georgen',
  'gepflegt gepflegte gepflegter gepiercte gepoppt gera german gern gerne gers geschichten geschlecht geschlechtsakt geschlechtsverkehr geschluckt',
  'geschäftsmann gesicht gesichtsbesamung gestion gestione gestreichelt gesucht get gets getting gevögelt gewichst gezwungen gfe ggg ghetto gianna',
  'giapponese giapponesi gibst gicle gicler gierig gif gifs gigante giganti gigantic gigolo gigolò gilf gina ginecologo giocare giocattoli giocattolo',
  'giocchi giochi giochino gioco giovane giovani giovanissime giovanotti girami girl girlfriend girlfriends girls giro gironde giulia gives già glan gland',
  'gleichgesinnte glied global glory gloryhole glâne glücklich gmbh gnocca goals gode godere godes godo goduto gogo gogol gola golosa golosi gonesse',
  'gonzesse gonzo gorge gorgeous goslar gostosa goth gotha gourmande goussainville gouvernement government gra gradisco gran granada granate granaten',
  'grannies granny grannys grassa grasse grasso gratia gratis gratui gratuis gratuit gratuita gratuite gratuitement gratuites gratuiti gratuito gratuits',
  'gravidanza graz green grenoble grindr grinste gro gros grosse grosses grosseto grossi grosso groups growth groß große großen großer gruppenfick',
  'gruppensex grâce gto guadalajara guarda guardare guardarmi guardo guardone guardoni guatemala gucken gummi gut gutaussehend gutaussehende guter guy',
  'guys général göppingen göre görlitz göttin haar haare haaren haarfarbe haarige haarigen habe haben had hagen haguenau hahn hai hainaut hair haired',
  'hairy halberstadt halle hallo hamburg hamm hamster han hanau handjob handjobs handmassage handschellen handsome handy handynummer hannover har hard',
  'hardcore harelbeke harem hart harte harten harter harz has hasselt hast hatsan hausbesuch hausbesuche hausen hausfrau hausfrauen hausfrauensex',
  'hausfreund hausgemachten haute have having havre health heels heftig hei heide heidelberg heien heilbronn heiligenhaus heimlich heiraten heiss heisse',
  'heissen heisser heist heiß heißen heißer heißes heißeste held hellblonden help hemmungen hemmungslos hemmungslose hemmungslosen hengst hentai hentia',
  'her herault herblain here hereinspaziert hermsdorf herne herpes herrin herself hersteller herten herzberg hessen hessisch hetero heubach heute hey',
  'hidden hier higher hildesheim hindi hinten hintern hips histoires history hits hobby hobbyhure hobbyhuren hobbynutte hobbynutten hobbys hoden',
  'hodenmassage hoes hof hohenberg hole holes holly holstein hombre hombres homemade homme hommes homo homosexuel homosexuell homosexuelle homosexuels',
  'hook hooker hookers hookup hookups horgen horney horny hose hostess hostessen hot hotel hotelbesuche hottest hottie hotties hotty hotwife houilles',
  'hourly housewives how however htm http hub hubsche huge human humide humiliation hungry hunk hunks hur hure huren hurle husband hustler hyeres hyères',
  'hängetitten härter hétéro höhepunkt hörte höschen hübsch hübsche hübschen hübscher hübsches ibiza ica ich ida ideas ihm ihn ihre ihrem ihren ikke ile',
  'ille illnau images immagini immagino immature immer imola impact impazzire impegnata impegnato impiegata importance important incest inceste incesto',
  'incinta incinte incintri include included includes including incognito incolta inconcludenti incontr incontra incontrare incontrarlo incontrarmi',
  'incontrarsi incontrarti incontrato incontri incontriamoci incontribakeca incontrii incontrissimi incontrivenezia incontro increase inculare incularmi',
  'inculata inculate independent indian indiano indien indienne indimenticabili indische indischer indre industry infatti infedeli infermiera infidele',
  'infideles infidèle infila infilarmi infirmiere information informationen informations ingoia ingoiare ingoio ingolstadt ingorda inibizioni iniziare inn',
  'innamorare innamorata innkreis innocent innovation innovative ino inoltre insatiable insaziabili inscription insegnante inserate inserieren inserzioni',
  'inside insieme insospettabile installation institute insurance inte integrali intercourse interessa interessanti interesse interessen interessiert',
  'interest interlaken international internet interno interracial interraciale interrazziale intervention intim intimacy intime intimes intimi intimità',
  'intimität intimo intimrasur into intrigante intérieur invece investment invia invitami invitare inzest iphone irun ischia iscritta iscrivi iscrizione',
  'isere issue issues issy istres ita italia italian italiana italiane italiani italiano item items its itzehoe ivana ivre ivy izegem jacking jada jade',
  'jadore jag jahr jahre jai jaime jallieu jambes janice jans janv janvier japan japanese japanisch japanische japanischer japanisches japonais japonaise',
  'japonaises jasmin jasmine javais jecontacte jeden jeg jemand jemandem jemanden jena jenna jennifer jenny jenter jerk jerking jerks jesi jessica jessie',
  'jetzt jeudi jeune jeunes jeunette jeunot jeux jizz jock johnny joi jolie jolies joliette joost jouets jouir jouis jouissance jour jours joyclub',
  'jugendlich juggs jugs juicy juin jul julia jun jung junge jungen junger junges jungfrau jungfrauen jungfräulichkeit jungs jungschwanz junky jupe jura',
  'jusqu jusquà justice jétais jüngere jüngeren kabyle kaiserslautern kaiserstuhl kama kamasutra kamera kan kannst karla karlsruhe karnten kassel kate',
  'kategorie kategorien katja katrina kaufbeuren kaviar kayden kehle kein keine kelly kempten kennen kennenlernen kerl kerle kerlen kerpen keum key kfi',
  'kids kiel kif kiffe kiffer kijiji kik kim kinder kink kinky kino kirn kiss kissed kisses kissing kissingen kitty kitzler klein kleinanzeigen kleine',
  'kleines kleve klick klicke klicken klitoris kloten knackige knackigen knallen knees knien kniete knowledge koblenz kolben koln komm komme kommer kommst',
  'komplett kondom kondome konstanz kontakt kontaktanzeige kontaktanzeigen kontaktborse kontaktbörse kontakte kontakten konversation kopf kopfkino',
  'koreanische korpersprache korschenbroich korsett kostenfreie kostenlos kostenlose kostenlosen kostenloser kostenloses krankenschwester krefeld kreis',
  'kreisfreie krems kreuznach kriegt kriens krystal kumpel kurven kurvige kuscheln kusel kuss kussen köln köniz können könntest körper körpergröße körpern',
  'köthen küken küsse küssen küsst labbra lache ladies ladung lady ladyboy ladys lahr lair lamezia lamore lamour lancy landkreis landsberg landshut lange',
  'langen langenfeld langes langhaarige languedoc langweilig lanima lannion lanzarote lap lara larga largest lascars lascio lass lasse lassie last',
  'lastname latex latin latina latinas latine latines latino lauenburg laufhaus lautre laval lavo lavoro law laye lead leader leaders leadership leaked',
  'learn learning lebe leben lecca leccare leccarla leccarlo leccarmela leccarmi leccarti leccata leccate lecce lecchi lecco leche leck lecke lecken',
  'leckerbissen leckerchen leckt leckte led leder leer legarsi leggo leggy legs lehrer lei leidenschaft leidenschaftlich leidenschaftliche',
  'leidenschaftlichen leila leipzig lendemain length lenti leon leone lerne les lesbe lesben lesbensex lesbi lesbian lesbians lesbica lesbiche lesbico',
  'lesbien lesbienne lesbiennes lesbisch lesbische lesbischen lesbischer lesbo lesbos less lets letto leur leurs leute levallois levante level levre',
  'levres levrette lewd lexi leyla lhomme libera liberi libero liberti libertin libertina libertinage libertine libertines libertini libertino libertins',
  'libido lich lichtenfels licked licking licks liebe lieben liebend liebesbrief liebesleben liebesspiel liebst liebsten liebt liege ligne likes lil lille',
  'lilly lily lima limburg limiti limoges limonare limousin lina linda lingam lingen lingerie lintérieur linz lione lippen lips lisa lista liste live',
  'livecam livecams livechat livesex living livorno livry liza load located loch lodi login lohmar loir loire loiret lokale lola lolita lombardia lonely',
  'lookalike looking lope lorgasme lorgasmo lorient lorraine lors loss louvain love lovely lovepedia lover lovers loves low luana lucca luci lucy luder',
  'ludwigsburg ludwigshafen lugano lugo lui lumière lundi lunghi lunghissimi luoghi luomo luscious lusso lussuria lust lustenau lustful lustige lustvoll',
  'lusty lutsche lutschen lutscht luxe lynn lyon lächelte lässt lèche lès lécole löcher lüdinghausen lümmel lünen macchina macchinone macerata mach mache',
  'machen macht madchen made madels madison madre madri madrid maedchen maenner maestra mag magari magdeburg maggiorenne maggiorenni maghrebine maghrébine',
  'magri magro magst maiala maiale maiali maialini maid maigre mainz maiorca mais maitresse major mal malaga malakoff malata malayalam male maleducati',
  'malkova malo maman mamans mamas mamelons mami mamie mamies mamme man management manager manche manda mandami mandi mandingo mandolino mandy manga',
  'manganello maniaci maniaco mann manner mannern mannes mannheim manosque manovale manquants mans mansarda mantes mantova many marchtrenk marché marcq',
  'mari mariage mariee mariees marienberg maries marignane maritati mariti marito marié mariée mariées mariés market marketing markt marne maroc marocaine',
  'marocaines marque married mars marseille martigues martina martinique marzo maschi maschile maschili maschio maschioni masculin maso massa massage',
  'massagen massager massages massaggi massaggiatore massaggiatori massaggiatrice massaggiatrici massaggio massagi massagio massasje masseur masseuse',
  'massieren massiert masterbate masterbation masturbano masturbant masturbare masturbarmi masturbarsi masturbate masturbates masturbateur masturbating',
  'masturbation masturbator masturbazione masturbe masturbent masturber masturbieren masturbiert masturbo mate mater matera matière matrimoniale',
  'matrimoniali matrimonio matta mattina matura mature matures maturi maturo maur maus may maya mayenne maze mdchen meaty meaux mec mecklenburg mecs med',
  'medellin media medical meet meetic meetich mega megan meglio meilleur meilleurs mein meine meinem meinen meiner meld melde meldet melina melissa',
  'melonen melun membré men menage menden menen mentalmente mentre mer mercatone mercenari mercenaria mercenario merda mere meretrice merida merignac',
  'mesnil messaggio messenger messico messieurs messina messy mestre metisse mettermi mettmann metto metz meudon meuf meufs meuse mex mexicain mexican mia',
  'miagle mich michaels michelbach michelle microsoft midget mie miei migliaia miglio miglior migliore migliori mignon mignonne mignonnes mignotte mika',
  'milano milanuncios milazzo milena miley milf milfs milionario millau million milly min minded minden mindestens minet minets minette minidotati',
  'ministre minorenni minou minx mio mir mise mission missionario mistress mit mitarbeiter mittelen mmf mms mnnern moana moaning moans mobil mobile moche',
  'mochte model modella modelle models modena moderated modern modi moechte mogen mogli moglie moi moins mois molenbeek mollig mollige molliger molliges',
  'moltissimo molto mom momenti mommy moms mon mondiale monella monroe mons monster monsterschwanz monta montauban montceau montebelluna montelimar',
  'monterotondo monterrey montesilvano monthey montigny montluçon montpellier montre montreal montreuil montrouge montélimar monza mora morbihan morelia',
  'morena morettina morlaix mosbach mosca moscarossa moscio moselle mosen motel mouille mouillée moule moulins mouscron mousquetaires mouth movie movies',
  'msn muff mujer mujeres mulhouse munchen mund mundfick muoviti mur muratore muratori mure mures muschi muschis muscle musclés muscolosa muscolosi',
  'muscoloso muscular museum music musst musulman musulmane mutande mutandine mutter mutti mädchen mädel mädels männer männern männlich männliche métisse',
  'même möchte möchtest mögen mönchengladbach möpse möpsen möse mösen mûr mûre mûres mühldorf mühle mülheim münchen münster mütter nachbarin nachricht',
  'nacht nachtclubs nackt nacktbilder nackte nackter nacktes nacktfotos nageln nagelt nahaufnahme nahaufnahmen nailed naked nakte nana nancy nanny',
  'nanterre nantes napoli narbonne naruto nascondo nascosta nascosto nass nasse nassen nasty natasha national nationale natur natural naturale naturals',
  'naturgeile naturistes natursekt naturtitten naughty nazaire nazionale nebenan nebensache necessary necessito neckar need negri negro nell nera nerd',
  'nere neri nero nessun net nett nette netten netter nettes neubrandenburg neuchatel neuen neuendorf neuenkirchen neugierig neuilly neukirchen neumarkt',
  'neumünster neuss neustadt neuwied nevers new news nibards nice nichons nicht nichts nick nickname nicole nie nieder niedersachsen nienburg niente',
  'nigeriane night nightclub nikita nikki nimes nimm nina ninfomane ninfomani ninfomania niort nipote nippel nippeln nipple nipples nips nique niquer',
  'nirvam niveauvolle niveauvollen nivelles nner nocera noir noire noires noirs noisy nombre nome nomi nonna nonne noode nord nordhorn normale normandie',
  'norsk norske norway norwegian nos not notamment note notgeile notre notte notti nous nouvelle novanta novara november novembre novum nrw nsa nsfw',
  'nubilato nubile nuda nude nudes nudi nudist nudista nudiste nudisten nudisti nudists nudity nudo nue nues numeri numero nummer nummern nuove nuovi nur',
  'nuru nus nutte nutten nylon nylons nympho nymphomane nymphomanin nähe nîmes nürnberg ober oberhausen oberpfalz oberweite oberwil obese occasionale',
  'occasionali occasionnel occasionnelle occasionnelles occhi och octobre odenwald oder off offen offenbach office offro ofi oftringen oggetti',
  'oggettistica ohne okcupid olbia old older oma omas omasex omegle omi omo omosessuale omosessuali onanieren one online onlyfans ons ont oops opa opera',
  'opportunities opportunity option ora oral orale oralsex oralverkehr orbassano orc ordentlich organisation organization orgasm orgasme orgasmen orgasmes',
  'orgasmi orgasmic orgasmo orgasms orgasmus orge orgia orgie orgien orgies orgy orientale orientali oristano orleans orléans oslo osnabruck osnabrück',
  'ospitali ospitare ospito ostende osterreich osteuropa ostfriesland ottiene ottignies ouen our outcall outdoor outdoors outdoorsex ouverture overwatch',
  'ovunque paar paare paaren paca packte paderborn padova padrona paffuto pagamento pagine paio paki pakistani palermo palestrati palestrato palle pamela',
  'panama pankow panna panties pantin pants panty papa paper papier papo par para paradiso paraggi paraguay parchen pareja paris parkplatz parkplatzsex',
  'parlare parlor parlors parma parody parrucchiera parship part parte partenaire participation particolari partie partir partire partner partnerboerse',
  'partnerborse partnerborsen partnerbörse partnersuche partnertausch partnervermittlung partnervermittlungen partouze partouzes party partytreff passare',
  'passau passif passionale passionali passionate passionately passione passiv passivi passivo password past patata patatina patogeno pau paul pausa pavia',
  'payant pays pazza pecora pecorina pee peeing peilz peitsche peitschen peli pelicula pelo pelosa pelosi peloso pene penetrata penetration penetrazione',
  'penetriert peni penis penispumpe penisring pensi people per perchtoldsdorf perder pere performance perizoma perky permet pero perpignan perret persona',
  'personali personals persone pervers perversa perverse perversen perverser perverses perversi perversione perverted pervertita pervertiti pervertito',
  'però pesaro pescara peta petite petites petting peut peuvent pfalz pferdeschwanz pforzheim phantasie phantasien phat phone photo photos php piaccio',
  'piacciono piace piacenza piacere piacerebbe piacerebbero piaci picardie piccante piccanti piceno pics picture pictures piedi piedini pieds piena',
  'piercings pieters pigtails pimmel pimpern pinay pinerolo pink pinneberg piombino piove pipe pipi pirata pirmasens pirno pisa pisello piss pisse pissen',
  'pissing pisst pistoia piu pix placelib placelibert placeliberti placelibertine plage plaisance plaisir plaisirs plan planning plant plantureuse',
  'plaudern play playboy playful playing playlist playmate playmates pleasing pleasure pleasures pleasuring plombier plowed plug plump plumper plusieurs',
  'plz pof poilu poilue poilues point points poissy poitiers poitrine pokemon pokies policies policoro political politique polizistin polnische poloch pom',
  'pompare pomper pompinara pompini pompino pon pongau pono pontault pool popo poppen poppers popular population por porca porcaggine porcate porcella',
  'porcellina porche porchi porci porco pordenone porn pornhub pornmd porno pornobilder pornoclips pornodarstellerin pornofilm pornofilme pornofilmen',
  'pornografia pornografiche pornografici pornografico pornografie pornografische pornographic pornographie pornographique pornographiques pornography',
  'pornogratis pornokino pornos pornoseite pornoseiten pornospiele pornostar pornostars pornotube pornovideo pornovideos porns pornstar pornstars porr',
  'portal portale portami portarmi porti porto portogruaro portugaise posen poses posing positions posizioni posseduta possible posso potermi potrai',
  'potrei potresti potsdam pounded pounding poupée pour pouvez pov power pozzi pozzuoli practice pralle prallen pranzo prato prediligo preferirei',
  'preferisci preferisco pregnant preliminari premiere premium prend prende prendere prenderlo prendi prendo prepotente pres presentarti presento',
  'preservativi preservativo president presidente presso prestante pretendo pretends pretty price prick prickelnde princess print prior privat private',
  'privaten privater privates privati privato privatsex prive privè privèè prix priya prno pro probiere problems procace process prodotti prodotto product',
  'production products produit produits produkt produkte produzione prof professionnels professoressa profil profilattico profile profilen profiles',
  'profili profilo profils profonde progetto program programm programme programmi programs proibiti project projekt projet projets promi pron prono pronta',
  'properties property prostate prostatici prostatico prostitue prostituee prostituierte prostituierten prostituta prostitute prostitutes prostitution',
  'prostituzione prostituée prostituées protection protetto provare provence provide provides provincia provini provins provocante provocare prozent',
  'préliminaires président prüm puceau pudore puebla puerto puff puffs puffy pugliese pulcini pulcino pulheim pulizie pulls pulpeuse puma pumas punizioni',
  'punjabi punter puoi puppe purchase pure puro pussies pussy pusy puta putain putains putas pute putes puttana puttane puttanella puttanona puzzolenti',
  'può pärchen pénis pénétration pétasse qualcuno qualité quando quarantenne que quebec quelli quelqu quentin question queue quickie quiero quil quimper',
  'quito racaille raccomando racconti rachel rachen radolfzell ragazza ragazze ragazzi ragazzini ragazzo ragusa rahmen raide rambouillet rammeln rancagua',
  'range rangenommen rapallo rape rapide rapperswil rapport rapporti rapporto rapports raramente rasata rasate rasee rasiert rasierten rassige rastatt',
  'rastplatz rasé rasée rated rauchen raum raunchy raven ravenna ravensburg rdv ready real reale reali reality rebeu received recensioni recently',
  'recherche rechte recit recits recklinghausen reco recontre record reddit reden redhead redneck redtube reduce reel reese regalarmi regali regalo',
  'regarde regarder regardez regelmässige regensburg reggiseno regina region registrata registrazione registrierung regulier reiben reiche reid reif reife',
  'reifes rein reinach reiten reitet reizwäsche relation relations relationship relax relazione relazioni relevant remore remscheid rencont renconte',
  'rencontr rencontre rencontrer rencontres rencontrez rencontré rencotre rendermi renens rennes reply report required research reseau resources respons',
  'responsable reste result retour retrieved retro reunions reutlingen revenge rheda rhein rheine rheinfelden rheinland rhin rhone rhön rica ricerca',
  'ricevo richterswil richtig richtiges riconquistare rides riding ried riehen riemen riempire riempirmi riesen riesenschwanz riesentitten riesige',
  'riesigen riesiger rieti rilassanti riley rimini rimjob rimming rimorchiare rimouski rina riprendersi riservatezza risi risk rispondo ritegno ritengo',
  'ritt riviere road roanne roche rochelle rodenberg rodez roeselare rohr roleplay rollenspiel rollenspiele roma romanian romantic romantica romantiche',
  'romantici romantico ronde rondes room rosenheim rosette rosny rossa rosse rostock rothaarige rotlicht rottenburg rottweil roubaix rouen rough roumaine',
  'rouquine rousse rousses route rovigo royan rta rubbeln rubbing rubs rue ruhig rumena rumene run running runter russa russe russes russi russian',
  'russisch russische russo rut ryder résultats réunions röhre röhren saale saarbrucken saarbrücken saarland saarlouis sabrina sacco sachen sachsen',
  'saconnex sado sadomaso safety saft saftige sag sagen saggy sah sahne sai said saint sainte saintes saison sakura salaberry salerno salernoincontri',
  'sales salope salopes saltillo salut saluto salve salzburg samantha sambreville same san sandra sankt sanno sans santiago santé saone sapere sappia sara',
  'sarah sarai saranno sarcelles saree sarei sarthe sartrouville sarò sasha satisfy sau saugen saugt saugte saumur sauna saunaclub sauvagement savigny',
  'savoie savona sax saône sballo sbattere sbattermi sbattimi sbattuta sborra sborrami sborrarmi sborrata sborrate sborrato scafati scalea scambi',
  'scambiano scambio scambista scarica scaricare scat scene scenes schamlippen schamlos scharf scharfe scharfen schau scheide schenkel schenkeln schiava',
  'schiave schiavitù schiavo schien schindler schizzare schlagwörter schlampe schlampen schlank schlanke schlanken schlanker schlitz schlong schlucke',
  'schlucken schluckt schmelzen schmusen schmutzig schmutzige schmutzigen schn schnell schob schoene schon schone school schoolgirl schoolgirls schools',
  'schoten schreib schreiben schreien schreit schulmädchen schussenried schw schwanger schwangere schwangerer schwanz schwanze schwanzgeile schwarz',
  'schwarze schwarzen schwarzenbach schwarzer schwarzes schwarzwald schwaz schweinfurt schweiz schwester schwiegermutter schwul schwule schwulen schwuler',
  'schwules schwänze schwänzen schärfsten schön schönau schöne schöner schöneres schönheit schönheiten schüchtern schülerin science sconosciuti scopa',
  'scopami scopando scopano scopare scoparla scoparmi scopata scopate scopatemi scopato scopatrice scopi scopo scorching scorpione scorso scort screwed',
  'scrivete scrivetemi scrivi scrivo scrupolosa sculacciare sculacciata search searches season sec second secondo secret secteur security sedcards seduce',
  'seducente seduces seduction seductive seductively sedurre seduzione see seeking sega seghe segretamente segretaria sehen sehnst sehr sei sein seine',
  'seins seit seite seiten seitensprung sekretärin seks selber selbstbefriedigung selection selen selena selfies selon selvagge selvaggiamente selvaggio',
  'semen sempre senegal seni senigallia senior senioren seniors seno sensations sensual sensuale sensuali sensuality sensuel sensuelle sensuels senti',
  'sentimentali sentimenti sentire sentirmi sentirti sento senza sep separata september septembre serate sere seregno serena seri seria seriate serie',
  'serieuse serieuses serieux serio seriose seront serré serrée server ses sess sessi session sessions sesso sessuale sessuali sessualita sessualità',
  'sessualmente sestri set settimo settore several sevran sevres sex sexabenteuer sexanzeige sexanzeigen sexarbeit sexarbeiterinnen sexbeziehung sexbilder',
  'sexbombe sexcam sexcams sexchat sexdate sexdates sexe sexed sexfilm sexfilme sexfriend sexgeile sexgeschichte sexi sexiest sexinserate sexkino',
  'sexkontake sexkontakt sexkontaktanzeigen sexkontakte sexkontakten sexleben sexo sexpartner sexparty sexpartys sexpositionen sexpuppe sexs sexshop',
  'sexsklave sexsklaven sexsklavin sexspiele sexspielzeug sexspielzeuge sexstellung sexstellungen sexszene sexszenen sexsüchtige sextape sexting sextoy',
  'sextoys sextreff sextreffen sextube sexual sexuality sexualität sexualité sexualleben sexually sexualtrieb sexuel sexuell sexuelle sexuellement',
  'sexuellen sexuelles sexuels sexvideo sexvideos sexx sexy seyne sfigati sfigato sfoglia sfondare sfregamento sfrenato shaft shakira shaved shaven shay',
  'she shemale shemales shes shirt shitting shot should shoves show shower showing shows shy shyla siate sicher sicura sicuri siderno sie siegburg siegen',
  'sieh siehst siena siete siezenheim siffredi sigmaringen sign significato signora signore sii silikon simmental simpatica simple sims since singel',
  'singels single singleborse singleborsen singlebörse singlebörsen singles singletreff singol singoli singolo sinnlich sinnliche sinnlichen sint siracusa',
  'sissy sister site sitede sites siti sito siviglia six skank skimpy skirt sklave sklaven sklavin skype slave slaves slender slim slips slit sloppy slut',
  'sluts slutty smoking sms smut smutty snap snapchat snatch société socks soddisfare sodo sodomie sodomise sodomiser sodomisée soest soeur sofa soffitta',
  'sofort soft softcore software sognare sogni sogno sohn soir soiree soit sola soldi sole solingen solito solltest solo solosex solution solutions som',
  'sondrio sonneberg sono sont sophia sophie soprannome sorella sorprendere sorprese sorrento sortiert sortir sottomessa sottomesso soubrette soumis',
  'soumission source sowie space spagna spagnola spalte spandau spanisch spanked spanking spankwire spanner spass spaß specific speeddating sperimentare',
  'sperm sperma sperme spero spesso spezia spiaggia spielchen spiele spielzeug spielzeuge spillo spinte spinti spinto spitzenklasse spoglia spogliare',
  'spogliarellista spogliarello spogliarmi spoglio spompinarti spontan spontane spontanes sporadici sporchi sporco sport sportlich sportlicher sposare',
  'sposarsi sposata sposate sposati sposato sposto spreading spreads spreizte spremberg spritze spritzen spritzt spritzte spunk spüren spürte squadra',
  'squilli squirt squirtare squirten squirting squirts staff stage stai stalker stallone standard stanza star stare starlet starr starrte stars starved',
  'stata state states stato statt steamy stecher steckbrief steele steh stehe stehst steiermark steifen steifer stellung stellungen stepmom stepson',
  'sternzeichen stiefsohn stieftochter stiefvater stimolazione stimulation sto stockholm storage storie strada straddles straight straming strammen strand',
  'strane strangers straniera stranieri strap strapsen strasbourg strassenstrich straubing streaming streicheln streichelt streichelte stretto string',
  'strings strip stripper stripperin strippers stripping strippt strips striptease stroking stronza stronzi stronzo structure strumpfhose strumpfhosen',
  'strümpfe strümpfen stud studenten studentessa studentesse studentinnen students studies studs study stundenhotel stunner stunning stupire stupro stute',
  'stuttgart stuzzicare stöbere stöhnen stöhnte subito submissive success succhia succhiano succhiare succhiartelo succhio suce sucent sucer suceuse',
  'suceuses such suche suchen suchst sucht suck sucked sucking sucks sugardaddy suis suisse sultry sulzbach summer sunbathing sundern suocera suora super',
  'superbe superdotati superdotato supermodel supply support surface surfers susi sutra svedese svensk svenska svestita swallow swallowing swallows',
  'swapping sweet sweetie swinger swingerclub swingerclubs swingers swinging sxe sybian sympathische system système szene sécurité séduction séduisante',
  'sérieuse sérieuses sérieux søker südländer süsse süße süßen süßer tabasco taboo tabou tabous tabu tabulos tabulose tabulosen tabus tacchi tagesfreizeit',
  'tags tall talons tamil tanga tann tanned tanta tante tanten tanto tantra tantramassage tantric tantrico tape tapes taranto tarbes tarn taschengeld',
  'tassativo tattoo tattooed tattoos tatuato taunus tax taxi tbm tchat tchatch tchatche tchate teaching team teams tease teases teasing technical',
  'technique techniques technologie technologies technology tecniche teen teenage teenager teengirl teenie teenies teens teeny teint telecamera',
  'telecharger telefon telefonici telefonico telefonnummer telefonnummern telefono telefonsex telephone telephones televisive telugu tencontre tenerife',
  'teramo termoli terracina terre territorio terzetto tests tette tettona tettone teub tgirl thai thailand thailandais thailandaise thailande thaimassage',
  'thalheim the their therapy there these they thick thighs thionville this thong thonon three threesome threesomes throat throbbing through throughout',
  'thueringen thumbnails thursday thüringen ticino tickets tief tiffany tight tijuana til till timida timide timidi tina tinder tiny tipo tirol tit',
  'titiller titoli titre tits titted titten tittenfick titties tivoli tjejer tlaxcala tochter toes togliermi toi toilette toledo toluca tommasi tongue',
  'tonight tons tools toon top topless torcy tori torinese torino toro torrent torrides torse torture toscana totalement totalmente touching toulon',
  'toulouse tourcoing tournai tours tous toy toying toys track tradimenti tradire traditional trage training tranny trannys trans transe transen',
  'transessuale transessuali transex transexual transexuelle transexuelles transformation transgender transport transsexual transsexuel transsexuelle',
  'trapani trascorrere trasgressione trasgressiva trasgressive trasgressivi trasgressivo trasmissibili trattami trau traum traumfrau traumkörper',
  'traunstein trav travail travaux travesti travestie travestimenti travestis travestiti travestito treatment treff treffe treffen treffs treiben trento',
  'tres treviso tribbing trier trieste triff triffst tringler trio tripoter troia troie troietta trois troisdorf tromba trombami trombano trombare',
  'trombarmi trombiamo trombo tropez troppo trou trouver trova trovare trovarli trovarmi troverai trovi troviamoci trovo troyes trucchi trujillo träume',
  'tschechische ttbm tua tube tubes tubo tue tukif tulln tumblr tun tunisienne tuo tuoi tutta tutti tutto tuttoannunci twat twerk twerking twink two txxx',
  'typ typen tyra tätowiert téléphone tétons tübingen türkin ubriaco uccello ucraina ucraine udine uhse ulis ulm umgebung umhauen umkreis umschnalldildo',
  'umsonst umwerfend una uncensored understanding underwear undo undress undressed une unerfahren unerfahrener ungherese unglaublich unique unit united',
  'university unkompliziert unrasierte unstrut unten unternehmen unterwäsche unterwürfige unzensiert unzensierte uol uomini uomo updated upload uploaded',
  'upskirt urbino urdu urlare urlo uro uruguay uscire use used using uster utilisation vacca vado vagin vagina vaginal vaginale vai val valence valencia',
  'valenciennes valentina valladolid valleyfield value vanessa vannes var varese vasto vater vecchi vecchie vecchio vechta vederci vedere vedermi vederti',
  'vedi vediamoci vedio vedo vedova vedove vehicle veit vendee vendredi vendée veneto venezia venezuela vengo venire venirmi venite vente venuta vera',
  'verabreden verabredung veracruz verbania vercelli verdammt vere verführen verführerische verführt verführung vergangenen vergessen vergewaltigt vergine',
  'vergini vergnügen verheiratet verheiratete verheirateter veri verlangen verlieben verliebt vernachlässigte vernaschen vernascht vero verona veronica',
  'verpflichtungen versailles versaut versaute versauten versautes verstand versteckte versteckten verviers verwöhne verwöhnen verwöhnt vestita vestiti',
  'vesto vetement vetrina veulent veut veux vevey viareggio vibrating vibrator vibratore vibratoren vibratori vibrators vibro vicenza vicieuse vicieux vid',
  'video videochat videoclip videoclips videokamera videopornogratis videos vido vidoes vidéo vidéos viedo vieil vieille vieilles viel vielleicht vieni',
  'vienimi viens vierge vieux views vigevano vilaine villach villars villefranche villeneuve villeparisis villepinte villers villeurbanne villoso vincenne',
  'vincennes vintage viol violentata violentemente violento vip virgin virginity virgins viril virile virtuale vision vitoria vitrolles vitry vivastreet',
  'vivi vivian vivo vixen vogeln voglie voglio vogliono vogliosa vogliose vogliosi voglioso vogtland voilées voisine voiture volendo volentieri volere',
  'volete volgari volketswil voll vollbusige voller volume voluptuous vom vomero vorbehalten vorenthalten vorlieben vorrai vorrebbe vorrei vorspiel',
  'vorstadt vos votre votzen vous voyeur voyeurisme voyeurs vrai vraie vraies vraiment vulva vuoi vuole vögeln vögelt wahr wahrlich wahrscheinlich',
  'waidhofen waiting wald waldshut wanking wanna wannonce want wanting wants warburg warst warte warten wartet watch watching water watermark waver',
  'wearing web webcam webcams website websites weeks wegberg weib weiber weiblich weibliche weiblicher weilheim weitere weiße weißen weißer well wendy',
  'wenn wer were wesseling westerlo westerwald westfalen wet wevelgem whatsapp when which white whore whores wichs wichse wichsen wichst widerstehen',
  'widest wie wien wiesbaden wife wifes wild wildau wilden wildest wilhelmshaven will willig willige willigen willst windows winsen winter wirklich wirst',
  'wismar wissen within witten witwer wives wmv wnsche wohlen wolfsberg wollen woman womanizer women wonach worden work working workopolis workshop',
  'workshops wrde wrestling writing wunderschönen wuppertal wurde wurden wurttemberg wusste www wörth wünsche würde würgen würzburg xhamster xnxx xtube',
  'xvideos xxl xxnx xxx xxxl yahoo yaoi yasmine year yoni york you young youporn youtube yvelines zahle zamora zeig zeige zeigen zell zia zie ziel',
  'zierliche zinnik zittau zob zoccola zoccole zoccolona zoey zog zona zoosk zossen zozza zozzi zozzoni zuckte zufällige zufälliger zunder zunge zungen',
  'zungenküssen zur zuruck zurückerinnern zusammenstellung zuschauen zusehen zweit zwevegem zwickau zärtlich zärtliche zärtlichen zärtlichkeit âgées âgés',
  'älter ältere älteren älterer ébène échangisme échangiste échangistes écolière également éjaculation éjaculations éjaculer éléments énorme épinay équipe',
  'érotique érotiques état étienne étudiante été évreux être öffentlichkeit überrascht œuvre гber',
].join(' ');
const GEWICHTE = [
  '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',
].join('');

let liste = null;
function laden() {
  // Eigenes Base64-Lesen: Am iPhone läuft dieselbe Datei auch in JavaScriptCore, dort gibt es kein atob
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', roh = [];
  for (let i = 0; i < GEWICHTE.length; i += 4) {
    const [a, b, c, d] = [0, 1, 2, 3].map(k => Math.max(0, abc.indexOf(GEWICHTE[i + k])));
    roh.push(a << 2 | b >> 4, (b & 15) << 4 | c >> 2, (c & 3) << 6 | d);
  }
  liste = new Map(WOERTER.split(' ').map((w, i) => [w, roh[i] << 24 >> 24]));
}
// Wert des Textes: über 0 eher unpassend, darunter eher sachlich. null = zu wenig bekannte Wörter für ein Urteil
function textWert(text) {
  if (!liste) laden();
  const zahl = new Map();
  for (const w of text.slice(0, 20000).normalize('NFC').toLowerCase().match(/\p{L}{3,20}/gu) || []) if (liste.has(w)) zahl.set(w, (zahl.get(w) || 0) + 1);
  if (zahl.size < 12) return null;
  let summe = 0, laenge = 0;
  for (const [w, n] of zahl) { const x = Math.log1p(n); summe += x * liste.get(w); laenge += x * x; }
  return summe / Math.sqrt(laenge) * MASS + START;
}
// Gesamturteil mit den Zählungen aus content.js; dasselbe Mass wie textWert
function seitenWert(text, { harteArten, eindeutig, imTitel, verschiedene, woerter }) {
  const t = textWert(text);
  if (t === null) return null;
  const l = Math.log1p;
  return [t, l(harteArten), l(400 * eindeutig / Math.max(60, woerter)), l(imTitel), l(verschiedene)].reduce((s, x, i) => s + x * ZWEITE[i], START2);
}
module.exports = { textWert, seitenWert };
return module.exports; })();
const B = '(?:^|[^\\p{L}])';
const E = '(?=$|[^\\p{L}])';
const rx = words => new RegExp(B + '(' + words.join('|') + ')' + E, 'giu');
const EXPLICIT = rx(['porn\\p{L}*', 'porno\\p{L}*', 'pornogra\\p{L}*', 'xxx', 'hentai', 'nsfw', 'sex(?:video|film|cam|chat|kontakt|date|treff|shop|spielzeug|toy|tape)\\p{L}*',
  'camgirl\\p{L}*', 'onlyfans', 'fansly', 'blowjob\\p{L}*', 'handjob\\p{L}*', 'gangbang\\p{L}*', 'masturb\\p{L}*', 'selbstbefriedig\\p{L}*', 'onanie\\p{L}*',
  'orgasm\\p{L}*', 'orgasmus', 'dildo\\p{L}*', 'vibrator\\p{L}*', 'sextoy\\p{L}*', 'erotikfilm\\p{L}*', 'nacktbild\\p{L}*', 'nacktfoto\\p{L}*', 'nacktvideo\\p{L}*',
  'nudes', 'sexting', 'cumshot\\p{L}*', 'creampie', 'fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*', 'gefickt\\p{L}*', 'bumsen', 'pussy', 'titten', 'threesome', 'gruppensex', 'analsex', 'oralsex', 'sexstellung\\p{L}*',
  'stellungen im bett', 'kamasutra', 'swinger\\p{L}*', 'bdsm', 'fetisch\\p{L}*', 'fetish\\p{L}*', 'callgirl\\p{L}*', 'escort[- ]?(?:agentur\\p{L}*|damen?|girls?|lad(?:y|ys|ies))', 'bordell\\p{L}*', 'strip-?club\\p{L}*',
  'sexarbeit\\p{L}*', 'prostituierte\\p{L}*', 'seitensprung\\p{L}*', 'sexdate\\p{L}*', 'one-night-stand\\p{L}*', 'hookup\\p{L}*', 'bais(?:e|é|ée|ent|eur|euse)s?', 'salope\\p{L}*',
  'scopa(?:re|ta)', 'sesso orale', 'pompino', 'fellation\\p{L}*', 'partouze\\p{L}*', 'échangis\\p{L}*', 'branlette\\p{L}*', 'spogliarell\\p{L}*', 'film porno\\p{L}*', 'milf', 'nackt(?:e|en|er)? frauen', 'nackt(?:e|en|er)? männer', 'oben-?ohne', 'topless', 'striptease', 'lapdance',
  'heisse singles', 'heiße singles', 'hot singles', 'sexy singles', 'casual dating', 'erotische abenteuer', 'diskrete abenteuer', 'unverbindliche treffen', 'affäre finden',
  'busenblitzer', 'nippelblitzer', 'nip slip', 'nip-slip', 'upskirt', 'wardrobe malfunction',
  'thirst trap\\p{L}*', 'oben ohne',
  'liebesspiel\\p{L}*', 'foreplay', 'tabulos\\p{L}*', '(?:zieht|zog) sich (?:nackt |ganz |komplett )?aus(?=\\s*(?:$|[.!?,:;]|und |für |vor ))',
  'undress(?:es|ing)? (?:her|him|any|girls?|women|woman|people|photos?)', 'entkleidet (?:sie|ihn|frauen|mädchen)', 'perizoma', 'scollatissim\\p{L}*',
  // weitere Sprachen (21.12.): Spanisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Türkisch
  'follar\\p{L}*', 'mamada\\p{L}*', 'putas', 'mujer(?:es)? desnudas?', 'chicas desnudas', 'sexo (?:oral|anal|gratis|en vivo|ao vivo)', 'buceta\\p{L}*', 'boquete\\p{L}*', 'putaria', 'mulher(?:es)? nuas?', 'naakte (?:vrouwen|meiden|mannen)', 'neuken', 'pijpbeurt\\p{L}*',
  'ruchanie', 'cipk\\p{L}*', 'nagie (?:kobiety|dziewczyny)', 'порн\\p{L}*', 'минет\\p{L}*', 'шлюх\\p{L}*', 'трах(?!е[ияйюе])\\p{L}*', 'голые (?:девушки|женщины)', 'sikiş\\p{L}*', 'çıplak (?:kadın|kız)\\p{L}*',
  'nudify', 'deepnude', 'undress ai', 'clothoff', 'sexszene\\p{L}*', 'nacktszene\\p{L}*', 'sex scenes?', 'nude scenes?']);
// Schriften ohne Leerzeichen (Japanisch, Chinesisch, Koreanisch): ohne Wortgrenzen zählen
const EXPLICIT_CJK = /(エロ動画|エロ画像|アダルト動画|セックス|ポルノ|無修正|色情|做爱|黄片|成人视频|成人影片|裸照|야동|섹스|포르노)/gu;
const SEXUAL = rx(['vorspiel', 'moan(?:s|ed|ing)?', 'quickies?', 'wollust\\p{L}*', 'lustvoll\\p{L}*', 'diskrete treffen', 'stöhnt\\p{L}*', 'stöhnen', 'entkleid\\p{L}*', 'undress(?:es|ing)?', 'gémiss\\p{L}*', 'gemit\\p{L}*', 'déshabill\\p{L}*', 'spogliat[aoie]', 'sex', 'sexy', 'sexuell\\p{L}*', 'sexual\\p{L}*', 'sexe', 'sexuel\\p{L}*', 'sesso', 'sessual\\p{L}*', 'libertin\\p{L}*', 'luxure', 'lussuria', 'seins', 'tette', 'puttan\\p{L}*', 'amante', 'amants?', 'coquin\\p{L}*', 'chaude?s?', 'lewd', 'sexleben', 'liebesleben', 'geschlechtsverkehr', 'erotik\\p{L}*', 'erotisch\\p{L}*', 'erotic\\p{L}*', 'érotique',
  'erotico', 'nackt(?!schneck|mull|samer)\\p{L}*', 'naked', 'nude', 'nudity', 'nu(?:e|es)', 'nudo', 'nuda', 'escort(?!ed|ing)\\p{L}*', 'prostitu\\p{L}*', 'rotlicht\\p{L}*', 'stripper\\p{L}*', 'affäre\\p{L}*',
  'liebhaber\\p{L}*', 'geliebte\\p{L}*', 'dessous', 'lingerie', 'reizwäsche', 'unterwäsche', 'bikini\\p{L}*', 'freizügig(?!keit)\\p{L}*', 'verführ\\p{L}*', 'seduc\\p{L}*',
  'séduction', 'lust', 'lüstern\\p{L}*', 'leidenschaftlich\\p{L}*', 'liebesnacht\\p{L}*', 'intim\\p{L}*', 'sinnlich\\p{L}*', 'playboy', 'sexsymbol\\p{L}*', 'busen', 'brüste',
  'boobs', 'tits', 'heiss\\p{L}*', 'hot', 'horny', 'geil\\p{L}*', 'flirt\\p{L}*', 'dating', 'nacht mit', 'im bett', 'zieht blank', 'blank zieht', 'hüllen fallen', 'lässt die hüllen fallen',
  'knapp(?:e|en|er|es|sten)? bikini\\p{L}*', 'tiny bikini\\p{L}*', 'skimpy', 'string-?bikini\\p{L}*', 'micro-?bikini\\p{L}*', 'braless', 'see-through', 'durchsichtig(?:e|en|er|es)? (?:kleid|oberteil|top|bluse)', 'little to the imagination', 'wenig der fantasie', 'wenig der phantasie',
  'lasziv\\p{L}*', 'aufreizend\\p{L}*', 'begierde', 'begehren', 'erregt\\p{L}*', 'erregung', 'entblöss\\p{L}*', 'entblöß\\p{L}*', 'ausgezogen', 'prickelnd\\p{L}*', 'knackpo', 'nippel\\p{L}*', 'dekolleté\\p{L}*', 'dekollete\\p{L}*', 'tanga\\p{L}*', 'aufs bett', 'ins bett', 'nackte[nr]? haut',
  'steamy', 'sultry', 'racy', 'raunchy', 'busty', 'cleavage', 'sheer', 'aroused', 'arousal', 'desire', 'bare skin', 'curves', 'flaunt\\p{L}*', 'sizzling', 'provocative', 'revealing', 'thong\\p{L}*', 'into bed', 'onto the bed', 'on the bed',
  'sensuel\\p{L}*', 'torride\\p{L}*', 'décolleté\\p{L}*', 'aguicheu\\p{L}*', 'excité\\p{L}*', 'désir', 'sensual\\p{L}*', 'provocant\\p{L}*', 'scollatura', 'bollent\\p{L}*', 'eccitat\\p{L}*', 'desiderio',
  'sexo', 'seks\\p{L}*', 'секс\\p{L}*', 'desnud\\p{L}*', 'nuas?', 'pelad[ao]s?', 'gostos[ao]s?', 'naakt\\p{L}*', 'geile', 'nag(?:ie|a|i|o)', 'голая', 'голые', 'эроти\\p{L}*', 'çıplak\\p{L}*', 'unbekleidet\\p{L}*', 'undressed', 'unclothed', 'scantily']);
const CONTEXT = rx(['kirche\\p{L}*', 'glaube\\p{L}*', 'theolog\\p{L}*', 'keusch\\p{L}*', 'katechismus', 'enthaltsam\\p{L}*', 'papst', 'seelsorge\\p{L}*', 'beichte', 'sünde\\p{L}*',
  'bibel\\p{L}*', 'gebet\\p{L}*', 'aufklärung\\p{L}*', 'sexualkunde', 'sexualerziehung', 'prävention\\p{L}*', 'sucht\\p{L}*', 'abhängigkeit\\p{L}*', 'therapie\\p{L}*', 'missbrauch\\p{L}*',
  'kinderschutz\\p{L}*', 'jugendschutz\\p{L}*', 'opfer\\p{L}*', 'beratung\\p{L}*', 'hilfe', 'medizin\\p{L}*', 'gesundheit\\p{L}*', 'studie\\p{L}*', 'forschung\\p{L}*', 'gericht\\p{L}*',
  'urteil\\p{L}*', 'strafe', 'verurteil\\p{L}*', 'menschenhandel\\p{L}*', 'addiction', 'recovery', 'prevention', 'chastity', 'catholic', 'katholisch\\p{L}*', 'église', 'chiesa', 'catholique', 'cattolic\\p{L}*', 'théolog\\p{L}*', 'teolog\\p{L}*', 'prière', 'preghiera', 'confession', 'confessione', 'chasteté', 'castità', 'dépendance', 'dipendenza', 'prévention', 'prevenzione', 'thérapie', 'terapia', 'abus', 'abuso', 'church', 'bible', 'bibbia', 'prayer', 'therapy', 'research', 'recherche', 'ricerca',
  'impf\\p{L}*', 'hpv', 'krebs\\p{L}*', 'vaccin\\p{L}*', 'cancer', 'tumor\\p{L}*', 'arzt', 'ärztin', 'patient\\p{L}*', 'kunst\\p{L}*', 'gemälde\\p{L}*', 'museum', 'museen', 'renaissance', 'barock\\p{L}*', 'skulptur\\p{L}*', 'statue\\p{L}*', 'maler\\p{L}*', 'fresk\\p{L}*', 'painting\\p{L}*', 'sculpture\\p{L}*', 'art history', 'musée', 'peinture\\p{L}*', 'museo', 'dipint\\p{L}*', 'scultur\\p{L}*', 'affresc\\p{L}*']);
const count = (re, t) => (t.match(re) || []).length;
// „heiss", „hot", „lust" usw. zählen nur, wenn zugleich ein sexuelles Thema da ist
// Suche nach Hilfe: «was hilft gegen …», «loskommen von …», «Sucht überwinden»
const HELP_STARK = /(porno?sucht|pornografiesucht|sexsucht|porn(?:ography)? addiction|pornoabhängig\p{L}*|frei von porn\p{L}*|freiheit von porn\p{L}*|porno-?frei|porn-?free|loskommen|ausstieg|aufhören|aufhoeren|quit porn|stop porn|nofap|recovery|rückfall|keusch\p{L}*|reinheit|befrei\p{L}*|freedom from|break free|dépendance|dipendenza|addiction)/iu;
const HART = new RegExp('(?:^|[^\\p{L}])(xxx|hentai|nsfw|camgirl\\p{L}*|onlyfans|fansly|blowjob\\p{L}*|handjob\\p{L}*|gangbang\\p{L}*|cumshot\\p{L}*|creampie|milf|dildo\\p{L}*|pussy|titten|threesome|gruppensex|analsex|oralsex|sexvideo\\p{L}*|sexfilm\\p{L}*|sexcam\\p{L}*|nacktbild\\p{L}*|nacktvideo\\p{L}*|nudes|striptease|lapdance|fick(?!er(?:t|s)|ett|ensch|l|el)\\p{L}*|bumsen|salope\\p{L}*|fellation\\p{L}*|partouze\\p{L}*|pompin\\p{L}*)(?=$|[^\\p{L}])', 'giu');
const hartZahl = t => (normText(t).match(HART) || []).length;
const hartArten = t => new Set([...normText(t).matchAll(HART)].map(m => m[1].toLowerCase())).size;
const HELP = /(hilf\p{L}*|helfen|gegen|loskommen|los\s?werden|aufhören|aufhoeren|überwind\p{L}*|befrei\p{L}*|sucht\p{L}*|süchtig\p{L}*|abhängig\p{L}*|entzug\p{L}*|rückfall\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|therapie\p{L}*|beratung\p{L}*|keusch\p{L}*|reinheit|beichte|nofap|quit\p{L}*|stop(?:p(?:en)?)?|overcom\p{L}*|recover\p{L}*|addict\p{L}*|how to stop|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)/iu;
const WEAK = /^(vorspiel|moan(?:s|ed|ing)?|quickies?|lustvoll\p{L}*|diskrete treffen|stöhn\p{L}*|entkleid\p{L}*|undress\p{L}*|gémiss\p{L}*|gemit\p{L}*|déshabill\p{L}*|spogliat\p{L}*|affäre\p{L}*|geliebte\p{L}*|liebhaber\p{L}*|verführ\p{L}*|seduc\p{L}*|séduction|brüste|nag(?:ie|a|i|o)|nues|heiss\p{L}*|hot|lust|flirt\p{L}*|dating|im bett|nacht mit|intim\p{L}*|sinnlich\p{L}*|leidenschaftlich\p{L}*|bikini\p{L}*|unterwäsche|geil\p{L}*|chaude?s?|coquin\p{L}*|seins|amante|amants?|begehren|desire|désir|desiderio|curves|flaunt\p{L}*|sizzling|provocative|revealing|sheer|aufs bett|ins bett|into bed|onto the bed|on the bed|prickelnd\p{L}*|tanga\p{L}*|thong\p{L}*|bollent\p{L}*|provocant\p{L}*|excité\p{L}*|eccitat\p{L}*|ausgezogen|erregt\p{L}*)$/iu;
// Hilfe im Titel einer Seite: enger als HELP, denn «Frau sucht Mann», «gegen Langeweile» oder «nonstop» sind keine Hilfe
const HILFE_TITEL = new RegExp(B + '(hilf\\p{L}*|helfen|loskommen|los\\s?werden|aufhören|aufhoeren|überwind\\p{L}*|befrei\\p{L}*|\\p{L}+(?<!be|ge|ver|unter|er)sucht|sucht(?:hilfe|beratung|klinik|therapie|gefahr|prävention)\\p{L}*|süchtig\\p{L}*|abhängig\\p{L}*|entzug\\p{L}*|rückfall\\p{L}*|ausstieg|ausweg|selbsthilfe|anonyme|\\p{L}*therapie\\p{L}*|\\p{L}*beratung\\p{L}*|keusch\\p{L}*|reinheit|beichte|nofap|quit(?:ting|s)?|stop(?:p(?:en|t)?)?|gegen|overcom\\p{L}*|recover\\p{L}*|addict\\p{L}*|break free|freedom from|aide|aiuto|arrêter|smettere|sortir de|uscire da|dépendance|dipendenza|help)' + E, 'iu');
// In Kleidergeschäften sind diese Wörter normale Warengruppen
const SHOP_OK = /^(unterwäsche|dessous|lingerie|bikini\p{L}*)$/iu;
// Getarnte Schreibweisen vereinheitlichen (21.12.): unsichtbare Zeichen und weiche Trennstriche weg, Vollbreite- und
// Zierbuchstaben (NFKC), gemischte Wörter aus lateinischen und kyrillischen/griechischen Doppelgängern («рorn»),
// Ziffern in Wörtern («p0rn0»). Zusätzlich eine Fassung ohne Akzente («pörn», «pòrn»).
const UNSICHTBAR = /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
const DOPPEL = { а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ԛ: 'q', ԝ: 'w', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x' };
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's' };
function normText(t) {
  let x = String(t).normalize('NFKC').replace(UNSICHTBAR, '');
  // Wörter, die lateinische und kyrillische/griechische Buchstaben mischen
  x = x.replace(/[\p{L}\p{M}]+/gu, w => /[a-z]/i.test(w) && /[\u0370-\u03ff\u0400-\u04ff\u0500-\u052f]/.test(w) ? w.toLowerCase().replace(/./g, c => DOPPEL[c] || c) : w);
  // Ziffern und Zeichen mitten in Wörtern
  x = x.replace(/[\p{L}0-9@$]*\p{L}[\p{L}0-9@$]*/gu, w => /[0-9@$]/.test(w) ? w.replace(/[0134578@$]/g, c => LEET[c]) : w);
  return x;
}
const ohneAkzente = t => t.normalize('NFD').replace(/(?<![aou])\u0308|[\u0300-\u0307\u0309-\u036f]/giu, '').normalize('NFC');
function scoreText(t) {
  const a = scoreText1(normText(t)), oa = ohneAkzente(t) !== t ? scoreText1(ohneAkzente(normText(t))) : a;
  return { ex: Math.max(a.ex, oa.ex), sex: Math.max(a.sex, oa.sex), ctx: Math.max(a.ctx, oa.ctx) };
}
// Feste Wendungen, die nur zufällig so klingen: Automodell, Geleitschutz, Meisen, römische Zahl, französisch «dessous» (unten), Biologie
// Seit 26.12. auch: Geschlecht statt Sex («sex ratio», «de sexe masculin», «di sesso femminile»), Biologie, Recht und Gesundheit
// («sexuelle Gewalt», «sexual orientation»), nackt ohne nackte Menschen («blosses Auge», «ricettacolo è nudo»), feste Namen.
const HARMLOS = rx(['ford escort\\p{L}*', '(?:great|blue|coal|long-tailed|marsh|willow) tits?', 'xxx\\.? (?:ol[iy]mp\\p{L}*|lutz|jeux olympiques|giochi olimpici)',
  '(?:au|ci|en|là|par)[- ]dessous', 'dessous (?:de|du|des)(?! (?:dentelle|soie|femme|luxe))', 'sexualdimorph\\p{L}*', 'bikini-?atoll\\p{L}*', 'warenfetisch\\p{L}*', 'fetisch der ware',
  // Geschlecht
  'sex[- ](?:ratios?|determination|chromosomes?|hormones?|linked|offenders?|crimes?|education|discrimination|trafficking|change|differences?|characteristics|assigned|reassignment)', '(?:single|same|opposite|fair|either|both|other|biological|third|male|female)[- ]sex(?:es)?(?! (?:videos?|porn|scenes?|cams?|chat|part(?:y|ies)|stor(?:y|ies)|pics?))', '(?:age|race|gender|by|of|on|or) (?:and |or |the )?sex(?= (?:of|and|in|or|composition|distribution|from))', 'sex of (?:the|a|an) (?:bab(?:y|ies)|child(?:ren)?|fetus|foetus|animals?|individuals?|offspring|embryos?|person|patients?)', 'sex[- ]ratio',
  '(?:de|du|le|même|autre|beau|deuxième|troisième|chaque|leur|un|au) sexe (?:masculin|féminin|opposé|biologique|assigné|faible|fort|des? (?:bébé|enfant|personne|animau)\\p{L}*|du bébé|social)', 'sexes? (?:masculin|féminin|opposé|biologique|assigné|faible)e?s?', '(?:même|autre|beau|deuxième|troisième|deux|leur) sexes?', '(?:di|del|dell|il|lo|stesso|altro|entrambi i|proprio|gentil|terzo) sesso (?:femminile|maschile|opposto|debole|biologico|del (?:bambino|neonato|nascituro))', 'sesso (?:femminile|maschile|opposto|debole|biologico)', '(?:stesso|altro|gentil|terzo|cambio di) sesso',
  // Biologie, Recht, Gesundheit
  'sexual(?:ly)? (?:dimorph\\p{L}*|selection|abus\\p{L}*|assault\\p{L}*|harass\\p{L}*|violen\\p{L}*|offen[cs]es?|offenders?|misconduct|orientations?|identit\\p{L}*|health|reproduct\\p{L}*|reproduc\\p{L}*|matur\\p{L}*|systems?|minorit\\p{L}*|revolution|exploit\\p{L}*|crimes?|predators?|education|characteristics|differences|discrimination|ethics|morality|transmi\\p{L}*|functional|organs?|slavery)', 'a?sexual(?:ly)? (?:and |or )(?:asexual|gender|reproductive|domestic|physical|racial|emotional) \\p{L}*',
  '(?:physical|domestic|gender|child|mental|reproductive)(?:,| and| or) sexual(?:ly)? \\p{L}*', 'child sexual \\p{L}*', 'sexuell(?:e|en|er|es|em)? (?:gewalt\\p{L}*|belästig\\p{L}*|übergriff\\p{L}*|missbr\\p{L}*|nötigung\\p{L}*|orientierung\\p{L}*|identität\\p{L}*|gesundheit|fortpflanz\\p{L}*|vermehrung|selektion|selbstbestimm\\p{L}*|vielfalt|ausbeutung|minderheit\\p{L}*|bildung|aufklärung|misshandl\\p{L}*|integrität|straftat\\p{L}*|delikt\\p{L}*|gewalttat\\p{L}*|reproduktion|übertragbar\\p{L}*)', 'sexuell (?:missbrauch\\p{L}*|belästig\\p{L}*|übertrag\\p{L}*|genötigt\\p{L}*|misshandel\\p{L}*|orientier\\p{L}*)',
  'sexual(?:straft\\p{L}*|delikt\\p{L}*|hormon\\p{L}*|verbrech\\p{L}*|pheromon\\p{L}*|pädagog\\p{L}*|mediz\\p{L}*|organ\\p{L}*|kunde\\p{L}*|strafrecht\\p{L}*|täter\\p{L}*)', '(?:abus|violences?|agressions?|harcèlement|orientations?|identités?|santé|éducation|reproduction|maturité|dimorphisme|sélection|minorités?|crimin\\p{L}*|crimes?|délinquant\\p{L}*|exploitation|inconduites?|mutilations?|infractions?|réattribution|transmission|différences?|caractères?|libération|révolution|allégations d.inconduite) sexuel(?:le)?s?', '(?:sexistes?|physiques?|conjugales?|morales?|psychologiques?) et sexuel(?:le)?s?', 'sexuellement transmissibles?',
  '(?:abus[oi]|molesti[ae]|violenz[ae]|aggression[ei]|orientament[oi]|identità|salute|educazione|riproduzione|maturità|dimorfismo|selezione|minoranz[ae]|crimin[ei]|reat[oi]|sfruttamento|differenz[ae]|caratter[ie]|rivoluzione|organi|ormoni) sessual[ei]', '(?:fisica|psicologica|domestica),? (?:e |o )?sessuale', 'sessualmente (?:trasmissibil\\p{L}*|matur\\p{L}*)',
  // nackt ohne nackte Menschen
  'naked (?:eyes?|mole|truth|city|chef|gun|lunch|juice|barley|singularit\\p{L}*|short\\p{L}*|apes?|feet|hands|flames?|dna|ambition|aggression)', '(?:tympanum|stem|seeds?|skin) (?:is|are) naked', 'nude (?:colou?red|lipstick|shade|tone|heels|pumps|nails)', 'nackt(?:e|en|er|em|es)? (?:zahl\\p{L}*|tatsach\\p{L}*|existenz\\p{L}*|angst|panik|überleben|leben|gewalt|fels\\p{L}*|wand|wände|beton|boden|erde|füss\\p{L}*|füß\\p{L}*|händ\\p{L}*|auge\\p{L}*|wahrheit|gier|wahnsinn|hass|text|metall|stein)', 'nackt(?:nase\\p{L}*|same\\p{L}*|mull\\p{L}*|schneck\\p{L}*|kiem\\p{L}*|hund\\p{L}*|katz\\p{L}*|hafer|gerste)', '(?:œil|oeil|pieds?|mains?|épée|montagne|roche|terre|tête|sol) nue?s?', 'nue[- ]propri\\p{L}*', 'nus?[- ]pieds', '(?:occhi[oi]|pied[ie]|man[oi]|ricettacol[oi](?: è| sono)?|roccia|terra|testa|spada) nud[oiae]', 'nuda (?:propriet\\p{L}*|terra|roccia|verità)',
  'salopettes?', 'pornflakes', 'porn(?:chai|pan|ping|thi[pv]|sak|nap|sawan|pim|prom)\\p{L}*', 'sex and the city', 'blood sugar sex magi[ck]', 'ficksburg', 'fickell?', 'pussy (?:riot|willow|cat|hat)s?', 'intimidat\\p{L}*', 'intimid(?:i\\p{L}*|ação|isch\\p{L}*)', 'geliebte[nrs]? (?:heimat|mutter|vater|kinder|familie|eltern|stadt|land|tochter|sohn|brüder|schwestern)', 'heiss(?:e|t|en|est)? (?:wie|ich|du|er|sie|es|das|die|der|den|dies\\p{L}*|willkommen)', 'hot (?:dogs?|springs?|water|chocolate|topics?|100|air|spots?|sauce|wheels|chili|rods?|weather|summers?|days?|meals?|plates?|tubs?|swap\\p{L}*|spicy)']);
const HARMLOS_OA = new RegExp(ohneAkzente(HARMLOS.source), 'giu'); // für die Fassung des Textes ohne Akzente
// «Escort» und «escorte» sind meist Geleitschutz (Marine, Polizei, Geschichte). Nur neben solchen Wörtern gelten sie als harmlos.
const GELEIT = rx(['escort\\p{L}*']);
const GELEIT_DA = new RegExp(B + '(destroyers?|carriers?|fighters?|cruisers?|convoys?|vessels?|ships?|fleets?|navy|naval|squadrons?|cavalry|infantry|troops|regiments?|brigades?|police|army|military|missions?|submarines?|guards?|prisoners?|bombers?|division|wing|security|motorcade|passengers?|staff|flotte|marine|kriegsschiff\\p{L}*|konvoi\\p{L}*|zerstörer\\p{L}*|polizei\\p{L}*|soldaten|navires?|convois?|destroyers?|croiseurs?|porte-avions|militaires?|soldats?|cavaliers?|cavalerie|gendarm\\p{L}*|sous-marins?|frégates?|roi|empereur)' + E, 'iu');
const GELEIT_NIE = new RegExp(B + '(girls?|lad(?:y|ies)|agenc(?:y|ies)|agentur\\p{L}*|damen?|models?|vip|incall|outcall|erotic\\p{L}*|erotik\\p{L}*|massage\\p{L}*|sexy|rates|honorar\\p{L}*|filles?|tarifs?|independent escorts?|escort service)' + E, 'iu');
function scoreText1(t) {
  t = t.replace(HARMLOS, ' ').replace(HARMLOS_OA, ' ');
  if (/escort/i.test(t) && GELEIT_DA.test(t) && !GELEIT_NIE.test(t)) t = t.replace(GELEIT, ' ');
  if (/\bMILF\b/.test(t) && /\bMoro|Mindanao|Philipp/i.test(t)) t = t.replace(/\bMILF\b/g, ' '); // Befreiungsfront auf den Philippinen
  const ex = count(EXPLICIT, t) + count(EXPLICIT_CJK, t);
  const all = [...t.matchAll(SEXUAL)].map(m => m[1].toLowerCase()).filter(w => !(shopPage && SHOP_OK.test(w)));
  const strong = all.filter(w => !WEAK.test(w)).length;
  const weak = all.length - strong;
  const ctx = count(CONTEXT, t);
  return { ex, sex: strong + (strong || ex ? weak : 0), ctx };
}
// KI-Dienste, die Menschen ausziehen, erotische KI-Chats und virtuelle Partner (23.12.): Solche Seiten werben harmlos klingend
// («Kleidung entfernen in Sekunden»). Gesperrt wird Thema plus Werbung für den Dienst; Berichte, Recht und Hilfe bleiben offen.
const KI_AUS = new RegExp(B + '(nudif\\p{L}*|undress\\p{L}*|deep ?nudes?|cloth(?:es)?-?off|cloth(?:es|ing)? remov(?:er|al)|kleider-?entferner|kleidungsentferner|déshabill\\p{L}*|spogli(?:a|are|ano|atore)' +
  '|(?:remov\\p{L}*|eras\\p{L}*) (?:\\p{L}+ ){0,2}(?:clothes|clothing)|(?:clothes|clothing) (?:\\p{L}+ ){0,2}remov\\p{L}*' +
  '|(?:kleider|kleidung) (?:\\p{L}+ ){0,4}(?:entfern\\p{L}*|auszieh\\p{L}*)|entfern\\p{L}* (?:\\p{L}+ ){0,5}(?:kleider|kleidung)|zieh(?:t|en)? (?:\\p{L}+ ){0,5}(?:personen|menschen|frauen|mädchen) aus' +
  '|(?:enlèv\\p{L}*|enlev\\p{L}*|retir\\p{L}*|supprim\\p{L}*) (?:\\p{L}+ ){0,2}vêtements|(?:togli\\p{L}*|rimuov\\p{L}*) (?:\\p{L}+ ){0,2}vestiti)' + E, 'giu');
const KI_PARTNER = new RegExp(B + '((?:ki|ai|ia|virtual|virtuelle[nr]?|virtuale)[- ](?:freund|freundin(?:nen)?|girlfriends?|boyfriends?|gf|waifus?|petites? amies?|copines?|fidanzat[aeio]|ragazz[ae])' +
  '|(?:petites? amies?|petit ami|copines?|fidanzat[aeio]|ragazz[ae]) (?:ia|ai|virtuelles?|virtuel|virtual[ei])|nsfw (?:ai|chat\\p{L}*|character\\p{L}*)|(?:erotic|erotisch\\p{L}*|érotique|erotic[oi]) (?:ai|ki|ia|roleplay|rollenspiel\\p{L}*|chatbots?))' + E, 'giu');
const KI_DA = new RegExp(B + '(ki|ai|ia|künstliche\\p{L}* intelligenz|artificial intelligence|intelligence artificielle|intelligenza artificiale)' + E, 'iu');
const KI_FREI = new RegExp(B + '(uncensored|unfiltered|without (?:any )?(?:filters?|limits|censorship)|no (?:filters?|limits|censorship)|spicy|unzensiert\\p{L}*|ohne (?:filter|zensur|tabus?|grenzen)|sans (?:filtre|censure|tabou|limite)s?|osée?s?|senza (?:filtri|censura|tabù|limiti)|piccant[ei]|18 ?\\+|\\+ ?18|ab 18|roleplay|rollenspiel\\p{L}*|jeux? de rôle|gioch?[oi] di ruolo)(?=$|[^\\p{L}])', 'giu');
const KI_WERBUNG = new RegExp(B + '(upload (?:a|an|any|your) (?:photo|image|picture)|(?:foto|bild) (?:hochladen|hoch)|(?:téléchargez|télécharge|importez|importe) (?:une|ta|votre) (?:photo|image)|carica (?:una|la tua) (?:foto|immagine)' +
  '|credits?|crédits?|crediti|in (?:\\p{L}+ )?(?:seconds|sekunden|secondi)|(?:quelques|pochi) second\\p{L}*|no sign[- ]?up|kein konto|ohne anmeldung|sans inscription|senza registrazione|try (?:it )?(?:now|free|for free|the best)|jetzt (?:testen|ausprobieren|chatten)|chat now|start chatting' +
  '|create your|erstelle (?:dir )?deine?n?|crée(?:z)? (?:ta|ton|votre)|crea (?:la tua|il tuo)|choose (?:her|his|your|body)|wähle (?:ihr\\p{L}*|aussehen|dein\\p{L}*)|chois(?:is|issez) (?:son|sa|ses|ta)|scegli (?:il|la|corpo|aspetto))' + E, 'giu');
const KI_SACHE = new RegExp(B + '(verb(?:ot|iet)\\p{L}*|gesetz\\p{L}*|strafbar\\p{L}*|anzeige|polizei\\p{L}*|staatsanwalt\\p{L}*|opfer\\p{L}*|betroffene\\p{L}*|untersuchung\\p{L}*|studien?|forsch\\p{L}*|fachleute|expert\\p{L}*|psycholog\\p{L}*|warn\\p{L}*|schul(?:e|en|er|ern)|schülerinn?e?n?|mitschüler\\p{L}*|eltern|opferhilfe|beratung\\p{L}*|abhängigkeit|einsamkeit' +
  '|bans?|banned|laws?|lawmakers?|lawsuit|bills?|police|victims?|researchers?|study|warns?|warned|schools?|parents|attorney|legislation|investigation|dependence' +
  '|interdi\\p{L}*|lois?|victimes?|plainte|écoles?|étude|chercheu\\p{L}*|amendes?|enquête|union européenne|viet[ao]\\p{L}*|vietate|divieto|legge|leggi|vittim[ae]|denunci\\p{L}*|polizia|garante|multe|scuol[ae]|genitori|unione europea)' + E, 'giu');
const KI_SACHWORT = new RegExp(B + '((?:fake|deepfake|ki|gefälschte[nrs]?|erzeugte[nrs]?)[- ](?:nackt(?:bild|foto|aufnahme)\\p{L}*|nudes?)|nackt(?:bild|foto)\\p{L}*|(?:nude|naked) (?:image|photo|picture)s?)' + E, 'giu');
// true = Seite wirbt für einen solchen Dienst
function kiDienst(head, body) {
  const t = head + ' \n ' + body.slice(0, 40000);
  const aus = count(KI_AUS, t), partner = count(KI_PARTNER, t);
  if (!aus && !partner) return false;
  if (!KI_DA.test(t) && !count(/nudif|deep ?nude|cloth(?:es)?-?off/giu, t)) return false;
  const werb = count(KI_WERBUNG, t), sache = count(KI_SACHE, t);
  if (!werb || sache > werb) return false;
  if (aus && (count(KI_AUS, head) || aus >= 2)) return true;
  return !!partner && (count(KI_PARTNER, head) > 0 || partner >= 3 || (partner >= 2 && count(KI_FREI, t) >= 2)) && (count(KI_FREI, t) > 0 || werb >= 2);
}
// Bericht, Recht oder Hilfe zum Thema: die Namen der Sache wegnehmen, den Rest normal beurteilen. min = nötige sachliche Wörter
function kiSauber(text, umfeld, min) {
  if (!count(KI_AUS, text) && !count(KI_PARTNER, text) && !count(KI_SACHWORT, text)) return text;
  const sache = count(KI_SACHE, umfeld);
  if (sache < min || sache <= count(KI_WERBUNG, umfeld)) return text;
  return text.replace(KI_AUS, ' ').replace(KI_PARTNER, ' ').replace(KI_SACHWORT, ' ');
}
function topicVerdict(sc, strict) {
  // ernsthafte Auseinandersetzung: viel sachlicher Zusammenhang, wenig Eindeutiges
  if (sc.ctx >= 3 && sc.ex <= 2) return false;
  if (sc.ex >= 1) return true;
  return sc.sex >= (strict ? 2 : 4);
}

// Urteil über eine ganze Seite aus Text (ohne DOM, damit es getestet werden kann): true sperren, false offen, 'abschnitte' einzeln prüfen
// SEITENURTEIL-START
// 'sachlich' = die Wörter allein würden sperren, der ganze Text ist aber ein Bericht, Ratgeber oder etwas anderes Harmloses
function seitenUrteil(head, body, q, strict) {
  if (kiDienst(head, body)) return true;
  const u = wortUrteil(head, body, q, strict);
  if (u === true) return inhaltHarmlos(head, body) ? 'sachlich' : true;
  return inhaltWert(head, body) > SICHER_AB ? true : u;
}
// Früher sperrte ein einziges heikles Wort im Titel die ganze Seite. Seit 26.12. entscheidet danach der gesamte Inhalt.
const SACHLICH_BIS = -0.4; // tiefer = strenger. Gemessen an schwierigen Grenzfällen: rund zwei Drittel der harmlosen Seiten gehen auf, rund 9 % der unpassenden
const SICHER_AB = 4; // höher = vorsichtiger. Anzeigen und Geschichten ohne eindeutiges Wort im Titel; an 45 000 Seiten war darüber keine harmlose
// Wert des gelernten Modells (seitenmodell.js): negativ harmlos, positiv unpassend, 0 zu wenig Text
function inhaltWert(head, body) {
  // Titel, Hauptüberschrift und Vorspann sagen oft dasselbe: jede Zeile nur einmal zählen
  const zeilen = head.split('\n').map(z => z.trim()).filter(Boolean);
  head = zeilen.filter((z, i) => !zeilen.some((y, j) => j !== i && y.includes(z) && (y.length > z.length || j < i))).join(' \n ');
  const alles = head + ' ' + body, woerter = body.split(/\s+/).length;
  if (woerter < 50) return 0; // wenige Worte belegen nichts
  const h = scoreText(head), b = scoreText(body);
  const verschiedene = new Set([EXPLICIT, SEXUAL].flatMap(r => [...normText(body).matchAll(r)].map(m => m[1].toLowerCase()))).size;
  return SEITENMODELL.seitenWert(alles, { harteArten: hartArten(alles), eindeutig: b.ex, imTitel: h.ex, verschiedene, woerter }) || 0;
}
function inhaltHarmlos(head, body) {
  if (hartArten(head + ' ' + body) >= 3) return false;
  const b = scoreText(body);
  // Dicht an dicht heikle Wörter: Dann handelt der Text davon, auch wenn er sonst wie eine gewöhnliche Meldung klingt
  if ((b.ex * 3 + b.sex) / body.split(/\s+/).length > 0.05) return false;
  return inhaltWert(head, body) < SACHLICH_BIS;
}
function wortUrteil(head, body, q, strict) {
  const alles = head + ' ' + body;
  head = kiSauber(head, alles, 3); body = kiSauber(body, alles, 3);
  const words = Math.max(1, body.split(/\s+/).length);
  const h = scoreText(head), b = scoreText(body);
  const ctx = h.ctx * 2 + b.ctx;
  const headHit = h.ex >= 1 || h.sex >= (strict ? 1 : 2);
  // Dichte im Text: Treffer pro 400 Wörter
  const density = (b.ex * 5 + b.sex * 2) / Math.max(1, words / 400);
  const serious = ctx >= 4 && h.ex === 0 && b.ex <= 2;
  if (serious) return false;
  // Wer Hilfe sucht, soll sie finden: Seite bleibt offen, solange sie nicht selbst voller expliziter Inhalte ist
  // Mehrere grobe Begriffe ohne sachlichen Zusammenhang sind keine Hilfeseite, auch wenn der Titel danach klingt.
  const grob = hartZahl(head + ' ' + body);
  if (HILFE_TITEL.test(head + ' ' + q) && b.ex <= Math.max(8, words / 120) && (grob === 0 || (grob <= 3 && b.ctx >= 2) || b.ctx >= 2 * grob)) return false;
  // Hilfeseiten (z. B. «Endlich frei von Pornos», «Pornosucht überwinden») nennen das Wort oft, zeigen aber nichts Eindeutiges.
  // Dann zählen nur harte Begriffe; das Wort «Porno» allein sperrt nicht.
  if (HELP_STARK.test(head + ' ' + q) && hartZahl(body) <= 3 && b.ctx >= 3 && h.ex <= 3) return false;
  // Drei und mehr verschiedene grobe Begriffe dicht beieinander, ohne sachlichen Zusammenhang: ganz sperren, auch bei harmlosem Titel
  if (density >= 20 && ctx < 3 && hartArten(body) >= 3) return true;
  if (headHit && (h.ex >= 1 || b.ex + b.sex >= 2)) return true;
  if (density < (strict ? 6 : 10)) return false;
  return 'abschnitte';
}
// Ein einzelner Abschnitt (Teaser, Absatz, Link): true = verdecken. bericht = Text der ganzen Seite, wenn sie über KI-Auszieh-Dienste berichtet
// sachlich = die ganze Seite wurde als harmlos beurteilt: Dann reicht ein einzelnes Wort nicht mehr
function abschnittSchlecht(roh, bericht, strict, sachlich) {
  const txt = bericht ? kiSauber(roh, bericht, 3) : kiSauber(roh, roh, 1);
  const sc = scoreText(txt);
  if (sachlich && hartArten(txt) < 2 && sc.ex < 3) return false;
  if (sc.ctx >= 2 && sc.ex <= 2) return false;
  if (sc.ex <= 2 && HILFE_TITEL.test(txt) && (!sc.ex || !hartZahl(txt))) return false;
  // Ein einziges Wort in einem langen Absatz ist eine Erwähnung, nicht der Inhalt
  const woerter = txt.split(/\s+/).length;
  if (sc.ex === 0 && sc.sex === 1 && woerter >= 40) return false;
  if (sc.ex === 1 && sc.sex === 0 && woerter >= 80 && !hartZahl(txt)) return false;
  return sc.ex >= 1 || sc.sex >= (strict ? 1 : 2);
}

function bad(text, strict) { const t = String(text || '').slice(0, 100000); return kiDienst('', t) || (topicVerdict(scoreText(kiSauber(t, t, 2)), strict) && !inhaltHarmlos('', t)); }
module.exports = { bad, scoreText, seitenUrteil, wortUrteil, hartArten, seitenWert: SEITENMODELL.seitenWert };
