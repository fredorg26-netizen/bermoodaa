export function safeHref(url: string | undefined | null): string {
  const u = (url ?? "").trim();
  if (!u) return "#";
  if (u.startsWith("/") || u.startsWith("#")) return u;
  if (/^(https?:|mailto:|tel:|tg:)/i.test(u)) return u;
  if (/^[\w.-]+\.[a-z]{2,}/i.test(u)) return `https://${u}`;
  return "#";
}
