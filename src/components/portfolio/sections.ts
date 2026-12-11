import type { PortfolioSection } from '../../config/landmarks'
import { format, type Dictionary } from '../../i18n'
import { nonBreaking } from '../../i18n/typography'
import type { MotifId } from './illustration/motifs'

/**
 * Normalisation du contenu du portfolio en « diapositives ».
 *
 * Cinq lieux montrent cinq natures de contenu — des missions, une biographie,
 * des listes de compétences, un cursus, des liens. Les rendre chacun avec sa
 * mise en page aurait donné cinq panneaux à maintenir et cinq façons de
 * naviguer à apprendre pour le joueur.
 *
 * Tout se ramène donc ici à une seule forme : un titre, une ligne de contexte,
 * des paragraphes, des étiquettes, des liens — chaque champ optionnel. Le
 * panneau ne connaît que cette forme, et ajouter un lieu revient à ajouter un
 * `case` dans la fonction ci-dessous.
 */

export interface PortfolioLink {
  label: string
  href: string
}

export interface PortfolioPhoto {
  /** Chemin servi depuis `public/`. Sensible à la casse en production. */
  src: string
  /**
   * Légende de la photo.
   *
   * Elle sert deux fois : attribut `alt` de l'image, et ligne affichée sous la
   * photo en plein écran. Un `alt` dérivé du nom du projet — « Prospeo —
   * Prospection automatisée » — ne dit pas ce qu'on regarde ; une légende
   * écrite, si.
   */
  caption: string
  /**
   * `contain` : l'image doit se voir en entier.
   *
   * Le cadre impose un 4:3 recadré par le haut, ce qui convient à une capture
   * d'écran — son en-tête suffit à la reconnaître. Une maquette ordinateur et
   * téléphone, elle, est une composition : recadrée, elle perd le téléphone
   * posé à droite, et un visuel chiffré perd ses chiffres. Le cadre de la
   * diapositive prend donc leur rapport, 1376 × 730. Le choix est écrit
   * dans le contenu plutôt que deviné d'après le rapport de l'image, parce que
   * ce rapport n'est connu qu'au chargement : le cadre changerait de mode sous
   * les yeux du visiteur.
   *
   * `string` et non le littéral : un JSON importé ne garde pas ses littéraux.
   * Toute autre valeur que `contain` vaut l'absence.
   */
  fit?: string
}

/** Une ligne de parcours : un poste ou un diplôme. */
export interface PortfolioTimelineEntry {
  id: string
  title: string
  detail: string
  /** Absente pour un diplôme sans date : la ligne est alors omise. */
  period?: string
}

export interface PortfolioSlide {
  /** Clé stable. Amorce le tirage de l'illustration et sert de `key` React. */
  id: string
  /**
   * Rang de la teinte d'accent.
   *
   * Assigné, jamais tiré au sort : c'est ce qui garantit que deux diapositives
   * voisines n'ont pas la même couleur (voir `ProjectIllustration`). Pour les
   * projets c'est la position dans `experience`, ailleurs le rang dans la
   * section.
   */
  accentIndex: number
  /** Motif imposé, quand le contenu ne porte pas d'étiquettes exploitables. */
  motif?: MotifId
  title: string
  meta?: string
  /**
   * Captures du produit, quand il y en a.
   *
   * Elles prennent la place de l'illustration générée — montrer les écrans
   * réels d'un produit qu'on a mis en ligne dit plus qu'un motif isométrique,
   * mais seulement pour les produits personnels : une mission client n'a pas
   * d'écran qu'on puisse publier.
   *
   * Plusieurs plutôt qu'une : un produit ne se raconte pas depuis un seul
   * écran, et le panneau sait maintenant les faire défiler.
   */
  photos?: readonly PortfolioPhoto[]
  paragraphs?: readonly string[]
  /** Parcours, du plus récent au plus ancien. */
  timeline?: readonly PortfolioTimelineEntry[]
  tags?: readonly string[]
  links?: readonly PortfolioLink[]
}

/**
 * Ordre d'affichage des familles de compétences.
 *
 * Écrit à la main plutôt que dérivé de `Object.keys` : l'ordre d'un objet JSON
 * n'est pas un contrat, et on veut l'IA en premier — c'est ce que cherchent les
 * clients, et l'ordre du profil publié partout ailleurs.
 */
const SKILL_GROUPS = [
  'data_ml',
  'frontend',
  'backend',
  'cloud_devops',
  'tools_methods',
  'soft_skills',
] as const

export function buildSlides(section: PortfolioSection, dict: Dictionary): PortfolioSlide[] {
  return rawSlides(section, dict).map((slide) => ({
    ...slide,
    meta: slide.meta && nonBreaking(slide.meta),
    paragraphs: slide.paragraphs?.map(nonBreaking),
    photos: slide.photos?.map((photo) => ({ ...photo, caption: nonBreaking(photo.caption) })),
    timeline: slide.timeline?.map((entry) => ({ ...entry, detail: nonBreaking(entry.detail) })),
  }))
}

function rawSlides(section: PortfolioSection, dict: Dictionary): PortfolioSlide[] {
  switch (section) {
    case 'projects': {
      // Les réalisations ouvrent la section, devant les missions en équipe,
      // dans l'ordre où le dictionnaire les met en avant. Ce sont celles dont
      // le périmètre est tenu de bout en bout — cadrage, conception, mise en
      // ligne — donc celles qui montrent le plus de ce que sait faire l'auteur,
      // et pas seulement ce qu'on lui a confié.
      const products = dict.projects.map((project, index) => ({
        id: project.id,
        accentIndex: index,
        title: project.name,
        // Le client est omis quand il porte le nom du projet : « BeyondParis
        // Escape · BeyondParis Escape · … » ne dirait rien de plus.
        meta: [project.client === project.name ? null : project.client, project.tagline, project.period]
          .filter(Boolean)
          .join(' · '),
        // Tableau vide = pas de capture disponible, on retombe sur
        // l'illustration. `undefined` plutôt qu'un tableau vide : le panneau
        // n'a alors qu'un seul cas d'absence à connaître.
        photos: project.screenshots.length > 0 ? project.screenshots : undefined,
        paragraphs: [project.summary, project.approach, project.outcome],
        tags: project.tags,
        // Un site en ligne se montre mieux qu'il ne se décrit : quand la
        // réalisation est publique, le lien est le dernier mot de la diapositive.
        links: project.website
          ? [{ label: dict.ui.portfolio.visitSite, href: project.website }]
          : undefined,
      }))

      // Une mission racontée comme réalisation ne se raconte pas deux fois.
      // Elle reste dans `experience` — le parcours, le CV et la page texte en
      // ont besoin —, mais sa diapositive cède la place au projet qui la montre.
      const told = new Set(dict.projects.map((project) => project.mission).filter(Boolean))

      // L'index conservé est celui du tableau **complet** : masquer un projet
      // ne doit pas reteindre tous les suivants. Il est décalé du nombre de
      // produits personnels, sans quoi la première mission reprendrait la
      // teinte de la première diapositive.
      const missions = dict.experience
        .map((entry, position) => ({ entry, position }))
        .filter(({ entry }) => entry.featured && !told.has(entry.id))
        .map(({ entry, position }) => ({
          id: entry.id,
          accentIndex: products.length + position,
          title: entry.company,
          meta: `${entry.role} · ${entry.period}`,
          // Facultatif côté mission : la plupart n'ont pas d'écran publiable,
          // et gardent alors leur illustration.
          photos: entry.screenshots?.length ? entry.screenshots : undefined,
          // Même découpage que la biographie : une mission se raconte en
          // contexte, construction, puis ce qu'elle démontre — le même gabarit
          // que les produits personnels juste au-dessus. Les missions courtes
          // n'ont que deux blocs, et celles d'une seule phrase en gardent un.
          paragraphs: entry.description.split('\n\n'),
          tags: entry.tags,
        }))

      return [...products, ...missions]
    }

    case 'bio':
      return [
        {
          id: 'bio',
          accentIndex: 0,
          motif: 'lattice',
          title: dict.about.name,
          meta: `${dict.about.title} · ${dict.about.location}`,
          // La biographie est rédigée en blocs séparés par une ligne vide.
          // On respecte ce découpage plutôt que de tout couler en un pavé.
          paragraphs: dict.about.bio.split('\n\n'),
        },
      ]

    case 'skills':
      // Pas de motif imposé : les étiquettes d'une famille sont justement ce qui
      // doit décider de sa forme. « PyTorch » donne un treillis, « PostgreSQL »
      // des strates — la famille se reconnaît donc à sa silhouette.
      return SKILL_GROUPS.map((group, index) => ({
        id: `skills-${group}`,
        accentIndex: index,
        title: dict.ui.skillGroups[group],
        paragraphs: [dict.ui.skillSummaries[group]],
        tags: dict.skills[group],
      }))

    case 'background':
      // Deux diapositives et non une par poste : les missions importantes sont
      // déjà racontées dans « Projets ». Ce qu'on vient chercher ici, c'est la
      // suite des postes, qui se lit d'un coup d'œil.
      return [
        {
          id: 'experience',
          accentIndex: 0,
          motif: 'pipeline',
          title: dict.ui.background.experience,
          timeline: dict.experience.map((entry) => ({
            id: entry.id,
            title: entry.company,
            detail: entry.role,
            period: entry.period,
          })),
        },
        {
          id: 'education',
          accentIndex: 1,
          motif: 'strata',
          title: dict.ui.background.education,
          timeline: dict.education.map((entry, index) => ({
            id: `education-${index}`,
            title: entry.school,
            detail: entry.degree,
            period: entry.period || undefined,
          })),
        },
      ]

    case 'contact':
      return [
        {
          id: 'contact',
          accentIndex: 0,
          motif: 'pipeline',
          title: dict.about.name,
          meta: dict.about.title,
          paragraphs: [
            format(dict.ui.contactLabels.intro, { location: dict.contact.location }),
          ],
          links: [
            { label: dict.ui.contactLabels.email, href: `mailto:${dict.contact.email}` },
            { label: dict.ui.contactLabels.linkedin, href: dict.contact.linkedin },
            { label: dict.ui.contactLabels.github, href: dict.contact.github },
            { label: dict.ui.contactLabels.malt, href: dict.contact.malt },
            { label: dict.ui.contactLabels.codeur, href: dict.contact.codeur },
          ],
        },
      ]
  }
}
