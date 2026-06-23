import { imageUrl } from "@/lib/images";
import type { Product } from "@/lib/types";

export type ApiCatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  color?: string | null;
  materialType?: string | null;
  unit: string;
  supplier?: { id: string; commercialName: string };
  category?: { id: string; name: string; slug: string };
  images?: { url: string; alt?: string | null }[];
  inventory?: {
    priceCents: number;
    stock: number;
    active: boolean;
    branch?: { id: string; name: string; city: string; state?: string };
  }[];
};

export type BranchAvailability = {
  branchId: string;
  branchName: string;
  city: string;
  state?: string;
  stock: number;
  price: number;
  inStock: boolean;
};

export function mapInventoryToBranches(
  inventory: ApiCatalogProduct["inventory"]
): BranchAvailability[] {
  return (inventory ?? [])
    .filter((i) => i.active && i.branch)
    .map((i) => ({
      branchId: i.branch!.id,
      branchName: i.branch!.name,
      city: i.branch!.city,
      state: i.branch!.state,
      stock: i.stock,
      price: i.priceCents / 100,
      inStock: i.stock > 0,
    }))
    .sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      return a.branchName.localeCompare(b.branchName, "es");
    });
}

export function mapApiProductToProduct(p: ApiCatalogProduct): Product {
  const activeInv = (p.inventory ?? []).filter((i) => i.active);
  const withStock = activeInv.filter((i) => i.stock > 0);
  const priceSource = withStock.length ? withStock : activeInv;
  const minPriceCents =
    priceSource.length > 0
      ? Math.min(...priceSource.map((i) => i.priceCents))
      : 0;

  const image =
    p.images?.[0]?.url ?? imageUrl(p.slug, 500, 500);

  const specs: Record<string, string> = {};
  if (p.materialType) specs["Material"] = p.materialType;
  if (p.color) specs["Color"] = p.color;
  if (p.unit) specs["Unidad"] = p.unit;
  if (p.supplier?.commercialName) specs["Proveedor"] = p.supplier.commercialName;

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    shortDescription:
      p.description.length > 120
        ? `${p.description.slice(0, 117)}...`
        : p.description,
    price: minPriceCents / 100,
    categoryId: p.category?.id ?? "",
    categorySlug: p.category?.slug ?? "",
    image,
    images: p.images?.length
      ? p.images.map((i) => i.url)
      : [image],
    sku: p.slug.toUpperCase().slice(0, 12),
    specs,
    inStock: withStock.length > 0,
    featured: false,
    bestseller: false,
    tags: [p.category?.slug ?? "producto"].filter(Boolean),
  };
}

export function mapApiProducts(items: ApiCatalogProduct[]): Product[] {
  return items.map(mapApiProductToProduct);
}
