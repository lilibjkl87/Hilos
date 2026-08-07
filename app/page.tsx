import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { StatsBar } from "@/components/home/StatsBar";
import { TrustBar } from "@/components/home/TrustBar";
import { WhyBuy } from "@/components/home/WhyBuy";
import { CategoryCard } from "@/components/CategoryCard";
import { ProductCard } from "@/components/ProductCard";
import { mergeCategoriesForDisplay } from "@/lib/categories-display";
import { mapApiProducts } from "@/lib/catalog";
import {
  fetchCatalogCategories,
  fetchCatalogProducts,
} from "@/lib/catalog-server";
import { fetchSiteContent } from "@/lib/site-content-server";
import { CreditCard, PackageCheck, Truck } from "lucide-react";

export default async function HomePage() {
  let catalogProducts: ReturnType<typeof mapApiProducts> = [];
  let dbWarning: string | null = null;

  const apiCategories = await fetchCatalogCategories().catch(() => []);
  const displayCategories = mergeCategoriesForDisplay(apiCategories);
  const homeContent = await fetchSiteContent("home");

  try {
    catalogProducts = mapApiProducts(await fetchCatalogProducts());
  } catch (e: unknown) {
    dbWarning =
      e instanceof Error
        ? e.message
        : "No se pudo cargar el catalogo. Revisa npm run db:dev y npm run dev.";
  }

  const bestsellers = catalogProducts.slice(0, 8);

  return (
    <>
      <Hero categories={displayCategories} content={homeContent} />
      {dbWarning && (
        <div className="mx-auto max-w-7xl px-4 pt-4">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Catalogo en linea no disponible:</strong> {dbWarning}
          </p>
        </div>
      )}
      <TrustBar />

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-navy">
            Explora nuestras categorias
          </h2>
          <Link
            href="/productos"
            className="text-sm font-semibold text-brand-magenta hover:underline"
          >
            Ver todas
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {displayCategories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      </section>

      <section className="bg-gray-50 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-8 lg:grid-cols-4">
            <div className="lg:col-span-3">
              <div className="mb-8 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-brand-navy">
                  Productos mas buscados
                </h2>
                <Link
                  href="/productos"
                  className="text-sm font-semibold text-brand-magenta hover:underline"
                >
                  Ver todas
                </Link>
              </div>
              {bestsellers.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {bestsellers.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-gray-200 bg-white px-6 py-12 text-center text-sm text-gray-500">
                  {dbWarning
                    ? "Los productos apareceran cuando la base de datos este disponible."
                    : "Aun no hay productos publicados. Vuelve pronto o explora el catalogo completo."}{" "}
                  <Link href="/productos" className="text-brand-magenta underline">
                    Ver catalogo
                  </Link>
                </p>
              )}
            </div>
            <div className="lg:col-span-1">
              <WhyBuy />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-navy">
            Compra segura de principio a fin
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-md border bg-white p-5">
            <CreditCard className="h-6 w-6 text-brand-magenta" />
            <h3 className="mt-3 font-semibold text-brand-navy">Paga tu pedido</h3>
            <p className="mt-2 text-sm text-gray-600">
              El checkout confirma la compra con los datos de pago elegidos.
            </p>
          </div>
          <div className="rounded-md border bg-white p-5">
            <Truck className="h-6 w-6 text-brand-magenta" />
            <h3 className="mt-3 font-semibold text-brand-navy">Elige la entrega</h3>
            <p className="mt-2 text-sm text-gray-600">
              Despues del pago decides como quieres recibir tu pedido.
            </p>
          </div>
          <div className="rounded-md border bg-white p-5">
            <PackageCheck className="h-6 w-6 text-brand-magenta" />
            <h3 className="mt-3 font-semibold text-brand-navy">Seguimiento claro</h3>
            <p className="mt-2 text-sm text-gray-600">
              El estado del pedido aparece en tu perfil cuando la compra queda
              confirmada.
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-md bg-brand-navy p-5 text-white">
          <h3 className="flex items-center gap-2 font-semibold">
            <PackageCheck className="h-5 w-5 text-brand-gold" />
            Seguimiento desde tu perfil
          </h3>
          <p className="mt-2 text-sm text-white/80">
            Al comprar, el pedido queda disponible en tu perfil con estado,
            entrega seleccionada y seguimiento.
          </p>
        </div>
      </section>

      <StatsBar />
    </>
  );
}
