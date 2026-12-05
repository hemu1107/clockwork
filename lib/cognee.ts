// Cognee Cloud: the agent's long-term memory of decisions and outcomes.
// Docs: https://docs.cognee.ai/cognee-cloud/http-api  (X-Api-Key, /api/v1/add, /cognify, /search)
const DATASET = "clockwork_decisions";

const headers = (json = false): Record<string, string> => {
  const h: Record<string, string> = { "X-Api-Key": process.env.COGNEE_API_KEY! };
  if (process.env.COGNEE_TENANT_ID) h["X-Tenant-Id"] = process.env.COGNEE_TENANT_ID;
  if (json) h["Content-Type"] = "application/json";
  return h;
};
const base = () => (process.env.COGNEE_BASE_URL || "").replace(/\/+$/, "").replace(/\/api$/, "");
export const cogneeEnabled = () => Boolean(process.env.COGNEE_API_KEY && process.env.COGNEE_BASE_URL);

async function withTimeout<T>(ms: number, fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fn(ctl.signal);
  } finally {
    clearTimeout(t);
  }
}

/** Store one decision record and start graph building in the background. Never throws. */
export async function remember(text: string): Promise<void> {
  if (!cogneeEnabled()) return;
  try {
    await withTimeout(8000, async (signal) => {
      const form = new FormData();
      form.append("datasetName", DATASET);
      form.append("raw_data", text);
      const add = await fetch(`${base()}/api/v1/add`, { method: "POST", headers: headers(), body: form, signal });
      if (!add.ok) throw new Error(`Cognee add ${add.status}`);
      await fetch(`${base()}/api/v1/cognify`, {
        method: "POST",
        headers: headers(true),
        body: JSON.stringify({ datasets: [DATASET], run_in_background: true }),
        signal,
      });
    });
  } catch (e) {
    console.error("Cognee remember skipped:", e);
  }
}

/** Ask memory a question. Returns a short answer string, or null if memory is unavailable or empty. */
export async function recall(question: string): Promise<string | null> {
  if (!cogneeEnabled()) return null;
  try {
    return await withTimeout(9000, async (signal) => {
      const res = await fetch(`${base()}/api/v1/search`, {
        method: "POST",
        headers: headers(true),
        body: JSON.stringify({ query: question, search_type: "GRAPH_COMPLETION", datasets: [DATASET] }),
        signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const first = Array.isArray(json) ? json[0] : json;
      let out = first?.search_result ?? first?.answer ?? first;
      if (Array.isArray(out)) out = out.join(" ");
      if (typeof out !== "string") out = JSON.stringify(out);
      out = out.trim();
      if (!out || /no (relevant )?(information|context|data)/i.test(out)) return null;
      return out.slice(0, 600);
    });
  } catch (e) {
    console.error("Cognee recall skipped:", e);
    return null;
  }
}
