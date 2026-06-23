import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ProductDetail } from "@/components/ProductDetail";
import {
  mapApiProductToProduct,
  mapApiProducts,
} from "@/lib/catalog";
import {
  CatalogFetchError,
  fetchCatalogProductBySlug,
  fetchCatalogProducts,
} from "@/lib/catalog-server";

export default async function ProductoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let apiProduct;
  try {
    apiProduct = await fetchCatalogProductBySlug(slug);
  } catch (e) {
    if (e instanceof CatalogFetchError) throw e;
    throw e;
  }
  if (!apiProduct) notFound();

  const product = mapApiProductToProduct(apiProduct);

  let related: ReturnType<typeof mapApiProducts> = [];
  try {
    related = mapApiProducts(
      await fetchCatalogProducts({ category: product.categorySlug })
    ).filter((p) => p.id !== product.id);

    if (related.length === 0) {
      related = mapApiProducts(await fetchCatalogProducts()).filter(
        (p) => p.id !== product.id
      );
    }
  } catch {
    /* relacionados opcionales si la API falla parcialmente */
  }
  related = related.slice(0, 4);

  return (
    <>
      <PageHeader
        title={product.name}
        breadcrumb={[
          { label: "Inicio", href: "/" },
          { label: "Productos", href: "/productos" },
          { label: product.name },
        ]}
      />
      <ProductDetail product={product} relatedProducts={related} />
    </>
  );
}
