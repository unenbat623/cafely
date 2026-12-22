/**
 * The guest's latest order in this browser tab. It stays "pending" until the
 * ticket page has loaded, so a reload in the middle of submitting still ends
 * on the ticket instead of an empty menu.
 */
const DAY = 86_400_000;
const key = (slug: string) => "cafely:order:" + slug;

export function rememberOrder(slug: string, id: string, pending: boolean) {
  try { sessionStorage.setItem(key(slug), JSON.stringify({ id, pending, at: Date.now() })); }
  catch { /* Private browsing may disable storage. */ }
}

export function lastOrder(slug: string): { id: string; pending: boolean } | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key(slug)) || "null");
    if (!saved || typeof saved.id !== "string" || !(Date.now() - saved.at < DAY)) return null;
    return { id: saved.id, pending: saved.pending === true };
  } catch { return null; }
}
