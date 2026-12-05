export const CATS = ['projets', 'films', 'collaborations', 'apropos'];
export const DATA = {
projets: { label: 'Projets', items: [
 { id: 'wxp', title: 'It reminds me of Windows XP background', meta: '2025 - EN COURS', p: ['<em>Images à ajouter.</em>'] },
 { id: 'vestiges', title: 'Vestiges en forêt de Soultz', meta: '2025', p: [
  '<em>"Il est neuf heures et quart. À moitié endormi, je suis avachi sur le siège passager de la Berlingo phase III de Bertrand, le forestier de Soultz-Haut-Rhin. Les chemins bosselés de la forêt vosgienne font chanter la carrosserie, étouffant alors les voix de Radio Alsace avec l’aide complice de la clim hurlante.</em>',
  '<em>Le vacarme s’arrête d’un coup, Bertrand a coupé le moteur. Il me dit de descendre car il veut me montrer quelque chose qui pourrait m’intéresser. Michael est comme ça, il fait partie de ces gens conduits par le partage. Depuis deux mois nous arpentons sa forêt de long en large. Je dis « sa » forêt parce que cette forêt, c’est un peu la sienne à l’entendre. C’est vrai qu’il est le seul à la connaître. Depuis deux mois il me conduit d’arbre en arbre dans le but de m’apprendre son métier, quitte à en oublier sa propre mission. Un coup nous allions voir les vestiges d’une charbonnière, un coup nous allions rendre visite à un bosquet d’espèces rares, le jour d’après nous nous arrêtions voir un obus encore intact gisant à même le sol.</em>',
  '<em>Je le suis en contrebas de la piste, les rameaux gelés de hêtre me fouettent le visage. Je relève les yeux et devant moi, une cavité sous la forêt, l’entrée d’un antre soutenue par des piliers de béton. Je m’approche, c’est un bunker grignoté par le temps. Recouvert d’humus, croulant sous l’herbe, il git, impassible face aux racines des bouleaux qui le lacèrent. Bertrand me raconte que c’est une entrée parmi d’autres à un réseau de bunkers traversant la montagne, tous reliés par des tunnels creusés dans la roche. Il blague en me demandant de ne pas enregistrer de point GPS alors même que je m’apprêtais à le faire dans son dos. Une fois repartis, je pointe quand même sur la carte.</em>',
  '<em>Après cela, chaque semaine, Bertrand me montrait dès que l’on pouvait les entrées de ce mystérieux réseau, sans se douter que j’allais mener l’enquête. Sans vraiment savoir pourquoi, il m’apparut la nécessité absolue de cartographier ce réseau de ruines. Faire surgir le squelette d’une empreinte lointaine et irréversible des humains."</em>'] },
 { id: 'fgst', title: 'FGST - Forest Graphical Simulation Tool', meta: '2023 - EN COURS', p: [
  '\'FGST\' est un outil de simulation graphique de forêt. C\'est une application qui permet de génerer un environnement et de simuler le développement de populations d\'arbres à l\'interieur de celui-ci.',
  'L\'idée vient de mes enquêtes sur la façon dont les personnes lisent le paysage et les écosystemes forestiers, notamment dans la communeauté scientifique de la simulation forestière. J\'ai pensé qu\'il serait utile et didactique de créer un outil qui permet à tout le monde d\'explorer sa façon de lire le paysage forestier. L\'utilisateur peut créer une simulation en choisissant les variables qu\'il veux comme la répartitions des espèces, la densité, la lattitude etc.',
  'Grâce aux données statistiques et au rendu 3D, le logiciel permet de comprendre les choix de sylviculture future et leurs impactes vis à vis du déreglement climatique. Un aspect que j\'essaierai de développer dans le futur est celui qui permetterai à l\'utilisateur de prendre le control des variables de l\'environnement pour les lier à des informations extérieurs (software ou hardware). Dès lors, N\'importe qui ayant une approche artistique pourrait créer des travaux génératifs liés à la forêt par exemple une performance sonore modélisant le son par une forêt.'],
  links: [['Voir le développement sur GITHUB', 'https://github.com/BriacNaux/FGST']] },
 { id: 'ips', title: 'Prototype de décodeur linguistique d\'Ips Typographus', meta: '2023 - EN COURS', p: [
  'Ce projet est la tentative plus ou moins absurde de trouver une logique dans les mysterieux motifs des galleries d\'insectes mangeurs de bois. Aujourd\'hui, les Epicéa d\'Europe meurent de faiblesse face au changement climatique et le coléoptère Ips Typographus connait une pullulation exponentielle.',
  'Cette machine tente de lire une phrase dans un tronc d\'Epicea scolyté. Elle est composée de plusieurs parties software et hardware. C\'est essentiellement une caméra sur un rail actionné par un moteur. L\'image du bois est traitée et analysée pour décoder un message, imprimée par la suite sur une imprimante thérmique hackée.',
  'L\'objectif actuel est de programmer des scolytes virtuelles capables de retrouver le bon chemin que le vrai scolyte a préalablement réalisé. Cela ressemble à une turtle programmée qui imite l\'insecte réel.'] },
 { id: 'inventaire', title: 'Inventaire de paysages forestiers', meta: '2018 - EN COURS', p: [
  '<em>Séries : Bretagne (Guémené-sur-Scorff, Brillac, lac de Guerlédan) · Fatras, Slovaquie (Blatnica, Ostrá, Stoh, Chleb, Kráľovany) · Vosges (Munster, Metzeral, Sainte-Marie-aux-Mines, Lapoutroie, Schirmeck, Lutzelhouse) · Massif des Alpes (La Grave, Sallanches, lac de Joux, montagne de Lure).</em>'] },
 { id: 'sonneurs', title: 'Les maîtres sonneurs', meta: '2022', p: [
  'Tiennet et Huriel, les deux personnages principaux des Maîtres sonneurs, écrit en 1853 par George Sand, jouent en ligne à Farm Simulator 2011. Tiennet se borne à faire des dessins fractals dans son champ avec son tracteur tandis qu’Huriel le met au défi d’abandonner sa routine pour s’installer dans la forêt.',
  'Le projet est une première tentative d\'installation programmée. Le tracteur de Tiennet est programmé à partir d\'algorithmes de Lindenmayer. Huriel envoi des extraits du livre de temps en temps sur le chat du serveur. Les deux bots on été programmé avec la library pyAutoGUI.'] }
]},
films: { label: 'Films', items: [
 { id: 'waldganger', title: 'Waldgänger Forever', meta: '35" · 2025', p: [
  'Ruben Meyer se prend un arbre en voiture. Contraint de s\'aventurer dans la forêt, il va faire la rencontre de Hubert Schaeffer, vieux loup solitaire tourmenté par l\'éternité.',
  'Moyen-métrage hybride, Waldgänger Forever invite à observer et s\'interroger sur l\'espace forestier et ceux qui y vivent.',
  '<em>Réalisation et montage :</em> Briac Naux<br><em>Première caméra :</em> Matthéo Van Pruyssen<br><em>Seconde caméra :</em> Louna Tournier--Petitcolas<br><em>Son :</em> Esteban Capron<br><em>Assistant·es réalisateur :</em> Noa Jacquin, Marius Guandalini<br><em>Régie :</em> Amandine Bras',
  'Avec le <b>soutien</b> de la HEAR et de la région Grand-Est. En <b>collaboration</b> avec le lycée agricole de Roanne-Noirétable.',
  'Lauréat du prix des étudiants en art au festival <b>SiCinéma</b>.'] },
 { id: 'hockenheimring', title: 'Hockenheimring Forever', meta: '21" · 2021', p: [
  'Ce film est une enquête sur le sport automobile junior en Allemagne, le circuit d’Hockenheimring et la mort tragique de Jim Clark, grand pilote de F1 dans les années 60.',
  'Entre rapport à la mort et excitation du sport auto, ce film tente de faire le portrait d\'une pratique qui se retrouve seule face au monde comme un magicien dépressif et alcoolique qui se retrouve sans clients dans une ruralité motorisée.',
  '<em>Réalisation et montage :</em> Briac Naux<br><em>Caméra et prise de son :</em> Arthur Gauthier'] },
 { id: 'quasar', title: 'Quasar à besoins d\'aide', meta: '14" · 2021', p: [
  'Quasar est employé au cadastre intergalactique pour la République Intergalactique Française (RIF). Ce-dernier, après un retrait de permis causé par un excès de vitesse sur l’hyper-tronçon entre Uras et Caen III doit faire appel à Dante, une vieille amie, pour aller au travail.',
  'Ce film en animation 3D explore le concept d\'artefact et la valeur spirituelle que l\'on peut conférer à des objets du quotidien.'] }
]},
collaborations: { label: 'Collaborations', items: [
 { id: 'tim-topic', title: 'Tim Topić - Nothing Seemed more real than when concrete dug into my palm as i fell', meta: '', p: [
  'Production d\'un algorithme sonore Supercollider pour l\'artiste slovène Tim Topić. Ce dernier génère des compositions sonores utilisées dans une installation photo abordant l\'espace urbain et la mémoire.'],
  links: [['Description détaillée', 'https://www.instagram.com/p/C0_SIYXtr0j/?img_index=1']] },
 { id: 'enzo-pernet', title: 'Enzo Pernet - Vous revez de grandes étendues bleues ?', meta: '', p: [
  'Cette installation interactive est une collaboration avec l\'artiste français Enzo Pernet. Partant du concept de photomaton, elle est aussi une sorte de cheval de Troie servant à spammer une grande société de production de cinéma française.',
  'A l’aide d’un logiciel programmé en python, les spectateurs et spectatrices peuvent réaliser une photo d’eux devant des fonds peu habituels (pôle emploi, parking de Auchan...) et ainsi nourrir une gigantesque lettre de recommandation pour un des scénario en écriture d’Enzo Pernet.'] },
 { id: 'maxence-stamatiadis', title: 'Maxence Stamatiadis - Rue Philippe Ferrieres', meta: '', p: [
  'Modélisation et production de séquences 3D pour le film de Maxence Stamatiadis \'\'Rue Philippe Ferrieres\'\'. Les séquences sont essentiellement produites avec Blender.'],
  links: [['Page du film', 'https://www.kidam.net/films/ruephilippeferrieres/']] }
]},
apropos: { label: 'À propos', items: [
 { id: 'apropos', title: 'À propos', meta: '', p: [
  'J\'enquête sur les aménagements du territoires à travers des films et des projets numériques. Tout les films peuvent être demandé par mail.',
  '<b>Contact</b> : briac.naux@hotmail.fr',
  '<b>// Expositions / Group Shows</b><br>2025 / R.A.S : Retour aux sources - CRAC Alsace, Altkirch<br>2024 / La bourse aux rêves - Le DOC, Paris<br>2023 / Intermedia winter semester exhibition - AFAD, Bratislava<br>2023 / Toute sortie est définitive - Espace Gantner, Bourrogne<br>2022 / Je ne reviens jamais sur mes pas - La Chaufferie, Strasbourg<br>2021 / Je file, bon courage, à bientôt - Syndicat potentiel, Strasbourg',
  '<b>// CV</b><br>2025 - Actuellement / Technicien d\'Inventaire forestier, IGN, DT Sud-Ouest<br>2023 - 2025 / DNSEP - Haute Ecole des Arts du Rhin, Strasbourg<br>2023 - 2025 / BTS Gestion Forestiere - Institut-Agro, Dijon<br>2020 - 2023 / DNA - Haute Ecole des Arts du Rhin, Strasbourg'] }
]}
};
