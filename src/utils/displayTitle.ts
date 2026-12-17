/** Words that stay lowercase inside a title, as in US headline style. */
const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'vs', 'via', 'with']);

/**
 * Shows a title typed into the admin pages in the site's style: every main word starts
 * with a capital letter, the company name is written VTAB, and known typing errors are fixed.
 * The record in the database is not changed.
 */
export function displayTitle(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bVtab\b/g, 'VTAB')
    .replace(/\bPerformace\b/gi, 'Performance')
    .replace(/\bPowerBI\b/g, 'Power BI')
    // The product was renamed on the site; older banner records still say Qlik.
    .replace(/\bQlik to Power BI\b/gi, 'QlikView to Power BI')
    .split(' ')
    .map((word, index) => (index > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}
