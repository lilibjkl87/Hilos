import { NextResponse } from "next/server";

const TARGET = (
  process.env.API_PROXY_TARGET ?? "http://127.0.0.1:4000/api"
).replace("http://localhost:", "http://127.0.0.1:");

async function handler(req: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const url = new URL(req.url);
  const targetUrl = `${TARGET}/${path.join("/")}${url.search}`;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  const authorization = req.headers.get("authorization");
  if (contentType) headers.set("content-type", contentType);
  if (authorization) headers.set("authorization", authorization);

  const init: RequestInit = {
    method: req.method,
    headers,
    // GET/HEAD should not have body
    body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer(),
    redirect: "manual",
  };

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (e: unknown) {
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        error:
          "No se pudo conectar con la API. Ejecuta en la terminal: npm run dev (inicia web + API). Si ya corre, revisa que el puerto 4000 esté libre.",
        code: "API_OFFLINE",
        detail,
        target: TARGET,
      },
      { status: 502 }
    );
  }

  const upstreamContentType = upstream.headers.get("content-type") ?? "";
  const respHeaders = new Headers(upstream.headers);
  // avoid encoding issues
  respHeaders.delete("content-encoding");

  if (upstreamContentType.includes("application/json")) {
    const raw = await upstream.text();
    try {
      const data = raw ? JSON.parse(raw) : {};
      return NextResponse.json(data, {
        status: upstream.status,
        headers: respHeaders,
      });
    } catch {
      return NextResponse.json(
        {
          error: "Respuesta inválida de la API.",
          code: "UPSTREAM_INVALID",
        },
        { status: 502, headers: respHeaders }
      );
    }
  }

  const buf = await upstream.arrayBuffer();
  return new NextResponse(buf, { status: upstream.status, headers: respHeaders });
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(req: Request, ctx: RouteContext) {
  return handler(req, ctx);
}
export async function POST(req: Request, ctx: RouteContext) {
  return handler(req, ctx);
}
export async function PUT(req: Request, ctx: RouteContext) {
  return handler(req, ctx);
}
export async function PATCH(req: Request, ctx: RouteContext) {
  return handler(req, ctx);
}
export async function DELETE(req: Request, ctx: RouteContext) {
  return handler(req, ctx);
}
