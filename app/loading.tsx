export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 flex flex-col items-center gap-3">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-brand-magenta border-t-transparent"
        aria-hidden
      />
      <p className="text-sm text-gray-500">Cargando…</p>
    </div>
  );
}
