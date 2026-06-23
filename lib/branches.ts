import type { Branch } from "@/lib/types";

export type ApiCatalogBranch = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip?: string | null;
  phone?: string | null;
  hours?: string | null;
  lat?: number | null;
  lng?: number | null;
  active: boolean;
  supplier?: { id: string; commercialName: string };
};

export function branchSlug(id: string): string {
  return id;
}

export function mapApiBranchToBranch(
  b: ApiCatalogBranch,
  opts?: { featured?: boolean }
): Branch {
  const phone = b.phone ?? "—";
  const supplierName = b.supplier?.commercialName ?? "Proveedor";
  return {
    id: b.id,
    slug: branchSlug(b.id),
    name: b.name,
    city: b.city,
    state: b.state,
    address: b.address,
    zip: b.zip ?? "",
    phone,
    whatsapp: phone.replace(/\D/g, "") || "5215512345678",
    email: "contacto@hilo-connect.local",
    hours: b.hours ?? "Consultar horario en tienda",
    services: ["Retiro de pedidos", "Asesoría", supplierName],
    lat: b.lat ?? 19.4326,
    lng: b.lng ?? -99.1332,
    featured: opts?.featured ?? false,
  };
}

export function mapApiBranches(
  items: ApiCatalogBranch[],
  featuredCount = 0
): Branch[] {
  return items.map((b, i) =>
    mapApiBranchToBranch(b, { featured: i < featuredCount })
  );
}
