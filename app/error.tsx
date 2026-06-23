"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const hint =
    error.message.includes("fetch") ||
    error.message.includes("API") ||
    error.message.includes("Base de datos")
      ? "Revisa que estén corriendo npm run db:dev y npm run dev."
      : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-brand-navy">Algo salió mal</h1>
      <p className="mt-3 text-sm text-gray-600">{error.message}</p>
      {hint && <p className="mt-2 text-sm text-amber-800">{hint}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={() => reset()}>
          Reintentar
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Ir al inicio</Link>
        </Button>
      </div>
    </div>
  );
}
