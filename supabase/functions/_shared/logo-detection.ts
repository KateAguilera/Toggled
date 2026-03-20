/**
 * Logo detection utility — home link approach.
 *
 * The site's logo is almost always the image inside the header/nav link that
 * points to the homepage. This avoids press grids, hero images, and wrong logos.
 *
 * Priority:
 * 1. homeLinkLogoUrl (img inside header/nav link to homepage)
 * 2. apple-touch-icon
 * 3. favicon
 * 4. null (fail gracefully)
 */

export interface PickLogoInput {
  /** Img inside header/nav link to homepage — primary source */
  homeLinkLogoUrl?: string | null;
  /** Fallback: favicon or apple-touch-icon only */
  faviconUrl?: string | null;
  appleTouchIconUrl?: string | null;
}

function isValidLogoUrl(url: string | null | undefined): boolean {
  return !!(url && url.trim() && !url.startsWith('data:'));
}

/**
 * Pick the best logo URL. Returns null if no valid match (fail gracefully).
 */
export function pickLogo(input: PickLogoInput): string | null {
  const { homeLinkLogoUrl, appleTouchIconUrl, faviconUrl } = input;

  if (isValidLogoUrl(homeLinkLogoUrl)) return homeLinkLogoUrl!;
  if (isValidLogoUrl(appleTouchIconUrl)) return appleTouchIconUrl!;
  if (isValidLogoUrl(faviconUrl)) return faviconUrl!;

  return null;
}
