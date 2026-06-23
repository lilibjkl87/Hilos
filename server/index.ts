import "dotenv/config";
import express from "express";
import { ZodError } from "zod";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { apiRouter } from "./router";
import { friendlyDatabaseMessage, isDatabaseError } from "./db-errors";

const app = express();
const port = Number(process.env.API_PORT ?? 4000);

app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", apiRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

type HttpError = Error & { status?: number };

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
  void _next;
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({
      field: i.path.join(".") || "campo",
      message: i.message,
    }));
    const summary = details
      .map((d) => {
        const labels: Record<string, string> = {
          name: "Nombre",
          slug: "Slug",
          description: "Descripción",
          categoryId: "Categoría",
        };
        const label = labels[d.field] ?? d.field;
        if (d.message.includes("Too small")) {
          const min = d.message.match(/>=\s*(\d+)/)?.[1];
          return min
            ? `${label}: mínimo ${min} caracteres`
            : `${label}: valor muy corto`;
        }
        return `${label}: ${d.message}`;
      })
      .join(" · ");
    return res.status(400).json({ error: summary, details });
  }

  if (isDatabaseError(err)) {
    return res.status(503).json({
      error: friendlyDatabaseMessage(err),
      code: "DATABASE_OFFLINE",
    });
  }

  const httpError = err as Partial<HttpError>;
  const status = typeof httpError.status === "number" ? httpError.status : 500;
  const message =
    typeof httpError.message === "string" ? httpError.message : "Internal error";
  res.status(status).json({ error: message });
  }
);

const server = app.listen(port, () => {
  console.log(`[api] listening on http://localhost:${port}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[api] Puerto ${port} ocupado. Cierra el otro proceso (Ctrl+C) o ejecuta:`
    );
    console.error(`      netstat -ano | findstr :${port}`);
    console.error(`      taskkill /PID <numero> /F`);
    process.exit(1);
  }
  console.error("[api] Error al iniciar:", err);
  process.exit(1);
});
