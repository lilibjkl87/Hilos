import {
  categories as staticCategories,
  getCategoryBySlug,
} from "@/data/categories";
import type { ApiCategory } from "@/lib/catalog-server";
import type { Category } from "@/lib/types";

const DEFAULT_IMAGE = "/images/categorias/hilos.png";

/** Combina categorías de la API con imágenes y textos del catálogo estático. */
export function mergeCategoriesForDisplay(apiCats: ApiCategory[]): Category[] {
  const source: ApiCategory[] =
    apiCats.length > 0
      ? apiCats
      : staticCategories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }));

  return source.map((api) => {
    const meta = getCategoryBySlug(api.slug);
    return {
      id: api.id,
      name: api.name,
      slug: api.slug,
      description: meta?.description ?? `Productos en ${api.name}`,
      image: meta?.image ?? DEFAULT_IMAGE,
      productCount: meta?.productCount ?? 0,
    };
  });
}
