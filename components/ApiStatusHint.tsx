"use client";

import { useCallback, useEffect, useState } from "react";

type Health = {
  ok?: boolean;
  database?: boolean;
  error?: string;
};

export function ApiStatusHint() {
  const [issue, setIssue] = useState<"api" | "db" | null>(null);
  const [checking, setChecking] = useState(true);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const r = await fetch("/api/health", { cache: "no-store" });
      const data = (await r.json().catch(() => ({}))) as Health;
      if (r.status === 503 || data.database === false) {
        setIssue("db");
        return;
      }
      if (!r.ok) {
        setIssue("api");
        return;
      }
      setIssue(null);
    } catch {
      setIssue("api");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void check();
  }, [check]);

  if (!issue) return null;

  const isDb = issue === "db";

  return (
    <div
      role="status"
      className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      <strong>
        {isDb ? "Base de datos apagada." : "API no disponible."}
      </strong>{" "}
      {isDb ? (
        <>
          En una terminal:{" "}
          <code className="rounded bg-amber-100 px-1">npm run db:dev</code> (si
          dice que ya corre, está bien). Luego{" "}
          <code className="rounded bg-amber-100 px-1">npm run dev</code>.
        </>
      ) : (
        <>
          Ejecuta{" "}
          <code className="rounded bg-amber-100 px-1">npm run dev</code> (web +
          API). Antes, si hace falta:{" "}
          <code className="rounded bg-amber-100 px-1">npm run db:dev</code>.
        </>
      )}{" "}
      Comprueba{" "}
      <a
        href="/api/health"
        className="underline"
        target="_blank"
        rel="noreferrer"
      >
        /api/health
      </a>{" "}
      o{" "}
      <code className="rounded bg-amber-100 px-1">npm run dev:check</code>.{" "}
      <button
        type="button"
        onClick={() => void check()}
        disabled={checking}
        className="ml-1 font-semibold underline disabled:opacity-50"
      >
        {checking ? "Comprobando…" : "Reintentar"}
      </button>
    </div>
  );
}
