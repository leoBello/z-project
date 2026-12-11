const NB = ' '

/**
 * Pose les espaces insécables du français.
 *
 * Dans une colonne étroite — le panneau sur un téléphone —, une ligne qui
 * commence par « : » ou un nombre coupé en « 29 / 000 » se lit comme une faute.
 *
 * Posées à l'affichage plutôt que dans les dictionnaires : le caractère est
 * invisible, et une phrase corrigée à la main le perdrait sans que rien ne le
 * montre. L'anglais traverse inchangé, aucun de ces motifs n'y existe.
 */
export function nonBreaking(text: string): string {
  return text
    .replace(/ (?=[:;?!»%€])/g, NB)
    .replace(/« /g, `«${NB}`)
    .replace(/(\d) (?=\d{3}(?!\d)|h\b)/g, `$1${NB}`)
}
