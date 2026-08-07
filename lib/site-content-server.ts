import {
  defaultSiteContent,
  type SiteContent,
  type SiteContentKey,
} from "@/lib/site-content";

const API_BASE = process.env.API_PROXY_TARGET ?? "http://localhost:4000/api";

export async function fetchSiteContent(key: SiteContentKey): Promise<SiteContent> {
  try {
    const res = await fetch(`${API_BASE}/site-content/${key}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return defaultSiteContent[key];
    return (await res.json()) as SiteContent;
  } catch {
    return defaultSiteContent[key];
  }
}
