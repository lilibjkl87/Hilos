import Link from "next/link";
import { Logo } from "./Logo";
import { mergeCategoriesForDisplay } from "@/lib/categories-display";
import { fetchCatalogCategories } from "@/lib/catalog-server";

export async function Footer() {
  const apiCategories = await fetchCatalogCategories().catch(() => []);
  const footerCategories = mergeCategoriesForDisplay(apiCategories).slice(0, 5);

  return (
    <footer className="mt-auto bg-brand-navy text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo variant="light" />
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Tu tienda textil en linea con pagos seguros y envio a todo Mexico.
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-semibold">Tienda</h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <Link href="/productos" className="hover:text-white">
                Todos los productos
              </Link>
            </li>
            {footerCategories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/productos/categoria/${c.slug}`}
                  className="hover:text-white"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold">Empresa</h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <Link href="/nosotros" className="hover:text-white">
                Nosotros
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-white">
                Blog
              </Link>
            </li>
            <li>
              <Link href="/contacto" className="hover:text-white">
                Contacto
              </Link>
            </li>
            <li>
              <Link href="/ayuda" className="hover:text-white">
                Centro de ayuda
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold">Contacto</h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>ventas@hilo-connect.mx</li>
            <li>800 123 4567</li>
            <li>Lun-Vie 8:00-20:00</li>
            <li>Sab 9:00-14:00</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-white/60 sm:flex-row">
          <p>
            (c) {new Date().getFullYear()} hilo-connect. Todos los derechos
            reservados.
          </p>
          <div className="flex gap-4">
            <Link href="/ayuda#privacidad" className="hover:text-white">
              Privacidad
            </Link>
            <Link href="/ayuda#terminos" className="hover:text-white">
              Terminos
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
