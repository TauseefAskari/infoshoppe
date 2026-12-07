/** Build a width-based srcSet for Pexels-hosted images. Other hosts get no srcSet. */
export function buildSrcSet(url, widths = [400, 800, 1200]) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'images.pexels.com') return undefined;
    return widths
      .map((w) => {
        const u = new URL(url);
        u.searchParams.set('w', String(w));
        return `${u.toString()} ${w}w`;
      })
      .join(', ');
  } catch {
    return undefined;
  }
}
