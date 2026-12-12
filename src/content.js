// Tout le texte du site se modifie ici, en français et en anglais.
export const LINKEDIN = 'https://www.linkedin.com/in/basile-esnault-469b45310/';

// jobs : missions du CV où l'outil est cité (ocd = Orange Cyberdefense, ob = Orange Business)
export const SKILLS = [
  { group: { fr: 'Automatisation', en: 'Automation' }, items: [
    ['Ansible', 'ocd'], ['AAP'], ['GitLab CI/CD', 'ocd ob'], ['Bash', 'ocd'], ['Python', 'ocd'], ['PowerShell'], ['YAML', 'ocd'], ['API', 'ob'],
  ] },
  { group: { fr: 'Conteneurs et virtualisation', en: 'Containers and virtualisation' }, items: [
    ['Kubernetes', 'ocd'], ['Docker', 'ocd'], ['Podman', 'ocd'], ['Proxmox'], ['VMware ESX'],
  ] },
  { group: { fr: 'Systèmes et services', en: 'Systems and services' }, items: [
    ['RHEL', 'ocd'], ['Debian', 'ocd'], ['Ubuntu'], ['Windows Server', 'ocd'], ['Redis', 'ocd'], ['RabbitMQ', 'ocd'], ['Reverse proxy', 'ocd'],
  ] },
  { group: { fr: 'Supervision', en: 'Monitoring' }, items: [
    ['Zabbix', 'ob'], ['Shinken', 'ob'], ['SNMP', 'ob'], ['Dynatrace'], ['ELK', 'ocd'],
  ] },
  { group: { fr: 'Cybersécurité', en: 'Cybersecurity' }, items: [
    ['QRadar'], ['Splunk'], ['Cybereason'], ['Cortex SOAR'], ['OpenCTI'], ['PKI / SSL'], ['VPN / Firewall'], [{ fr: 'PRA / PCA', en: 'DRP / BCP' }],
  ] },
];

export const T = {
  fr: {
    lang: 'fr', other: 'en', otherHref: '/en/', otherLabel: 'English',
    title: 'Basile Esnault, Team Lead DevOps / SRE',
    description: "Portfolio de Basile Esnault : infrastructure, automatisation et cybersécurité, présentés comme une salle de contrôle interactive.",
    skip: 'Aller au contenu',
    nav: [['#synoptique', 'Synoptique'], ['#parcours', 'Parcours'], ['#competences', 'Compétences'], ['#pipeline', 'Pipeline'], ['#contact', 'Contact']],
    sound: 'Sons',
    role: 'Team Lead infrastructure, DevOps et SRE',
    headline: 'Les pannes arrivent. Je fais en sorte qu’elles ne durent pas.',
    intro: 'J’automatise, je supervise et je sécurise des infrastructures critiques. Essayez : coupez un équipement ci-dessous.',
    synoptic: {
      title: 'Synoptique', note: 'Simulation interactive. Cliquez sur un équipement pour le mettre en panne.',
      auto: 'Remédiation automatique', chaosClosed: 'Soulever le capot', chaosOpen: 'Panne générale', chaosHint: 'Ne pas appuyer',
      ok: 'Requêtes servies', resolved: 'Incidents résolus', mttr: 'Dernier rétablissement', noscript: 'Activez JavaScript pour voir le synoptique interactif.',
    },
    proof: {
      dial: 'de tâches de maintenance en moins', dialText: 'Sur un parc mixte Linux et Windows Server, grâce à des remédiations automatisées avec Ansible et GitLab CI/CD.',
      team: 'ingénieurs coordonnés', teamText: 'En tant que Team Lead : gestion des changements et des incidents selon ITIL, organisation Scrum.',
      site: 'Ce site, mesuré chez vous', siteText: 'Valeurs réelles de votre visite, lues par votre navigateur.',
      load: 'Page prête en', weight: 'Données reçues', files: 'Fichiers chargés',
    },
    career: {
      title: 'Parcours', intro: 'Du support au pilotage d’équipe, en cinq ans.', levels: ['Support', 'Ingénieur', 'L3', 'Lead'],
      jobs: [
        { level: 4, date: '2026', role: 'Team Lead', place: 'Orange Cyberdefense, CDI', points: ['Coordination d’une équipe de 9 ingénieurs dans un environnement critique et réglementé.', 'Structuration des processus de changement et d’incident (ITIL), gestion Scrum.', 'Référent architecture.'] },
        { level: 3, date: '2025', role: 'Ingénieur L3 infrastructure et systèmes', place: 'Orange Cyberdefense, CDI', points: ['Maintenance réduite de 23 % par l’automatisation des remédiations avec Ansible et GitLab CI/CD.', 'Résolution d’incidents complexes sur RHEL, Debian et Windows Server.', 'Stack ELK, RabbitMQ, Redis, reverse proxy, Docker, Podman et Kubernetes.'] },
        { level: 3, date: '2023 - 2024', role: 'Ingénieur monitoring L3', place: 'Orange Business, alternance', points: ['Supervision avec Zabbix, Shinken et SNMP.', 'Automatisation, conteneurisation, API et GitLab CI/CD.', 'Travail avec les équipes du Caire.'] },
        { level: 2, date: '2022 - 2023', role: 'Apprenti ingénieur cybersécurité', place: 'Assist-Infone, alternance', points: ['Gestion d’EDR pour plusieurs clients.'] },
        { level: 1, date: '2021 - 2022', role: 'Technicien réseau et système', place: 'ARMLB, alternance', points: ['Support L1 et L2, gestion des tickets.'] },
      ],
      eduTitle: 'Formation',
      edu: [['2022 - 2024', 'Master 2, Expert en cybersécurité', 'Ynov Rennes'], ['2021 - 2022', 'Licence, Administration et gestion des systèmes et réseaux', 'Université Rennes 1, Lannion'], ['2019 - 2021', 'BTS SIO, Solutions d’infrastructure, systèmes et réseaux', 'NDLP Avranches']],
    },
    skills: {
      title: 'Compétences', intro: 'Allumez les voyants selon la mission.', all: 'Tout', test: 'Test des lampes',
    },
    pipeline: {
      title: 'Pipeline', intro: 'Déployez une nouvelle version de cette page : la salle passe du poste de jour au poste de nuit, et inversement.',
      run: 'Lancer le déploiement', running: 'Déploiement en cours', note: 'Étapes simulées, changement bien réel.',
      stages: ['Lint', 'Build', 'Tests', 'Sécurité', 'Déploiement'], idle: 'Prêt', done: 'Version déployée',
    },
    ctf: {
      title: 'Message intercepté', intro: 'Un clin d’œil au BreizhCTF (2023, 2024) et à leHACK, auxquels j’ai participé. Tournez la molette pour déchiffrer.',
      dial: 'Décalage', locked: 'Chiffré', open: 'Déchiffré',
    },
    contact: { title: 'Parlons infrastructure.', text: 'Le plus simple est de m’écrire sur LinkedIn.', button: 'Me contacter sur LinkedIn' },
    footer: 'Conçu avec Astro. Aucun cookie, aucun traceur.',
    js: {
      nodes: { users: 'Visiteurs', p: 'Proxy', k: 'K8s', d: 'Base' },
      states: { up: 'en service', down: 'en panne', detect: 'détecté', repair: 'réparation' },
      watch: 'surveille', fix: 'prêt',
      boot: 'Tous les équipements sont en service.', down: '{n} : panne.', detect: 'Zabbix détecte la panne de {n}.', repair: 'Réparation de {n} en cours.',
      up: '{n} rétabli en {t} s.', manual: 'Automatisation coupée : relancez {n} à la main.', autoOn: 'Remédiation automatique activée.', autoOff: 'Remédiation automatique coupée.', chaos: 'Panne générale déclenchée.',
      cipher: 'LA DISPONIBILITE EST AUSSI UNE QUESTION DE SECURITE', locale: 'fr-FR', kb: 'Ko', s: 's',
    },
  },
  en: {
    lang: 'en', other: 'fr', otherHref: '/', otherLabel: 'Français',
    title: 'Basile Esnault, DevOps / SRE Team Lead',
    description: 'Portfolio of Basile Esnault: infrastructure, automation and cybersecurity, presented as an interactive control room.',
    skip: 'Skip to content',
    nav: [['#synoptique', 'Live diagram'], ['#parcours', 'Career'], ['#competences', 'Skills'], ['#pipeline', 'Pipeline'], ['#contact', 'Contact']],
    sound: 'Sound',
    role: 'Infrastructure, DevOps and SRE Team Lead',
    headline: 'Outages happen. I make sure they don’t last.',
    intro: 'I automate, monitor and secure critical infrastructure. Try it: take down a machine below.',
    synoptic: {
      title: 'Live diagram', note: 'Interactive simulation. Click a machine to take it down.',
      auto: 'Automatic remediation', chaosClosed: 'Lift the cover', chaosOpen: 'Major outage', chaosHint: 'Do not press',
      ok: 'Requests served', resolved: 'Incidents resolved', mttr: 'Last recovery', noscript: 'Enable JavaScript to see the interactive diagram.',
    },
    proof: {
      dial: 'less maintenance work', dialText: 'Across a mixed Linux and Windows Server estate, through automated remediation with Ansible and GitLab CI/CD.',
      team: 'engineers coordinated', teamText: 'As Team Lead: ITIL change and incident management, Scrum organisation.',
      site: 'This site, measured on your side', siteText: 'Real figures from your visit, read by your browser.',
      load: 'Page ready in', weight: 'Data received', files: 'Files loaded',
    },
    career: {
      title: 'Career', intro: 'From support to leading a team in five years.', levels: ['Support', 'Engineer', 'L3', 'Lead'],
      jobs: [
        { level: 4, date: '2026', role: 'Team Lead', place: 'Orange Cyberdefense, permanent', points: ['Coordinating a team of 9 engineers in a critical, regulated environment.', 'Structuring change and incident processes (ITIL), Scrum management.', 'Go-to person for architecture.'] },
        { level: 3, date: '2025', role: 'L3 infrastructure and systems engineer', place: 'Orange Cyberdefense, permanent', points: ['Cut maintenance work by 23% by automating remediation with Ansible and GitLab CI/CD.', 'Resolved complex incidents on RHEL, Debian and Windows Server.', 'ELK stack, RabbitMQ, Redis, reverse proxies, Docker, Podman and Kubernetes.'] },
        { level: 3, date: '2023 - 2024', role: 'L3 monitoring engineer', place: 'Orange Business, work-study', points: ['Monitoring with Zabbix, Shinken and SNMP.', 'Automation, containerisation, APIs and GitLab CI/CD.', 'Worked with the teams in Cairo.'] },
        { level: 2, date: '2022 - 2023', role: 'Apprentice cybersecurity engineer', place: 'Assist-Infone, work-study', points: ['Managed EDR for several clients.'] },
        { level: 1, date: '2021 - 2022', role: 'Network and systems technician', place: 'ARMLB, work-study', points: ['L1 and L2 support, ticket handling.'] },
      ],
      eduTitle: 'Education',
      edu: [['2022 - 2024', 'Master’s degree, Cybersecurity expert', 'Ynov Rennes'], ['2021 - 2022', 'Bachelor’s degree, Systems and network administration', 'Université Rennes 1, Lannion'], ['2019 - 2021', 'BTS SIO (two-year degree), Infrastructure, systems and networks', 'NDLP Avranches']],
    },
    skills: { title: 'Skills', intro: 'Light up the panel by role.', all: 'All', test: 'Lamp test' },
    pipeline: {
      title: 'Pipeline', intro: 'Deploy a new version of this page: the room switches from day shift to night shift, and back.',
      run: 'Start deployment', running: 'Deploying', note: 'Simulated stages, real change.',
      stages: ['Lint', 'Build', 'Tests', 'Security', 'Deploy'], idle: 'Ready', done: 'Version deployed',
    },
    ctf: {
      title: 'Intercepted message', intro: 'A nod to BreizhCTF (2023, 2024) and leHACK, which I took part in. Turn the dial to decrypt it.',
      dial: 'Shift', locked: 'Encrypted', open: 'Decrypted',
    },
    contact: { title: 'Let’s talk infrastructure.', text: 'The easiest way to reach me is LinkedIn.', button: 'Contact me on LinkedIn' },
    footer: 'Built with Astro. No cookies, no trackers.',
    js: {
      nodes: { users: 'Visitors', p: 'Proxy', k: 'K8s', d: 'Data' },
      states: { up: 'in service', down: 'down', detect: 'detected', repair: 'repairing' },
      watch: 'watching', fix: 'ready',
      boot: 'All machines are in service.', down: '{n}: down.', detect: 'Zabbix detects that {n} is down.', repair: 'Repairing {n}.',
      up: '{n} restored in {t} s.', manual: 'Automation is off: restart {n} by hand.', autoOn: 'Automatic remediation on.', autoOff: 'Automatic remediation off.', chaos: 'Major outage triggered.',
      cipher: 'AVAILABILITY IS A SECURITY MATTER TOO', locale: 'en-GB', kb: 'KB', s: 's',
    },
  },
};
