import type { ApiCatalogProduct } from "@/lib/catalog";

const API_BASE = process.env.API_PROXY_TARGET ?? "http://localhost:4000/api";

export class CatalogFetchError extends Error {
  constructor(
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = "CatalogFetchError";
  }
}

async function catalogFetch<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("aborted") || msg.includes("timeout")) {
      throw new CatalogFetchError(
        "La API tardó demasiado. ¿Está corriendo npm run dev y npm run db:dev?",
        "TIMEOUT"
      );
    }
    throw new CatalogFetchError(
      "No se pudo conectar con la API (puerto 4000). Ejecuta: npm run db:dev y luego npm run dev.",
      "API_OFFLINE"
    );
  }

  const text = await res.text().catch(() => "");

  if (!res.ok) {
    let message = text || `Catalog API ${res.status}`;
    try {
      const data = JSON.parse(text) as { error?: string };
      if (data.error) {
        message = data.error;
        if (
          message.includes("Connection terminated") ||
          message.includes("ECONNREFUSED") ||
          message.includes("connect")
        ) {
          message =
            "Base de datos no disponible. En otra terminal ejecuta: npm run db:dev";
        }
      }
    } catch {
      /* plain text */
    }
    throw new CatalogFetchError(message, "API_ERROR");
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new CatalogFetchError("Respuesta inválida de la API", "PARSE_ERROR");
  }
}

export async function fetchCatalogProducts(params?: {
  q?: string;
  category?: string;
  supplierId?: string;
}): Promise<ApiCatalogProduct[]> {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.category) search.set("category", params.category);
  if (params?.supplierId) search.set("supplierId", params.supplierId);
  const qs = search.toString();
  return catalogFetch<ApiCatalogProduct[]>(
    `/catalog/products${qs ? `?${qs}` : ""}`
  );
}

export async function fetchCatalogProductBySlug(
  slug: string
): Promise<ApiCatalogProduct | null> {
  try {
    return await catalogFetch<ApiCatalogProduct>(
      `/catalog/products/${encodeURIComponent(slug)}`
    );
  } catch (e) {
    if (e instanceof CatalogFetchError && e.code === "API_ERROR") return null;
    throw e;
  }
}

export type ApiCategory = { id: string; name: string; slug: string };

export async function fetchCatalogCategories(): Promise<ApiCategory[]> {
  return catalogFetch<ApiCategory[]>("/catalog/categories");
}

export async function fetchCatalogCategoryBySlug(
  slug: string
): Promise<ApiCategory | undefined> {
  const cats = await fetchCatalogCategories();
  return cats.find((c) => c.slug === slug);
}
