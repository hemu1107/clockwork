// You.com Search API: live news with sources. Docs: https://you.com/docs/api-reference/search/v1-search
export type RawNews = { title: string; url: string; source: string; date?: string; snippet: string };

export async function fetchNews(ticker: string, company: string): Promise<RawNews[]> {
  const key = process.env.YOU_API_KEY || process.env.YDC_API_KEY;
  if (!key) throw new Error("YOU_API_KEY is not set");

  const res = await fetch("https://ydc-index.io/v1/search", {
    method: "POST",
    headers: { "X-API-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `${company} (${ticker}) stock news`,
      count: 8,
      freshness: "month",
      country: "US",
      language: "EN",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`You.com search failed: ${res.status}`);
  const json = await res.json();
  const items = [...(json?.results?.news ?? []), ...(json?.results?.web ?? [])] as Record<string, unknown>[];

  const seen = new Set<string>();
  const titleKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
  const out: RawNews[] = [];
  for (const r of items) {
    const url = String(r.url ?? "");
    const tk = titleKey(String(r.title ?? url));
    if (!url || seen.has(url) || seen.has(tk)) continue;
    seen.add(url);
    seen.add(tk);
    let source = "";
    try {
      source = new URL(url).hostname.replace(/^www\./, "");
    } catch {}
    const snippets = Array.isArray(r.snippets) ? (r.snippets as string[]).join(" ") : "";
    out.push({
      title: String(r.title ?? url),
      url,
      source,
      date: (r.page_age as string) || undefined,
      snippet: String(r.description ?? snippets ?? "").slice(0, 500),
    });
    if (out.length >= 8) break;
  }
  return out;
}
