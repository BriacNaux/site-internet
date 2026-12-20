// Contenu du site. Pour ajouter / modifier un projet : un bloc { id, title, meta, img, p, links }.
//  - img : préfixe des photos dans src/img (ex. 'MIL' => MIL_1.webp, MIL_2.webp ...). Les photos s'affichent dans l'ordre des numéros.
//  - p   : paragraphes (HTML autorisé : <em>, <b>, <br>)
export const CATS = ['projets', 'films', 'collaborations', 'apropos'];
export const DATA = {
projets: { label: 'Projets', items: [
 { id: 'millionieme', title: 'À l\'échelle du millionième', meta: '2026', img: 'MIL', p: [
  'Cette installation a servi de support de conférence lors de l\'exposition « Tout doit disparaître » au Parti, à Grenade, en novembre 2026. Jules Calage, enseignant-chercheur à l\'EHESS, y intervenait sur le productivisme dans les espaces ruraux.',
  'L\'installation est composée de plusieurs cartes qui permettent de saisir les enjeux d\'exploitation des environs de Grenade. On peut également visionner des vlogs d\'un mystérieux youtubeur sillonnant les entrepôts logistiques et les zones commerciales du Nord-Toulouse.'] },
 { id: 'vaporwave-rock', title: 'Vaporwave rock', meta: '2026', img: 'VAP', p: [
  'Dans le centre commercial, un faux rocher diffuse des publicités et, quelquefois, la présentatrice météo raconte les mouvements de l\'atmosphère.'] },
 { id: 'wxp', title: 'It reminds me of Windows XP background', meta: '2025 - en cours', img: 'WXP', p: [] },
 { id: 'molloy', title: 'Molloy', meta: '2025', img: 'MOL', p: [
  '<em>« Finalement je descendis de selle, gagnai en sautillant le fossé et m\'y couchai, à côté de ma bicyclette. Je m\'y couchai de tout mon long, les bras en croix. La blanche aubépine se penchait sur moi, malheureusement je n\'aime pas l\'odeur de l\'aubépine. Dans le fossé l\'herbe était épaisse et haute, j\'enlevai mon chapeau et ramenai les longues tiges feuillues tout autour de mon visage. Alors je sentais la terre, l\'odeur de la terre était dans l\'herbe, que mes mains tressaient sur mon visage, de sorte que j\'en fus aveuglé. »</em>',
  '<em>— Samuel Beckett, Molloy, 1951</em>'] },
 { id: 'vestiges', title: 'Vestiges de la forêt de Soultz', meta: '2025', img: 'SOU', p: [
  '<em>« Il est neuf heures et quart. À moitié endormi, je suis avachi sur le siège passager de la Berlingo phase III de Bertrand, le forestier de Soultz-Haut-Rhin. Les chemins bosselés de la forêt vosgienne font chanter la carrosserie, étouffant les voix de Radio Alsace avec l\'aide complice de la clim hurlante.</em>',
  '<em>Le vacarme s\'arrête d\'un coup, Bertrand a coupé le moteur. Il me dit de descendre car il veut me montrer quelque chose qui pourrait m\'intéresser. Bertrand est comme ça, il fait partie de ces gens conduits par le partage. Depuis deux mois nous arpentons sa forêt de long en large. Je dis « sa » forêt parce que cette forêt, c\'est un peu la sienne à l\'entendre. C\'est vrai qu\'il est le seul à la connaître. Depuis deux mois il me conduit d\'arbre en arbre dans le but de m\'apprendre son métier, quitte à en oublier sa propre mission. Un coup nous allions voir les vestiges d\'une charbonnière, un coup nous allions rendre visite à un bosquet d\'espèces rares, le jour d\'après nous nous arrêtions voir un obus encore intact gisant à même le sol.</em>',
  '<em>Je le suis en contrebas de la piste, les rameaux gelés de hêtre me fouettent le visage. Je relève les yeux et devant moi, une cavité sous la forêt, l\'entrée d\'un antre soutenue par des piliers de béton. Je m\'approche, c\'est un bunker grignoté par le temps. Recouvert d\'humus, croulant sous l\'herbe, il gît, impassible face aux racines des bouleaux qui le lacèrent. Bertrand me raconte que c\'est une entrée parmi d\'autres à un réseau de bunkers traversant la montagne, tous reliés par des tunnels creusés dans la roche. Il blague en me demandant de ne pas enregistrer de point GPS alors même que je m\'apprêtais à le faire dans son dos. Une fois repartis, je pointe quand même sur la carte.</em>',
  '<em>Après cela, chaque semaine, Bertrand me montrait dès que l\'on pouvait les entrées de ce mystérieux réseau, sans se douter que j\'allais mener l\'enquête. »</em>',
  '<em>— Soultz-Haut-Rhin, janvier 2025</em>'] },
 { id: 'ips', title: 'Décodeur linguistique d\'Ips Typographus', meta: '2023', img: 'ITD', p: [
  'Ce projet est la tentative plus ou moins absurde de trouver une logique dans les mystérieux motifs des galeries d\'insectes mangeurs de bois. Aujourd\'hui, les épicéas d\'Europe meurent de faiblesse face au changement climatique et le coléoptère Ips typographus connaît une pullulation exponentielle.',
  'Cette machine tente de lire une phrase dans un tronc d\'épicéa scolyté. C\'est essentiellement une caméra sur un rail actionné par un moteur. L\'image du bois est traitée et analysée pour décoder un message, imprimé ensuite sur un ticket de caisse.'] },
 { id: 'sonneurs', title: 'Les maîtres sonneurs', meta: '2022', img: 'FS', p: [
  'Tiennet et Huriel, les deux personnages principaux des <i>Maîtres sonneurs</i>, roman écrit en 1853 par George Sand, jouent en ligne à Farm Simulator 2011. Tiennet se borne à faire des dessins fractals dans son champ avec son tracteur tandis qu\'Huriel le met au défi d\'abandonner sa routine pour s\'installer dans la forêt.',
  'Dans cette installation programmée, le tracteur de Tiennet est piloté par des algorithmes de Lindenmayer. Huriel envoie de temps en temps des extraits du livre de George Sand sur le chat du serveur.'] }
]},
films: { label: 'Films', items: [
 { id: 'waldganger', title: 'Waldgänger Forever', meta: '35" · 2025', img: 'DP', p: [
  'Ruben Meyer se prend un arbre en voiture. Contraint de s\'aventurer dans la forêt, il va faire la rencontre de Hubert Schaeffer, vieux loup solitaire tourmenté par l\'éternité.',
  'Moyen-métrage hybride, <i>Waldgänger Forever</i> invite à observer et à s\'interroger sur l\'espace forestier et ceux qui y vivent.',
  '<b>Réalisation et montage :</b> Briac Naux<br><b>Première caméra :</b> Matthéo Van Pruyssen<br><b>Seconde caméra :</b> Louna Tournier--Petitcolas<br><b>Son :</b> Esteban Capron<br><b>Assistant·es réalisateur·ices :</b> Noa Jacquin, Marius Guandalini<br><b>Régie :</b> Amandine Bras',
  'Avec le <b>soutien</b> de la HEAR et de la région Grand Est. En <b>collaboration</b> avec le lycée agricole de Roanne-Noirétable.',
  'Lauréat du prix des étudiants en art au festival <b>SiCinéma</b>.'] },
 { id: 'hockenheimring', title: 'Hockenheimring Forever', meta: '21" · 2021', img: 'HRF', p: [
  'Ce film est une enquête sur le sport automobile junior en Allemagne, le circuit d\'Hockenheimring et la mort tragique de Jim Clark, grand pilote de F1 dans les années 1960.',
  'Explorant notre rapport cathartique à la mort, ce film tente de faire le portrait d\'une pratique qui se retrouve seule face au monde, comme un magicien dépressif et alcoolique sans clients dans une ruralité motorisée.',
  '<b>Réalisation et montage :</b> Briac Naux<br><b>Caméra et prise de son :</b> Arthur Gauthier'] },
 { id: 'quasar', title: 'Quasar à besoins d\'aide', meta: '14" · 2021', img: 'QABA', p: [
  'Quasar est employé au cadastre intergalactique pour la République Intergalactique Française (RIF). Après un retrait de permis causé par un excès de vitesse sur l\'hyper-tronçon entre Uras et Caen III, il doit faire appel à Dante, une vieille amie, pour aller au travail.',
  'Ce film en animation 3D explore le concept d\'artefact et la valeur spirituelle que l\'on peut conférer à des objets du quotidien.'] }
]},
collaborations: { label: 'Collaborations', items: [
 { id: 'tim-topic', title: 'Tim Topić - Nothing Seemed more real than when concrete dug into my palm as i fell', meta: '', img: 'TT', p: [
  'Production d\'un algorithme sonore SuperCollider pour l\'artiste slovène Tim Topić. Ce dernier génère des compositions sonores utilisées dans une installation photo qui questionne l\'espace urbain et la mémoire.'],
  links: [['Description détaillée', 'https://www.instagram.com/p/C0_SIYXtr0j/?img_index=1']] },
 { id: 'enzo-pernet', title: 'Enzo Pernet - Vous rêvez de grandes étendues bleues ?', meta: '', img: 'VDGEB', p: [
  'Cette installation interactive est une collaboration avec l\'artiste français Enzo Pernet. Partant du concept de photomaton, elle permet aux spectateurs et spectatrices de réaliser une photo d\'eux devant des fonds peu habituels : Pôle emploi, parkings de supermarchés, décharges...'] },
 { id: 'maxence-stamatiadis', title: 'Maxence Stamatiadis - Rue Philippe Ferrieres', meta: '', img: 'N3', p: [
  'Modélisation et production de séquences 3D pour le film de Maxence Stamatiadis « Rue Philippe Ferrieres ».'],
  links: [['Page du film', 'https://www.kidam.net/films/ruephilippeferrieres/']] }
]},
apropos: { label: 'À propos', items: [
 { id: 'apropos', title: 'À propos', meta: '', ascii: true, p: [
  'Tous les films peuvent être demandés par mail : <a href="mailto:briac.naux@hotmail.fr">briac.naux@hotmail.fr</a>',
  '<b>Expositions collectives</b><br>2026 / Tout doit disparaître - Le Parti, Grenade<br>2025 / R.A.S : Retour aux sources - CRAC Alsace, Altkirch<br>2024 / La bourse aux rêves - Le DOC, Paris<br>2023 / Intermedia winter semester exhibition - AFAD, Bratislava<br>2023 / Toute sortie est définitive - Espace Gantner, Bourrogne<br>2022 / Je ne reviens jamais sur mes pas - La Chaufferie, Strasbourg<br>2021 / Je file, bon courage, à bientôt - Syndicat potentiel, Strasbourg',
  '<b>CV</b><br>2025 - aujourd\'hui / Technicien d\'inventaire forestier, IGN, DT Sud-Ouest<br>2023 - 2025 / DNSEP - Haute École des Arts du Rhin, Strasbourg<br>2023 - 2025 / BTS Gestion forestière - Institut Agro, Dijon<br>2020 - 2023 / DNA - Haute École des Arts du Rhin, Strasbourg'] }
]}
};
