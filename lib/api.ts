export const API_BASE = "/api";
const DIRECT_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:4000/api";

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {}
): Promise<T> {
  const headers = new Headers(opts.headers);
  headers.set("Content-Type", "application/json");
  if (opts.token) headers.set("Authorization", `Bearer ${opts.token}`);

  let res: Response;
  try {
    res = await request(`${API_BASE}${path}`, opts, headers);
  } catch {
    res = await requestDirect(path, opts, headers);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (isProxyOffline(text, res.status)) {
      const fallback = await requestDirect(path, opts, headers);
      if (fallback.ok) return (await fallback.json()) as T;
      const fallbackText = await fallback.text().catch(() => "");
      throw new Error(formatApiError(fallbackText, fallback.status));
    }
    throw new Error(formatApiError(text, res.status));
  }
  return (await res.json()) as T;
}

function request(url: string, opts: RequestInit, headers: Headers) {
  return fetch(url, {
    ...opts,
    headers,
    cache: "no-store",
  });
}

async function requestDirect(
  path: string,
  opts: RequestInit,
  headers: Headers
) {
  try {
    return await request(`${DIRECT_API_BASE}${path}`, opts, headers);
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Ejecuta npm run db:dev y luego npm run dev."
    );
  }
}

function isProxyOffline(text: string, status: number) {
  if (status !== 502) return false;
  try {
    const data = JSON.parse(text) as { code?: string };
    return data.code === "API_OFFLINE";
  } catch {
    return false;
  }
}

function formatApiError(text: string, status: number): string {
  try {
    const data = JSON.parse(text) as {
      error?: unknown;
      code?: string;
      details?: { field: string; message: string }[];
    };
    if (data.code === "API_OFFLINE") {
      return (
        (typeof data.error === "string" && data.error) ||
        "API no disponible. Ejecuta npm run dev en la carpeta del proyecto."
      );
    }
    if (typeof data.error === "string" && data.error.length > 0) {
      return data.error;
    }
    if (Array.isArray(data.details) && data.details.length > 0) {
      return data.details
        .map((d) => `${d.field}: ${d.message}`)
        .join(" · ");
    }
  } catch {
    /* not json */
  }
  return text.trim() || `Error del servidor (${status})`;
}
