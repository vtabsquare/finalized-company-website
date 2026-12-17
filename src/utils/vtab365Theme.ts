export type Vtab365EmbedTheme = 'dark' | 'light';

/** Returns true when `url` points to an embeddable VTAB 365 demo portal that supports `?theme=`. */
export function isVtab365DemoUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  return (
    /\/demo(\?|$)/i.test(trimmed) &&
    /(vtab360\.vtabsquare\.com|office\.vtabsquare\.com|127\.0\.0\.1:8003)/i.test(trimmed)
  );
}

/** Sets or replaces the `theme` query parameter on a VTAB 365 embed URL. */
export function withVtab365EmbedTheme(url: string, theme: Vtab365EmbedTheme): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return trimmed;
  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.set('theme', theme);
    return parsed.toString();
  } catch {
    const cleaned = trimmed
      .replace(/([?&])theme=[^&]*(&|$)/i, (_, p1, p2) => (p2 ? p1 : ''))
      .replace(/[?&]$/, '');
    return `${cleaned}${cleaned.includes('?') ? '&' : '?'}theme=${theme}`;
  }
}
