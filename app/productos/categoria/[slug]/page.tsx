import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { ServiceBanner } from "@/components/ServiceBanner";
import { getCategoryBySlug } from "@/data/categories";
import { mapApiProducts } from "@/lib/catalog";
import {
  CatalogFetchError,
  fetchCatalogCategoryBySlug,
  fetchCatalogProducts,
} from "@/lib/catalog-server";

export default async function CategoriaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let apiCat;
  let categoryProducts: ReturnType<typeof mapApiProducts> = [];
  try {
    apiCat = await fetchCatalogCategoryBySlug(slug);
    if (!apiCat) notFound();
    categoryProducts = mapApiProducts(
      await fetchCatalogProducts({ category: slug })
    );
  } catch (e: unknown) {
    if (e instanceof CatalogFetchError) {
      const failMessage = e.message;
      const staticMeta = getCategoryBySlug(slug);
      if (!staticMeta) notFound();
      return (
        <>
          <PageHeader
            title={staticMeta.name}
            subtitle={staticMeta.description}
            breadcrumb={[
              { label: "Inicio", href: "/" },
              { label: "Productos", href: "/productos" },
              { label: staticMeta.name },
            ]}
          />
          <ServiceBanner message={failMessage} />
          <div className="mx-auto max-w-7xl px-4 py-10 text-center text-gray-500">
            <p>No se pudo cargar el catálogo de esta categoría.</p>
            <Link href="/productos" className="mt-4 inline-block text-brand-magenta underline">
              Ver todos los productos
            </Link>
          </div>
        </>
      );
    }
    throw e;
  }

  const staticMeta = getCategoryBySlug(slug);

  return (
    <>
      <PageHeader
        title={apiCat.name}
        subtitle={staticMeta?.description ?? `Productos en ${apiCat.name}`}
        breadcrumb={[
          { label: "Inicio", href: "/" },
          { label: "Productos", href: "/productos" },
          { label: apiCat.name },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-sm text-gray-500 mb-6">
          {categoryProducts.length} producto
          {categoryProducts.length !== 1 ? "s" : ""} en esta categoría
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {categoryProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {categoryProducts.length === 0 && (
          <p className="text-center text-gray-500 py-12">
            Aún no hay productos en esta categoría.{" "}
            <Link href="/productos" className="text-brand-magenta underline">
              Ver catálogo completo
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
