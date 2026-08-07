"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            background: "#fff",
            color: "#1a1a2e",
            fontFamily: "system-ui, -apple-system, sans-serif",
            textAlign: "center",
          }}
        >
          <div>
            <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
              Algo salió mal
            </h1>
            <p style={{ margin: "0 0 1.25rem", color: "#555" }}>
              Hubo un error inesperado en la aplicación.
            </p>
            <button
              onClick={reset}
              style={{
                cursor: "pointer",
                border: 0,
                borderRadius: 8,
                background: "#8a2be2",
                color: "#fff",
                padding: "0.6rem 1.25rem",
                fontSize: "1rem",
              }}
            >
              Reintentar
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
