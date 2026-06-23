import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-sm font-semibold text-brand-magenta">404</p>
      <h1 className="mt-2 text-2xl font-bold text-brand-navy">
        Pagina no encontrada
      </h1>
      <p className="mt-3 text-sm text-gray-600">
        El enlace no existe o el contenido ya no esta disponible.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Inicio</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/productos">Catalogo</Link>
        </Button>
      </div>
    </div>
  );
}
