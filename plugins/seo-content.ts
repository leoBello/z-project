/**
 * Contenu de référencement, dérivé des dictionnaires du jeu.
 *
 * Sorties construites ici et posées par `seo.ts` :
 *
 *   - le **contenu lisible de l'accueil**, posé à côté de `#root` et non dedans
 *     — voir la note ci-dessous ;
 *   - deux **pages profil**, `/profil/` et `/en/profile/` ;
 *   - une **page par réalisation**, `/projets/<id>/` et `/en/projects/<id>/` ;
 *   - le **sitemap**, avec l'appariement `hreflang` de chaque paire ;
 *   - **`/llms.txt`** et **`/llms-full.txt`**, à destination des moteurs
 *     génératifs ;
 *   - le **JSON-LD** de chaque page.
 *
 * ## Pourquoi le contenu de l'accueil vit hors de `#root`
 *
 * Le robot de Google exécute le JavaScript et lit la page *rendue*. Or React 19
 * vide son conteneur au premier rendu : tout ce qui était écrit dans `#root`
 * disparaissait, et l'accueil rendu ne gardait qu'environ 230 caractères et deux
 * liens — un `<canvas>` ne contient pas de texte. Posé en frère de `#root`, le
 * même contenu survit au démarrage du jeu. Il est masqué visuellement mais
 * reste dans l'arbre d'accessibilité : c'est l'équivalent texte de la scène 3D,
 * ce que lit un lecteur d'écran, et il se dévoile dès que la tabulation y entre
 * (voir `index.html`). Sans JavaScript, il s'affiche en plein écran.
 *
 * ## Pourquoi des pages séparées
 *
 * Le jeu est bilingue derrière un sélecteur, à une seule URL, et ses projets
 * s'ouvrent dans un panneau : un moteur ne peut indexer ni l'anglais ni une
 * réalisation en particulier. Les pages profil donnent à chaque langue son
 * adresse ; les pages de réalisation donnent à chaque projet la sienne, ce qui
 * permet de remonter sur « site avec réservation en ligne » ou « transcription
 * de lettres par IA » plutôt que sur le seul nom de l'auteur.
 *
 * ## GEO (référencement dans les moteurs génératifs)
 *
 * Un modèle de langage cite ce qu'il peut lire et vérifier : des phrases
 * complètes, factuelles, qui répondent à une question posée en langage naturel.
 * D'où la FAQ, la phrase de présentation (`pitch`) de chaque réalisation et
 * `llms.txt` : ce sont les formulations qu'un moteur reprendra, adossées au
 * même JSON-LD pour lever toute ambiguïté d'identité.
 *
 * Tout le texte vient de `src/i18n/*.json`, les fichiers que le jeu affiche, à
 * l'exception des prestations et de la pile technique ci-dessous : une phrase
 * corrigée dans le jeu l'est partout au build suivant.
 */

export const SITE_URL = 'https://leobello.dev'

export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

/**
 * Date de dernière évolution du **contenu** du portfolio.
 *
 * Écrite à la main plutôt que prise sur l'horloge du build : `dateModified` et
 * `lastmod` annoncent une mise à jour éditoriale, et un robot qui les voit
 * bouger à chaque déploiement sans qu'un mot ait changé finit par ne plus les
 * croire. À bouger quand le dictionnaire change, pas quand le code change.
 */
export const CONTENT_UPDATED = '2026-12-11'

interface Photo {
  src: string
  caption: string
  fit?: string
}

interface Experience {
  id: string
  company: string
  role: string
  period: string
  location: string
  description: string
  tags: readonly string[]
  featured: boolean
  screenshots?: readonly Photo[]
}

/** Une réalisation : pour un client, ou un produit personnel. */
export interface Project {
  id: string
  name: string
  tagline: string
  /** Une phrase factuelle, autonome : celle qu'un moteur reprendra telle quelle. */
  pitch: string
  client: string
  /** Adresse publique, quand la réalisation est en ligne et visitable. */
  website?: string
  /** Mission de `experience` que cette réalisation raconte, s'il y en a une. */
  mission?: string
  screenshots: readonly Photo[]
  period: string
  summary: string
  approach: string
  outcome: string
  tags: readonly string[]
}

export interface Dict {
  about: {
    name: string
    title: string
    tagline: string
    location: string
    bio: string
    website: string
  }
  projects: readonly Project[]
  experience: readonly Experience[]
  education: readonly { school: string; degree: string; period: string }[]
  skills: Record<string, readonly string[]>
  contact: {
    email: string
    linkedin: string
    github: string
    malt: string
    codeur: string
    website: string
    location: string
  }
  ui: {
    sections: Record<string, string>
    skillGroups: Record<string, string>
    portfolio: { visitSite: string }
  }
}

/** Les deux dictionnaires, pour les sorties qui parlent des deux langues. */
export type Dicts = Record<Locale, Dict>

/** Ordre d'affichage des familles de compétences, aligné sur `sections.ts`. */
const SKILL_GROUPS = [
  'frontend',
  'backend',
  'cloud_devops',
  'data_ml',
  'tools_methods',
  'soft_skills',
] as const

interface Service {
  name: string
  description: string
}

interface Copy {
  /** Chemin de la page profil, sans barre de tête : URL, canonique et nom de fichier. */
  path: string
  /** Préfixe des pages de réalisation, même convention. */
  projectsPath: string
  htmlLang: string
  ogLocale: string
  title: string
  description: string
  /**
   * Titres de section. Volontairement littéraux : « Projets » côté jeu désigne
   * réalisations et missions mêlées, mais un robot — et un client — attend
   * « Réalisations » et « Expérience » séparées.
   */
  headings: {
    bio: string
    services: string
    projects: string
    skills: string
    experience: string
    education: string
    contact: string
    faq: string
  }
  services: readonly Service[]
  /** La pile technique, dans l'ordre du profil publié sur Malt et Codeur. */
  stack: string
  /** Chapô de la page profil, avec ses liens sortants. */
  lede: { prefix: string; game: string; separator: string; malt: string }
  labels: {
    technologies: string
    email: string
    maltProfile: string
    codeurProfile: string
    otherLanguage: string
    textVersion: string
    noScript: string
    client: string
    period: string
    seeProject: string
    otherProjects: string
    home: string
    whatItDoes: string
    whatItShows: string
    /** Attribution ajoutée à la description d'une page de réalisation. */
    byline: string
  }
  faq: (dict: Dict) => readonly { question: string; answer: string }[]
}

/* -------------------------------------------------------------------------- */
/* Outils partagés                                                             */
/* -------------------------------------------------------------------------- */

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Toutes les compétences, dédoublonnées, dans l'ordre des familles. */
export function allSkills(dict: Dict): string[] {
  const seen = new Set<string>()
  for (const group of SKILL_GROUPS) {
    for (const skill of dict.skills[group] ?? []) seen.add(skill)
  }
  return [...seen]
}

/**
 * Compétences déclarées **plus** technologies réellement employées dans les
 * réalisations.
 *
 * WordPress, Stripe ou Cloudflare Workers n'apparaissent dans aucune famille de
 * compétences, alors qu'ils portent une réalisation entière. Les ajouter ici
 * n'invente rien : la réalisation qui les emploie est décrite sur le site.
 */
function knowsAbout(dict: Dict, locale: Locale): string[] {
  const seen = new Set([...FOCUS[locale], ...allSkills(dict)])
  for (const project of dict.projects) {
    for (const tag of project.tags) seen.add(tag)
  }
  return [...seen]
}

/**
 * L'accroche : la description de l'auteur partout où il en faut une.
 *
 * Et non le premier paragraphe de la bio, qui s'adresse au visiteur (« Vous
 * avez un site à créer ? ») : repris hors contexte comme description d'une
 * personne, il ne dirait pas qui elle est.
 */
function intro(dict: Dict): string {
  return dict.about.tagline
}

/**
 * Un texte à plusieurs blocs ramené à une ligne.
 *
 * Les réponses de FAQ partent dans du JSON-LD, où une valeur est une chaîne :
 * les sauts de ligne d'une description de mission n'y ont pas de sens.
 */
function flatten(text: string): string {
  return text.split('\n\n').join(' ')
}

/** La mission en cours, celle que la FAQ et `worksFor` citent. */
function currentJob(dict: Dict): Experience | undefined {
  return dict.experience.find((job) => job.featured)
}

/** Une adresse relative de `public/` rendue absolue, pour le JSON-LD et l'Open Graph. */
function absolute(src: string): string {
  return src.startsWith('http') ? src : `${SITE_URL}${src}`
}

/** `https://beyondparisescape.com` → `beyondparisescape.com`, pour un libellé de lien. */
function host(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

/* -------------------------------------------------------------------------- */
/* Copie éditoriale, par langue                                                */
/* -------------------------------------------------------------------------- */

/**
 * Prestations proposées en freelance.
 *
 * Reprises mot pour mot du profil validé, dans son ordre — l'IA et
 * l'automatisation d'abord, parce que c'est là qu'est la demande. C'est le
 * profil que publient aussi Malt, Codeur et LinkedIn : les trois profils et le site décrivent la même personne dans les
 * mêmes termes, ce qui aide un moteur à les rattacher à une seule entité. Le
 * jeu les montre dans la biographie ; ici elles deviennent des offres nommées.
 */
const SERVICES_FR: readonly Service[] = [
  {
    name: 'Automatisations et IA',
    description:
      'Assistants IA qui répondent au téléphone, sur WhatsApp ou par chat, traitement de documents par IA, automatisations n8n, connexion entre vos outils (API Claude et OpenAI).',
  },
  {
    name: 'Sites et boutiques en ligne',
    description:
      'Site vitrine, site avec réservation et paiement, boutique Shopify ou WooCommerce, WordPress sur mesure, site bilingue. Référencement et mesure d’audience compris.',
  },
  {
    name: 'Applications web et mobiles',
    description:
      'MVP, SaaS, tableau de bord, back-office, espace client, application installable (PWA). Connexion et rôles, paiements, base de données.',
  },
  {
    name: 'Reprise et maintenance',
    description:
      'Bugs, évolutions, lenteurs, montée de version, reprise d’un code laissé par un autre prestataire.',
  },
]

const SERVICES_EN: readonly Service[] = [
  {
    name: 'Automation and AI',
    description:
      'AI assistants that answer the phone, WhatsApp or chat, AI document processing, n8n automations, connecting your tools (Claude and OpenAI APIs).',
  },
  {
    name: 'Websites and online stores',
    description:
      'Showcase sites, sites with online booking and payment, Shopify or WooCommerce stores, custom WordPress, bilingual sites. SEO and analytics included.',
  },
  {
    name: 'Web and mobile apps',
    description:
      'MVPs, SaaS, dashboards, back offices, client portals, installable apps (PWA). Login and roles, payments, databases.',
  },
  {
    name: 'Takeover and maintenance',
    description:
      'Bugs, new features, slowness, upgrades, code left by another provider.',
  },
]

const STACK_FR =
  'React, Next.js, TypeScript, Node.js, PostgreSQL, Supabase, n8n, API Claude et OpenAI, WordPress, Shopify, Vitest, Playwright'
const STACK_EN =
  'React, Next.js, TypeScript, Node.js, PostgreSQL, Supabase, n8n, Claude and OpenAI APIs, WordPress, Shopify, Vitest, Playwright'

/**
 * Compétences dans l'ordre de mise en avant du profil validé.
 *
 * Elles ouvrent `knowsAbout` : un moteur lit cette liste comme ce que la
 * personne fait, et l'ordre de la liste des compétences du jeu — pensé pour un
 * recruteur front-end — mettait React devant l'IA et la création de sites.
 */
const FOCUS: Record<Locale, readonly string[]> = {
  fr: ['Automatisation IA', 'Agent IA', 'n8n', 'Création de site internet', 'Application web', 'Application mobile (PWA)', 'WordPress', 'Shopify', 'React', 'Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Supabase', 'Maintenance de site'],
  en: ['AI automation', 'AI agents', 'n8n', 'Website development', 'Web apps', 'Mobile apps (PWA)', 'WordPress', 'Shopify', 'React', 'Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Supabase', 'Website maintenance'],
}

/**
 * Questions et réponses en langage naturel.
 *
 * Chaque réponse est une phrase complète et autonome : reprise hors contexte
 * par un moteur génératif, elle reste vraie et attribuable. Les faits viennent
 * du dictionnaire ou du profil validé, jamais d'une copie inventée ici — une
 * réalisation ajoutée au portfolio met la FAQ à jour au prochain build.
 */
function faqFr(dict: Dict) {
  const { about, contact } = dict
  const job = currentJob(dict)

  return [
    {
      question: `Qui est ${about.name} ?`,
      answer:
        `${about.name} est développeur web et IA freelance à Marseille, dans les Bouches-du-Rhône. ` +
        `Il crée des automatisations et des assistants IA, des sites, des boutiques en ligne et des ` +
        `applications web et mobiles, de la maquette à la mise en ligne, avec 7 ans d’expérience, notamment pour la Française ` +
        `des Jeux et Yooz. Il parle français, anglais et portugais.`,
    },
    {
      question: `Quelles prestations ${about.name} propose-t-il ?`,
      answer: SERVICES_FR.map((service) => `${service.name} : ${service.description}`).join(' '),
    },
    {
      question: `Quelles réalisations ${about.name} a-t-il livrées ?`,
      answer: dict.projects
        .map((project) => `${project.name} (${project.client}) : ${project.pitch}`)
        .join(' '),
    },
    {
      question: `Quelles technologies ${about.name} utilise-t-il ?`,
      answer: `${STACK_FR}.`,
    },
    {
      question: `${about.name} est-il disponible pour un projet ?`,
      answer:
        `Oui. ${about.name} prend des projets en freelance, sur place à Marseille et dans les ` +
        `Bouches-du-Rhône, ou à distance partout. Il envoie un devis clair sous 24 h, au forfait, ` +
        `avant tout démarrage. Ses profils freelance sont sur Malt (${contact.malt}) et Codeur ` +
        `(${contact.codeur}).`,
    },
    {
      question: `Comment contacter ${about.name} ?`,
      answer:
        `Par e-mail à ${contact.email}, via ses profils Malt (${contact.malt}) et Codeur ` +
        `(${contact.codeur}), sur LinkedIn (${contact.linkedin}) ou sur GitHub (${contact.github}). ` +
        `Son portfolio est en ligne sur https://${contact.website}.`,
    },
    ...(job
      ? [
          {
            question: `Sur quoi ${about.name} travaille-t-il actuellement ?`,
            answer: `${job.role} chez ${job.company} (${job.period}, ${job.location}). ${flatten(job.description)}`,
          },
        ]
      : []),
    {
      question: `Qu’est-ce que le portfolio ${contact.website} ?`,
      answer:
        `Un portfolio interactif : un mini-monde 3D à explorer dans le navigateur, développé ` +
        `en React, TypeScript et Three.js (React Three Fiber), avec la physique Rapier. Des ` +
        `monuments y ouvrent les sections du portfolio — présentation, compétences, parcours, ` +
        `projets et contact. La page ${SITE_URL}/profil/ en donne la version texte.`,
    },
  ]
}

function faqEn(dict: Dict) {
  const { about, contact } = dict
  const job = currentJob(dict)

  return [
    {
      question: `Who is ${about.name}?`,
      answer:
        `${about.name} is a freelance web and AI developer based in Marseille, France. He builds ` +
        `AI automation and assistants, websites, online stores, and web and mobile apps, from mockup to launch, with 7 years ` +
        `of experience, including La Française des Jeux and Yooz. He speaks French, English and ` +
        `Portuguese.`,
    },
    {
      question: `What services does ${about.name} offer?`,
      answer: SERVICES_EN.map((service) => `${service.name}: ${service.description}`).join(' '),
    },
    {
      question: `What has ${about.name} delivered?`,
      answer: dict.projects
        .map((project) => `${project.name} (${project.client}): ${project.pitch}`)
        .join(' '),
    },
    {
      question: `Which technologies does ${about.name} work with?`,
      answer: `${STACK_EN}.`,
    },
    {
      question: `Is ${about.name} available for a project?`,
      answer:
        `Yes. ${about.name} takes on freelance projects, on site around Marseille or remotely ` +
        `anywhere, and sends a clear fixed quote within 24 hours, before any work starts. His ` +
        `freelance profiles are on Malt (${contact.malt}) and Codeur (${contact.codeur}).`,
    },
    {
      question: `How can I contact ${about.name}?`,
      answer:
        `By email at ${contact.email}, through his Malt (${contact.malt}) and Codeur ` +
        `(${contact.codeur}) profiles, on LinkedIn (${contact.linkedin}) or on GitHub ` +
        `(${contact.github}). The portfolio is online at https://${contact.website}.`,
    },
    ...(job
      ? [
          {
            question: `What is ${about.name} working on right now?`,
            answer: `${job.role} at ${job.company} (${job.period}, ${job.location}). ${flatten(job.description)}`,
          },
        ]
      : []),
    {
      question: `What is the ${contact.website} portfolio?`,
      answer:
        `An interactive portfolio: a small 3D world to explore in the browser, built with ` +
        `React, TypeScript and Three.js (React Three Fiber), with Rapier physics. Monuments ` +
        `open the portfolio sections — about, skills, background, projects and contact. ` +
        `${SITE_URL}/en/profile/ is the text version.`,
    },
  ]
}

const COPY: Record<Locale, Copy> = {
  fr: {
    path: 'profil/',
    projectsPath: 'projets/',
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    title: 'Léo Bello — Développeur web et IA à Marseille : automatisations, sites, applications web et mobiles',
    description:
      'Léo Bello, développeur web et IA freelance à Marseille : automatisations et assistants IA, ' +
      'sites et boutiques en ligne, applications web et mobiles, reprise et maintenance. ' +
      'Réalisations, prestations, expérience et contact.',
    headings: {
      bio: 'À propos',
      services: 'Prestations',
      projects: 'Réalisations',
      skills: 'Compétences',
      experience: 'Expérience professionnelle',
      education: 'Formation',
      contact: 'Contact',
      faq: 'Questions fréquentes',
    },
    services: SERVICES_FR,
    stack: STACK_FR,
    lede: {
      prefix: 'Version texte du portfolio.',
      game: 'Explorer le portfolio interactif en 3D',
      separator: ' — ',
      malt: 'voir le profil Malt',
    },
    labels: {
      technologies: 'Technologies',
      email: 'E-mail',
      maltProfile: 'Malt (profil freelance)',
      codeurProfile: 'Codeur (profil freelance)',
      otherLanguage: 'This page in English',
      textVersion: 'Version texte complète du portfolio',
      noScript: 'Portfolio interactif en 3D — activez JavaScript pour l’explorer en jeu.',
      client: 'Client',
      period: 'Période',
      seeProject: 'Voir la réalisation',
      otherProjects: 'Autres réalisations',
      home: 'Accueil',
      whatItDoes: 'Ce que le projet fait',
      whatItShows: 'Ce qu’il démontre',
      byline: 'Réalisation de Léo Bello, développeur web et IA à Marseille.',
    },
    faq: faqFr,
  },
  en: {
    path: 'en/profile/',
    projectsPath: 'en/projects/',
    htmlLang: 'en',
    ogLocale: 'en_US',
    title: 'Léo Bello — Web & AI developer in Marseille: automation, websites, web and mobile apps',
    description:
      'Léo Bello, freelance web and AI developer in Marseille, France: AI automation and assistants, ' +
      'websites and online stores, web and mobile apps, takeover and maintenance. ' +
      'Work, services, experience and contact.',
    headings: {
      bio: 'About',
      services: 'Services',
      projects: 'Selected work',
      skills: 'Skills',
      experience: 'Professional experience',
      education: 'Education',
      contact: 'Contact',
      faq: 'Frequently asked questions',
    },
    services: SERVICES_EN,
    stack: STACK_EN,
    lede: {
      prefix: 'Text version of the portfolio.',
      game: 'Explore the interactive 3D portfolio',
      separator: ' — ',
      malt: 'see the Malt profile',
    },
    labels: {
      technologies: 'Technologies',
      email: 'Email',
      maltProfile: 'Malt (freelance profile)',
      codeurProfile: 'Codeur (freelance profile)',
      otherLanguage: 'Cette page en français',
      textVersion: 'Full text version of the portfolio',
      noScript: 'Interactive 3D portfolio — enable JavaScript to explore it as a game.',
      client: 'Client',
      period: 'Period',
      seeProject: 'See the project',
      otherProjects: 'More work',
      home: 'Home',
      whatItDoes: 'What it does',
      whatItShows: 'What it shows',
      byline: 'Built by Léo Bello, web and AI developer in Marseille.',
    },
    faq: faqEn,
  },
}

export function profileUrl(locale: Locale): string {
  return `${SITE_URL}/${COPY[locale].path}`
}

export function profilePath(locale: Locale): string {
  return COPY[locale].path
}

/** `projets/beyondparis-escape/` — sans barre de tête, comme `profilePath`. */
export function projectPath(locale: Locale, id: string): string {
  return `${COPY[locale].projectsPath}${id}/`
}

export function projectUrl(locale: Locale, id: string): string {
  return `${SITE_URL}/${projectPath(locale, id)}`
}

function other(locale: Locale): Locale {
  return locale === 'fr' ? 'en' : 'fr'
}

/**
 * Les deux langues d'une même page, plus `x-default`.
 *
 * Écrit une fois pour les balises `<link>` et une fois pour le sitemap, à partir
 * de la même fonction d'adresse : une paire qui ne se cite pas dans les deux
 * sens est ignorée par Google, et deux listes tenues à la main finissent par
 * diverger.
 */
function alternates(url: (locale: Locale) => string): { lang: string; href: string }[] {
  return [
    ...LOCALES.map((locale) => ({ lang: COPY[locale].htmlLang, href: url(locale) })),
    { lang: 'x-default', href: url('fr') },
  ]
}

/* -------------------------------------------------------------------------- */
/* Fragments HTML partagés                                                     */
/* -------------------------------------------------------------------------- */

function paragraphsHtml(text: string): string {
  return text
    .split('\n\n')
    .map((paragraph) => `<p>${esc(paragraph)}</p>`)
    .join('')
}

function servicesHtml(copy: Copy): string {
  return copy.services
    .map(
      (service) =>
        `<article><h3>${esc(service.name)}</h3><p>${esc(service.description)}</p></article>`,
    )
    .join('')
}

/**
 * Réalisations, en version longue (page profil).
 *
 * Le seul endroit de la page où une compétence est adossée à une réalisation
 * nommée, datée et montrée. C'est ce qu'un moteur — classique ou génératif —
 * peut citer sans avoir à croire sur parole une liste de technologies.
 */
function projectsHtml(dict: Dict, copy: Copy, locale: Locale): string {
  return dict.projects
    .map((project) => {
      const tags = project.tags.map((tag) => esc(tag)).join(', ')
      // La première image est la plus parlante ; les autres sont sur la page
      // de la réalisation. Son `alt` est la légende écrite : elle dit ce qu'on
      // regarde, là où le nom du projet ne le dirait pas.
      const first = project.screenshots[0]
      const shot = first
        ? `<p><img src="${esc(first.src)}" alt="${esc(first.caption)}" loading="lazy" decoding="async" /></p>`
        : ''
      return (
        `<article><h3><a href="/${projectPath(locale, project.id)}">${esc(project.name)}</a> — ${esc(project.tagline)}</h3>` +
        shot +
        `<p>${esc(project.client)} · ${esc(project.period)}</p>` +
        `<p>${esc(project.summary)}</p>` +
        `<p>${esc(project.approach)}</p>` +
        `<p>${esc(project.outcome)}</p>` +
        `<p>${esc(copy.labels.technologies)} : ${tags}.</p></article>`
      )
    })
    .join('')
}

/** Réalisations, en liste courte : nom, client, une phrase, un lien vers la page. */
function projectListHtml(dict: Dict, locale: Locale): string {
  const items = dict.projects
    .map(
      (project) =>
        `<li><a href="/${projectPath(locale, project.id)}">${esc(project.name)}</a> — ` +
        `${esc(project.tagline)} (${esc(project.client)}). ${esc(project.pitch)}</li>`,
    )
    .join('')
  return `<ul>${items}</ul>`
}

function skillsHtml(dict: Dict): string {
  return SKILL_GROUPS.map((group) => {
    const items = (dict.skills[group] ?? []).map((skill) => `<li>${esc(skill)}</li>`).join('')
    return `<section><h3>${esc(dict.ui.skillGroups[group])}</h3><ul>${items}</ul></section>`
  }).join('')
}

function experienceHtml(dict: Dict): string {
  return dict.experience
    .map((job) => {
      const tags = job.tags.length ? `<p>${job.tags.map((tag) => esc(tag)).join(', ')}</p>` : ''
      return (
        `<article><h3>${esc(job.role)} — ${esc(job.company)}</h3>` +
        `<p>${esc(job.period)} · ${esc(job.location)}</p>` +
        `${paragraphsHtml(job.description)}${tags}</article>`
      )
    })
    .join('')
}

/** Les missions mises en avant, une ligne chacune : le parcours de l'accueil. */
function experienceListHtml(dict: Dict): string {
  const items = dict.experience
    .filter((job) => job.featured)
    .map(
      (job) =>
        `<li>${esc(job.company)} — ${esc(job.role)} (${esc(job.period)}). ` +
        `${esc(job.description.split('\n\n')[0])}</li>`,
    )
    .join('')
  return `<ul>${items}</ul>`
}

function educationHtml(dict: Dict): string {
  const schools = dict.education
    .map((entry) => {
      const period = entry.period ? ` (${esc(entry.period)})` : ''
      return `<li>${esc(entry.school)} — ${esc(entry.degree)}${period}</li>`
    })
    .join('')

  return `<ul>${schools}</ul>`
}

/**
 * Liens de contact.
 *
 * `rel="me"` n'est pas décoratif : il déclare que ces comptes sont la même
 * personne que l'auteur de la page. C'est ce qui permet à un moteur de
 * rattacher le portfolio, Malt, Codeur, LinkedIn et GitHub à une seule entité
 * au lieu de cinq homonymes.
 */
function contactHtml(dict: Dict, copy: Copy): string {
  const { contact } = dict
  const external = (href: string, label: string) =>
    `<a href="${esc(href)}" rel="me noopener" target="_blank">${esc(label)}</a>`

  return (
    '<ul>' +
    `<li>${esc(copy.labels.email)} : <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>` +
    `<li>${esc(copy.labels.maltProfile)} : ${external(contact.malt, contact.malt)}</li>` +
    `<li>${esc(copy.labels.codeurProfile)} : ${external(contact.codeur, contact.codeur)}</li>` +
    `<li>LinkedIn : ${external(contact.linkedin, contact.linkedin)}</li>` +
    `<li>GitHub : ${external(contact.github, contact.github)}</li>` +
    '</ul>'
  )
}

function faqHtml(dict: Dict, copy: Copy): string {
  return copy
    .faq(dict)
    .map((entry) => `<article><h3>${esc(entry.question)}</h3><p>${esc(entry.answer)}</p></article>`)
    .join('')
}

/* -------------------------------------------------------------------------- */
/* Contenu lisible de l'accueil                                                */
/* -------------------------------------------------------------------------- */

/**
 * Le contenu texte de l'accueil, posé à côté de `#root`.
 *
 * Plus court que la page profil : la présentation, les prestations, la liste
 * des réalisations avec un lien vers chacune, le parcours en une ligne par
 * mission, et tous les moyens de contact. Le détail est sur les pages vers
 * lesquelles il pointe — l'accueil n'a pas à dupliquer leur texte, il doit
 * permettre de les trouver.
 */
export function buildHomeContent(dict: Dict): string {
  const copy = COPY.fr
  const { about } = dict

  return (
    `<div id="seo-content">` +
    `<main>` +
    `<header><h1>${esc(about.name)} — ${esc(about.title)}</h1>` +
    `<p>${esc(about.tagline)}</p></header>` +
    `<section><h2>${esc(copy.headings.bio)}</h2>${paragraphsHtml(about.bio)}</section>` +
    `<section><h2>${esc(copy.headings.services)}</h2>${servicesHtml(copy)}</section>` +
    `<section><h2>${esc(copy.headings.projects)}</h2>${projectListHtml(dict, 'fr')}</section>` +
    `<section><h2>${esc(copy.headings.experience)}</h2>${experienceListHtml(dict)}</section>` +
    `<section><h2>${esc(copy.headings.contact)}</h2>${contactHtml(dict, copy)}</section>` +
    `<p><a href="/${copy.path}">${esc(copy.labels.textVersion)}</a> · ` +
    `<a href="/${COPY.en.path}" hreflang="en">${esc(COPY.en.labels.textVersion)}</a></p>` +
    `<p class="seo-content__noscript"><small>${esc(copy.labels.noScript)}</small></p>` +
    `</main></div>`
  )
}

/* -------------------------------------------------------------------------- */
/* Pages texte                                                                 */
/* -------------------------------------------------------------------------- */

/** Feuille de style des pages texte : sobre, lisible, aucune requête réseau. */
const PAGE_STYLE = `
  :root { color-scheme: dark; }
  body {
    margin: 0;
    padding: 3rem 1.5rem 5rem;
    background: #10161b;
    color: #d8d2c0;
    font: 16px/1.65 system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  main { max-width: 46rem; margin: 0 auto; }
  h1 { margin: 0 0 .3rem; font-size: clamp(1.6rem, 5vw, 2.1rem); line-height: 1.25; color: #f5dc95; }
  h2 { margin: 2.6rem 0 .6rem; font-size: 1.2rem; color: #f5dc95; }
  h3 { margin: 1.4rem 0 .3rem; font-size: 1rem; }
  p, li { margin: .4rem 0; }
  ul { padding-left: 1.2rem; }
  a { color: #7fb8e6; }
  header p { margin: .2rem 0; color: #b9b3a2; }
  img { display: block; width: 100%; height: auto; margin: .8rem 0; border-radius: 10px; border: 1px solid #2a333c; }
  figure { margin: 1.4rem 0; }
  figure img { margin: 0; }
  figcaption { margin-top: .5rem; font-size: .9rem; color: #b9b3a2; }
  nav.crumbs { margin-bottom: 1.2rem; font-size: .9rem; color: #b9b3a2; }
  .tags { display: flex; flex-wrap: wrap; gap: .4rem; padding: 0; list-style: none; }
  .tags li { margin: 0; padding: .15rem .6rem; border: 1px solid #2a333c; border-radius: 999px; font-size: .85rem; }
  .lede { margin: 1.6rem 0; padding: 1rem 1.2rem; border-left: 3px solid #f5dc95; background: #161d24; }
  footer { margin-top: 3.5rem; padding-top: 1.2rem; border-top: 1px solid #2a333c; font-size: .9rem; color: #b9b3a2; }
`

interface Head {
  locale: Locale
  title: string
  description: string
  url: string
  /** La même page dans l'autre langue, pour `hreflang`. */
  twin: (locale: Locale) => string
  ogType: string
  image: string
  imageAlt: string
  jsonLd: string
  tracking: string
}

/**
 * En-tête commun aux pages texte.
 *
 * Elles ne chargent aucune police distante et rien qui bloque leur affichage :
 * c'est volontaire. Les pages qui portent le référencement doivent s'afficher
 * instantanément, quelle que soit la connexion, là où le jeu 3D coûte plusieurs
 * mégaoctets.
 *
 * `tracking` est la seule exception, et elle se justifie : ce sont ces pages-ci
 * qui remontent dans les résultats de recherche, donc sans elle le trafic
 * organique — celui qu'on cherche précisément à mesurer — serait le seul à
 * rester invisible. Le script porte `defer` : il ne retarde pas le rendu. Chaîne
 * vide quand la mesure n'est pas configurée, et toujours en développement.
 */
function headHtml(head: Head): string {
  const copy = COPY[head.locale]
  const links = alternates(head.twin)
    .map((link) => `<link rel="alternate" hreflang="${link.lang}" href="${link.href}" />`)
    .join('\n')

  return (
    `<!doctype html>\n<html lang="${copy.htmlLang}">\n<head>\n` +
    `<meta charset="UTF-8" />\n` +
    `<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n` +
    `<title>${esc(head.title)}</title>\n` +
    `<meta name="description" content="${esc(head.description)}" />\n` +
    `<meta name="author" content="Léo Bello" />\n` +
    `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />\n` +
    `<link rel="canonical" href="${head.url}" />\n` +
    `${links}\n` +
    `<link rel="icon" type="image/png" sizes="32x32" href="/icon-32.png" />\n` +
    `<meta property="og:type" content="${head.ogType}" />\n` +
    `<meta property="og:site_name" content="Léo Bello — Portfolio" />\n` +
    `<meta property="og:title" content="${esc(head.title)}" />\n` +
    `<meta property="og:description" content="${esc(head.description)}" />\n` +
    `<meta property="og:url" content="${head.url}" />\n` +
    `<meta property="og:image" content="${head.image}" />\n` +
    `<meta property="og:image:alt" content="${esc(head.imageAlt)}" />\n` +
    `<meta property="og:locale" content="${copy.ogLocale}" />\n` +
    `<meta property="og:locale:alternate" content="${COPY[other(head.locale)].ogLocale}" />\n` +
    `<meta name="twitter:card" content="summary_large_image" />\n` +
    `<style>${PAGE_STYLE}</style>\n` +
    `<script type="application/ld+json">${head.jsonLd}</script>\n` +
    head.tracking +
    `</head>\n`
  )
}

export function buildProfilePage(
  dict: Dict,
  locale: Locale,
  jsonLd: string,
  tracking: string,
): string {
  const copy = COPY[locale]
  const twin = COPY[other(locale)]
  const { about } = dict

  return (
    headHtml({
      locale,
      title: copy.title,
      description: copy.description,
      url: profileUrl(locale),
      twin: profileUrl,
      ogType: 'profile',
      image: `${SITE_URL}/og-image.png`,
      imageAlt: `${about.name} — ${about.title}`,
      jsonLd,
      tracking,
    }) +
    `<body>\n<main>\n` +
    `<header><h1>${esc(about.name)} — ${esc(about.title)}</h1>` +
    `<p>${esc(about.tagline)}</p><p>${esc(about.location)}</p></header>` +
    `<p class="lede">${esc(copy.lede.prefix)} ` +
    `<a href="/">${esc(copy.lede.game)}</a>${esc(copy.lede.separator)}` +
    `<a href="${esc(dict.contact.malt)}" rel="me noopener" target="_blank">${esc(copy.lede.malt)}</a>.<br />` +
    `<a href="/${twin.path}" hreflang="${twin.htmlLang}">${esc(copy.labels.otherLanguage)}</a></p>` +
    `<section><h2>${esc(copy.headings.bio)}</h2>${paragraphsHtml(about.bio)}</section>` +
    `<section><h2>${esc(copy.headings.services)}</h2>${servicesHtml(copy)}</section>` +
    `<section><h2>${esc(copy.headings.projects)}</h2>${projectsHtml(dict, copy, locale)}</section>` +
    `<section><h2>${esc(copy.headings.skills)}</h2>${skillsHtml(dict)}</section>` +
    `<section><h2>${esc(copy.headings.experience)}</h2>${experienceHtml(dict)}</section>` +
    `<section><h2>${esc(copy.headings.education)}</h2>${educationHtml(dict)}</section>` +
    `<section><h2>${esc(copy.headings.contact)}</h2>${contactHtml(dict, copy)}</section>` +
    `<section><h2>${esc(copy.headings.faq)}</h2>${faqHtml(dict, copy)}</section>` +
    `<footer><p><a href="/">${esc(copy.lede.game)}</a> · ` +
    `<a href="https://${esc(dict.contact.website)}">${esc(dict.contact.website)}</a></p></footer>` +
    `</main>\n</body>\n</html>\n`
  )
}

/**
 * Image de partage d'une réalisation.
 *
 * Les maquettes d'origine, en PNG et JPEG, plutôt que les WebP du site : tous
 * les réseaux ne lisent pas le WebP en aperçu de lien, et une réalisation
 * partagée sans image est une réalisation qu'on ne clique pas. Prospeo et
 * SignFlow n'ont pas de maquette : ils gardent l'image du site.
 */
const SHARE_IMAGES: Record<string, string> = {
  'beyondparis-escape': '/vitrine/beyondparis-escape.png',
  'assistant-ia-agence': '/vitrine/assistant-ia-agence.jpg',
  'studio-agents': '/vitrine/studio-agents.jpg',
  'lettres-de-famille': '/vitrine/lettres-manuscrites.png',
  saisoneo: '/vitrine/saisoneo-cockpit.png',
  'vignerons-du-var': '/vitrine/bleu-tomate.jpg',
}

export function shareImage(project: Project): string {
  return absolute(SHARE_IMAGES[project.id] ?? '/og-image.png')
}

/** Titre de la page d'une réalisation : ce qu'elle est, puis qui l'a faite. */
function projectTitle(dict: Dict, project: Project): string {
  return `${project.name} — ${project.tagline} | ${dict.about.name}, développeur web et IA`
}

function projectTitleEn(dict: Dict, project: Project): string {
  return `${project.name} — ${project.tagline} | ${dict.about.name}, web & AI developer`
}

export function projectPageTitle(dict: Dict, locale: Locale, project: Project): string {
  return locale === 'fr' ? projectTitle(dict, project) : projectTitleEn(dict, project)
}

/**
 * La page d'une réalisation.
 *
 * Toutes les images, chacune avec sa légende en `figcaption` : c'est le seul
 * endroit du site où un moteur d'images peut relier une capture à ce qu'elle
 * montre. Puis le texte, les technologies, le lien vers le site quand il est
 * public, et les autres réalisations — un visiteur arrivé ici depuis une
 * recherche doit pouvoir continuer sans repasser par le jeu.
 */
export function buildProjectPage(
  dict: Dict,
  locale: Locale,
  project: Project,
  jsonLd: string,
  tracking: string,
): string {
  const copy = COPY[locale]
  const twin = COPY[other(locale)]
  const first = project.screenshots[0]

  const figures = project.screenshots
    .map(
      (shot, index) =>
        `<figure><img src="${esc(shot.src)}" alt="${esc(shot.caption)}"` +
        // La première image est au-dessus de la ligne de flottaison : la
        // charger paresseusement retarderait le seul visuel qu'on voit.
        `${index === 0 ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async" />` +
        `<figcaption>${esc(shot.caption)}</figcaption></figure>`,
    )
    .join('')

  const website = project.website
    ? `<p><a href="${esc(project.website)}" rel="noopener" target="_blank">${esc(dict.ui.portfolio.visitSite)} : ${esc(host(project.website))}</a></p>`
    : ''

  const others = dict.projects
    .filter((candidate) => candidate.id !== project.id)
    .map(
      (candidate) =>
        `<li><a href="/${projectPath(locale, candidate.id)}">${esc(candidate.name)}</a> — ${esc(candidate.pitch)}</li>`,
    )
    .join('')

  const tags = project.tags.map((tag) => `<li>${esc(tag)}</li>`).join('')

  return (
    headHtml({
      locale,
      title: projectPageTitle(dict, locale, project),
      // La phrase de présentation, puis l'attribution : une description coupée
      // au milieu d'un mot par le moteur ne dit plus qui a fait le travail.
      description: `${project.pitch} ${copy.labels.byline}`,
      url: projectUrl(locale, project.id),
      twin: (candidate) => projectUrl(candidate, project.id),
      ogType: 'article',
      image: shareImage(project),
      imageAlt: first ? first.caption : project.name,
      jsonLd,
      tracking,
    }) +
    `<body>\n<main>\n` +
    `<nav class="crumbs" aria-label="Fil d’Ariane"><a href="/">${esc(dict.about.name)}</a> › ` +
    `<a href="/${copy.path}">${esc(copy.headings.projects)}</a> › ${esc(project.name)}</nav>` +
    `<header><h1>${esc(project.name)} — ${esc(project.tagline)}</h1>` +
    `<p>${esc(copy.labels.client)} : ${esc(project.client)} · ${esc(project.period)}</p></header>` +
    `<p class="lede">${esc(project.pitch)}<br />` +
    `<a href="/${projectPath(other(locale), project.id)}" hreflang="${twin.htmlLang}">${esc(copy.labels.otherLanguage)}</a></p>` +
    figures +
    `<p>${esc(project.summary)}</p>` +
    `<h2>${esc(copy.labels.whatItDoes)}</h2><p>${esc(project.approach)}</p>` +
    `<h2>${esc(copy.labels.whatItShows)}</h2><p>${esc(project.outcome)}</p>` +
    `<h2>${esc(copy.labels.technologies)}</h2><ul class="tags">${tags}</ul>` +
    website +
    `<section><h2>${esc(copy.labels.otherProjects)}</h2><ul>${others}</ul></section>` +
    `<section><h2>${esc(copy.headings.contact)}</h2>${contactHtml(dict, copy)}</section>` +
    `<footer><p><a href="/">${esc(copy.lede.game)}</a> · ` +
    `<a href="/${copy.path}">${esc(copy.labels.textVersion)}</a></p></footer>` +
    `</main>\n</body>\n</html>\n`
  )
}

/* -------------------------------------------------------------------------- */
/* Sitemap                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Le sitemap, dérivé des mêmes données que les pages.
 *
 * Il était écrit à la main dans `public/` : avec une page par réalisation et
 * par langue, une liste tenue à la main aurait oublié la prochaine réalisation
 * ajoutée. Chaque page bilingue y figure sous ses deux adresses, et chacune
 * cite les deux — Google ignore une paire qui ne se cite pas dans les deux sens.
 */
export function buildSitemap(dict: Dict): string {
  const entry = (
    loc: string,
    priority: string,
    pair?: (locale: Locale) => string,
  ): string =>
    `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${CONTENT_UPDATED}</lastmod>\n` +
    `    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n` +
    (pair
      ? alternates(pair)
          .map(
            (link) =>
              `    <xhtml:link rel="alternate" hreflang="${link.lang}" href="${link.href}" />\n`,
          )
          .join('')
      : '') +
    `  </url>\n`

  const pages = [
    entry(`${SITE_URL}/`, '1.0'),
    entry(profileUrl('fr'), '0.9', profileUrl),
    entry(profileUrl('en'), '0.8', profileUrl),
    ...dict.projects.flatMap((project) => {
      const pair = (locale: Locale) => projectUrl(locale, project.id)
      return [entry(pair('fr'), '0.8', pair), entry(pair('en'), '0.7', pair)]
    }),
  ]

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ` +
    `xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    pages.join('') +
    `</urlset>\n`
  )
}

/* -------------------------------------------------------------------------- */
/* llms.txt                                                                    */
/* -------------------------------------------------------------------------- */

function llmsHeader(dict: Dict): string[] {
  const { about, contact } = dict
  return [
    `# ${about.name} — ${about.title}`,
    '',
    `> ${about.tagline} Based in ${contact.location}: on site around Marseille ` +
      `(Bouches-du-Rhône) or remote anywhere. Fluent in French, English and Portuguese.`,
    '',
    `Last updated: ${CONTENT_UPDATED}.`,
  ]
}

function llmsProfiles(dict: Dict): string[] {
  const { contact } = dict
  return [
    '## Profiles elsewhere',
    '',
    `- [Malt freelance profile](${contact.malt}): rates, availability and client recommendations.`,
    `- [Codeur freelance profile](${contact.codeur}): projects delivered and client reviews.`,
    `- [LinkedIn](${contact.linkedin})`,
    `- [GitHub](${contact.github})`,
  ]
}

function llmsContact(dict: Dict): string[] {
  const { contact } = dict
  return [
    '## Contact',
    '',
    `- Email: ${contact.email}`,
    `- Malt: ${contact.malt}`,
    `- Codeur: ${contact.codeur}`,
    `- Based in ${contact.location}, on site around Marseille or remote anywhere.`,
    '- A clear fixed quote within 24 hours, before any work starts.',
  ]
}

/**
 * Résumé Markdown à la racine, pour les moteurs génératifs.
 *
 * Même idée que `robots.txt`, mais à l'endroit : plutôt que d'interdire des
 * chemins, on offre une lecture courte et sans ambiguïté du site, dans un
 * format qu'un modèle ingère sans avoir à démêler du HTML. Rédigé en anglais,
 * la langue dans laquelle ces moteurs raisonnent ; chaque réalisation y tient
 * en une phrase factuelle, avec le lien vers sa page pour le détail.
 */
export function buildLlmsTxt(dicts: Dicts): string {
  const dict = dicts.en
  const job = currentJob(dict)

  return [
    ...llmsHeader(dict),
    '',
    '## Pages',
    '',
    `- [Profile (English)](${profileUrl('en')}): full text profile — services, work, skills, experience, contact.`,
    `- [Profil (français)](${profileUrl('fr')}): the same profile in French.`,
    `- [Full details for language models](${SITE_URL}/llms-full.txt): every project described in full.`,
    `- [Interactive portfolio](${SITE_URL}/): the portfolio as an explorable 3D world (needs JavaScript and WebGL).`,
    '',
    '## Services',
    '',
    ...SERVICES_EN.map((service) => `- **${service.name}**: ${service.description}`),
    '',
    '## Selected work',
    '',
    ...dict.projects.map(
      (project) =>
        `- [${project.name}](${projectUrl('en', project.id)}) — ${project.tagline} ` +
        `(${project.client}, ${project.period}). ${project.pitch}`,
    ),
    '',
    '## Experience',
    '',
    ...dict.experience
      .filter((entry) => entry.featured)
      .map((entry) => `- ${entry.company} — ${entry.role} (${entry.period}). ${entry.description.split('\n\n')[0]}`),
    '',
    '## Stack',
    '',
    `${STACK_EN}.`,
    '',
    '## Current engagement',
    '',
    job
      ? `- ${job.role} at ${job.company} (${job.period}, ${job.location}).`
      : '- Available for new projects.',
    '',
    ...llmsProfiles(dict),
    '',
    ...llmsContact(dict),
    '',
  ].join('\n')
}

/**
 * Version longue de `llms.txt`.
 *
 * `llms.txt` est un sommaire : une phrase par réalisation. Un moteur qui veut
 * répondre précisément — « qui a fait un site de réservation pour des
 * excursions depuis Paris ? » — a besoin du texte entier, et le trouver ici
 * lui évite d'aller démêler huit pages HTML.
 */
export function buildLlmsFullTxt(dicts: Dicts): string {
  const dict = dicts.en

  return [
    ...llmsHeader(dict),
    '',
    '## About',
    '',
    ...dict.about.bio.split('\n\n').flatMap((paragraph) => [paragraph, '']),
    '## Selected work',
    '',
    ...dict.projects.flatMap((project) => [
      `### ${project.name} — ${project.tagline}`,
      '',
      `Client: ${project.client}. Period: ${project.period}. Page: ${projectUrl('en', project.id)}` +
        (project.website ? `. Live site: ${project.website}` : '') +
        '.',
      '',
      project.summary,
      '',
      project.approach,
      '',
      project.outcome,
      '',
      `Built with: ${project.tags.join(', ')}.`,
      '',
    ]),
    '## Experience',
    '',
    ...dict.experience.flatMap((entry) => [
      `### ${entry.company} — ${entry.role}`,
      '',
      `${entry.period}, ${entry.location}.`,
      '',
      flatten(entry.description),
      '',
    ]),
    ...llmsProfiles(dict),
    '',
    ...llmsContact(dict),
    '',
  ].join('\n')
}

/* -------------------------------------------------------------------------- */
/* Données structurées schema.org                                              */
/* -------------------------------------------------------------------------- */

const PERSON_ID = `${SITE_URL}/#person`
const BUSINESS_ID = `${SITE_URL}/#business`

/**
 * Comptes de la même personne, déclarés par `sameAs`.
 *
 * C'est ce qui rattache Malt, Codeur, LinkedIn et GitHub au portfolio dans
 * l'index d'un moteur : sans cette arête, un modèle qui lit le profil Codeur ne
 * sait pas que c'est l'auteur de ce site.
 */
function sameAs(dict: Dict): string[] {
  const { contact } = dict
  return [contact.linkedin, contact.codeur, contact.malt, contact.github]
}

/** Zone d'intervention : sur place à Marseille et dans le département, à distance partout. */
const AREA_SERVED = [
  { '@type': 'City', name: 'Marseille' },
  { '@type': 'AdministrativeArea', name: 'Bouches-du-Rhône' },
  { '@type': 'Country', name: 'France' },
]

/** Identité : un seul nœud `Person`, référencé par `@id` partout ailleurs. */
function personNode(dict: Dict, locale: Locale) {
  const { about, contact } = dict
  const job = currentJob(dict)

  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: about.name,
    givenName: 'Léo',
    familyName: 'Bello',
    jobTitle: about.title,
    description: intro(dict),
    url: SITE_URL,
    // La page profil est la référence canonique de l'entité : c'est elle qu'un
    // robot peut lire en entier, pas la scène WebGL.
    mainEntityOfPage: { '@id': `${profileUrl(locale)}#profilepage` },
    image: `${SITE_URL}/og-image.png`,
    email: `mailto:${contact.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Marseille',
      addressRegion: 'Provence-Alpes-Côte d’Azur',
      addressCountry: 'FR',
    },
    sameAs: sameAs(dict),
    knowsAbout: knowsAbout(dict, locale),
    knowsLanguage: ['fr', 'en', 'pt'],
    alumniOf: dict.education.map((entry) => ({
      '@type': 'EducationalOrganization',
      name: entry.school,
    })),
    hasOccupation: {
      '@type': 'Occupation',
      name: locale === 'fr' ? 'Développeur web et IA' : 'Web & AI developer',
      // Code O*NET « Web Developers », celui que Google attend ici.
      occupationalCategory: '15-1254.00',
      skills: COPY[locale].stack,
      occupationLocation: { '@type': 'City', name: 'Marseille' },
    },
    ...(job ? { worksFor: { '@type': 'Organization', name: job.company } } : {}),
    makesOffer: { '@id': `${SITE_URL}/#services` },
  }
}

/**
 * L'activité freelance, en tant qu'entreprise locale.
 *
 * `ProfessionalService` est un sous-type de `LocalBusiness` : c'est le nœud que
 * lit une recherche « développeur web Marseille », là où `Person` répond à une
 * recherche sur un nom. Pas d'adresse postale complète — Léo travaille depuis
 * chez lui et chez ses clients, il n'a pas de local à afficher — donc la ville
 * seule, et la zone servie pour dire jusqu'où il se déplace.
 */
function businessNode(dict: Dict, locale: Locale) {
  const { about, contact } = dict
  return {
    '@type': 'ProfessionalService',
    '@id': BUSINESS_ID,
    name: `${about.name} — ${about.title}`,
    description: intro(dict),
    url: SITE_URL,
    image: `${SITE_URL}/og-image.png`,
    email: contact.email,
    founder: { '@id': PERSON_ID },
    employee: { '@id': PERSON_ID },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Marseille',
      addressRegion: 'Provence-Alpes-Côte d’Azur',
      addressCountry: 'FR',
    },
    areaServed: AREA_SERVED,
    knowsLanguage: ['fr', 'en', 'pt'],
    sameAs: [contact.malt, contact.codeur],
    makesOffer: { '@id': `${SITE_URL}/#services` },
    inLanguage: COPY[locale].htmlLang,
  }
}

function projectId(project: Project): string {
  return `${SITE_URL}/#project-${project.id}`
}

/**
 * Un nœud par réalisation.
 *
 * `WebSite` pour une réalisation publique, à son adresse ; `WebApplication`
 * pour une application privée ou un produit. Deux sous-types de
 * `CreativeWork`, plus précis que lui : c'est ce qui permet à un moteur de
 * répondre « il a fait le site de réservation de BeyondParis Escape » plutôt
 * que « il a publié quelque chose ». `creator` pointe vers la même personne que
 * tout le reste du graphe — c'est cette arête qui attribue le travail.
 */
function projectNode(project: Project, locale: Locale) {
  return {
    '@type': project.website ? 'WebSite' : 'WebApplication',
    '@id': projectId(project),
    name: project.name,
    disambiguatingDescription: project.tagline,
    abstract: project.pitch,
    description: `${project.summary} ${project.approach}`,
    ...(project.website ? { url: project.website } : {}),
    mainEntityOfPage: projectUrl(locale, project.id),
    image: project.screenshots.map((shot) => ({
      '@type': 'ImageObject',
      contentUrl: absolute(shot.src),
      caption: shot.caption,
    })),
    ...(project.website ? {} : { applicationCategory: 'BusinessApplication', operatingSystem: 'Web' }),
    dateCreated: project.period,
    inLanguage: COPY[locale].htmlLang,
    keywords: project.tags.join(', '),
    creator: { '@id': PERSON_ID },
    author: { '@id': PERSON_ID },
  }
}

/** La liste des réalisations, dans l'ordre où le site les met en avant. */
function projectListNode(dict: Dict, locale: Locale) {
  return {
    '@type': 'ItemList',
    '@id': `${SITE_URL}/#work-${locale}`,
    name: COPY[locale].headings.projects,
    itemListElement: dict.projects.map((project, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: projectUrl(locale, project.id),
      item: { '@id': projectId(project) },
    })),
  }
}

/** Offre de services : le nœud que vise une recherche « automatisation IA Marseille » ou « création de site Marseille ». */
function serviceNode(dict: Dict, locale: Locale) {
  return {
    '@type': 'Service',
    '@id': `${SITE_URL}/#services`,
    name:
      locale === 'fr'
        ? 'Développement web et IA : automatisations, sites, applications web et mobiles'
        : 'Web & AI development: automation, websites, web and mobile apps',
    serviceType:
      locale === 'fr'
        ? 'Automatisations IA, création de sites et d’applications web et mobiles'
        : 'AI automation, website and web and mobile app development',
    provider: { '@id': BUSINESS_ID },
    areaServed: AREA_SERVED,
    availableChannel: [
      { '@type': 'ServiceChannel', name: 'Malt', serviceUrl: dict.contact.malt },
      { '@type': 'ServiceChannel', name: 'Codeur', serviceUrl: dict.contact.codeur },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: COPY[locale].headings.services,
      itemListElement: COPY[locale].services.map((service) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: service.name,
          description: service.description,
        },
      })),
    },
  }
}

function websiteNode(dict: Dict) {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: `${dict.about.name} — Portfolio`,
    url: SITE_URL,
    inLanguage: [...LOCALES],
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  }
}

/** Identité partagée par toutes les pages : la personne, l'activité, l'offre, le site. */
function identityNodes(dict: Dict, locale: Locale) {
  return [personNode(dict, locale), businessNode(dict, locale), serviceNode(dict, locale), websiteNode(dict)]
}

function graph(nodes: unknown[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes })
}

/**
 * Données structurées de l'accueil et des pages profil.
 *
 * Toutes partagent l'identité et la liste des réalisations, et ne diffèrent
 * que par le nœud de page. La FAQ n'est déclarée que sur les pages profil, où
 * les questions sont réellement affichées : annoncer une FAQ absente de la page
 * est une raison de sanction, pas un raccourci.
 */
export function buildJsonLd(dict: Dict, page: 'home' | Locale): string {
  const locale: Locale = page === 'home' ? 'fr' : page
  const copy = COPY[locale]
  const shared = [
    ...identityNodes(dict, locale),
    projectListNode(dict, locale),
    ...dict.projects.map((project) => projectNode(project, locale)),
  ]

  const pageNodes =
    page === 'home'
      ? [
          {
            '@type': 'WebPage',
            '@id': `${SITE_URL}/#webpage`,
            url: `${SITE_URL}/`,
            name: copy.title,
            description: intro(dict),
            inLanguage: 'fr',
            isPartOf: { '@id': `${SITE_URL}/#website` },
            about: { '@id': PERSON_ID },
            mainEntity: { '@id': BUSINESS_ID },
            hasPart: { '@id': `${SITE_URL}/#work-fr` },
            primaryImageOfPage: `${SITE_URL}/og-image.png`,
            dateModified: CONTENT_UPDATED,
          },
        ]
      : [
          {
            '@type': 'ProfilePage',
            '@id': `${profileUrl(locale)}#profilepage`,
            url: profileUrl(locale),
            name: copy.title,
            description: copy.description,
            inLanguage: copy.htmlLang,
            isPartOf: { '@id': `${SITE_URL}/#website` },
            mainEntity: { '@id': PERSON_ID },
            hasPart: dict.projects.map((project) => ({ '@id': projectId(project) })),
            // Google lit explicitement ces deux dates sur une ProfilePage.
            dateCreated: '2026-08-27',
            dateModified: CONTENT_UPDATED,
          },
          {
            '@type': 'FAQPage',
            '@id': `${profileUrl(locale)}#faq`,
            inLanguage: copy.htmlLang,
            isPartOf: { '@id': `${profileUrl(locale)}#profilepage` },
            mainEntity: copy.faq(dict).map((entry) => ({
              '@type': 'Question',
              name: entry.question,
              acceptedAnswer: { '@type': 'Answer', text: entry.answer },
            })),
          },
        ]

  return graph([...pageNodes, ...shared])
}

/**
 * Données structurées de la page d'une réalisation : la page, l'œuvre, le fil
 * d'Ariane, et l'identité de l'auteur pour que l'attribution tienne même si un
 * robot n'a lu que cette page-là.
 */
export function buildProjectJsonLd(dict: Dict, locale: Locale, project: Project): string {
  const copy = COPY[locale]
  const url = projectUrl(locale, project.id)

  return graph([
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: projectPageTitle(dict, locale, project),
      description: project.pitch,
      inLanguage: copy.htmlLang,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      mainEntity: { '@id': projectId(project) },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      primaryImageOfPage: project.screenshots[0] ? absolute(project.screenshots[0].src) : undefined,
      dateModified: CONTENT_UPDATED,
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: dict.about.name, item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: copy.headings.projects, item: profileUrl(locale) },
        { '@type': 'ListItem', position: 3, name: project.name, item: url },
      ],
    },
    projectNode(project, locale),
    ...identityNodes(dict, locale),
  ])
}
