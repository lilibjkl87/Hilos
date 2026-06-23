export function ServiceBanner({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-4">
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Aviso:</strong> {message}
      </p>
    </div>
  );
}
