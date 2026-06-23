"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { mapApiProducts, type ApiCatalogProduct } from "@/lib/catalog";
import type { Product } from "@/lib/types";

type ApiCategory = { id: string; name: string; slug: string };
type ApiSupplier = { id: string; commercialName: string };
type CatalogFilters = {
  materials: string[];
  colors: string[];
  units: string[];
};

const UNIT_LABEL: Record<string, string> = {
  METERS: "Metros",
  KILOS: "Kilos",
  ROLLS: "Rollos",
  PIECES: "Piezas",
};

export default function ProductosPage() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q")?.toLowerCase() ?? "";
  const cat = searchParams.get("categoria") ?? "";

  const [sort, setSort] = useState("popular");
  const [filterCat, setFilterCat] = useState(cat);
  const [filterSupplier, setFilterSupplier] = useState("");
  const [filterMaterial, setFilterMaterial] = useState("");
  const [filterColor, setFilterColor] = useState("");
  const [filterUnit, setFilterUnit] = useState("");
  const [priceMax, setPriceMax] = useState(500);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [facets, setFacets] = useState<CatalogFilters>({
    materials: [],
    colors: [],
    units: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOffline, setFiltersOffline] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFilterCat(cat);
  }, [cat]);

  useEffect(() => {
    let failed = false;
    const markFail = () => {
      failed = true;
      setFiltersOffline(true);
    };
    Promise.all([
      apiFetch<ApiCategory[]>("/catalog/categories")
        .then(setCategories)
        .catch(markFail),
      apiFetch<ApiSupplier[]>("/catalog/suppliers")
        .then(setSuppliers)
        .catch(markFail),
      apiFetch<CatalogFilters>("/catalog/filters")
        .then(setFacets)
        .catch(markFail),
    ]).then(() => {
      if (!failed) setFiltersOffline(false);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (filterCat) params.set("category", filterCat);
        if (filterSupplier) params.set("supplierId", filterSupplier);
        if (filterMaterial) params.set("material", filterMaterial);
        if (filterColor) params.set("color", filterColor);
        if (filterUnit) params.set("unit", filterUnit);
        const qs = params.toString();
        const raw = await apiFetch<ApiCatalogProduct[]>(
          `/catalog/products${qs ? `?${qs}` : ""}`
        );
        if (!cancelled) setProducts(mapApiProducts(raw));
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "No se pudo cargar el catalogo");
          setProducts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [q, filterCat, filterSupplier, filterMaterial, filterColor, filterUnit]);

  const filtered = useMemo(() => {
    let list = [...products];
    list = list.filter((p) => p.price <= priceMax);
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, priceMax, sort]);

  const hasActiveFilters =
    filterCat || filterSupplier || filterMaterial || filterColor || filterUnit;

  function clearFilters() {
    setFilterCat("");
    setFilterSupplier("");
    setFilterMaterial("");
    setFilterColor("");
    setFilterUnit("");
  }

  const selectClass = "w-full rounded-lg border bg-white px-3 py-2 text-sm";

  return (
    <>
      {filtersOffline && (
        <div className="mx-auto max-w-7xl px-4">
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Los filtros del catalogo no se cargaron. Revisa la API y la base de
            datos.
          </p>
        </div>
      )}
      <PageHeader
        title="Catalogo de productos"
        subtitle="Filtra por proveedor, categoria, material, color y unidad de venta"
        breadcrumb={[
          { label: "Inicio", href: "/" },
          { label: "Productos" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        {error && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}. Verifica que la API este corriendo.
          </p>
        )}
        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="shrink-0 space-y-5 lg:w-72">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-navy">Filtros</h3>
              {hasActiveFilters && (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  Limpiar
                </Button>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Proveedor
              </label>
              <select
                value={filterSupplier}
                onChange={(e) => setFilterSupplier(e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">Todos</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.commercialName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Categoria
              </label>
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Material
              </label>
              <select
                value={filterMaterial}
                onChange={(e) => setFilterMaterial(e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">Todos</option>
                {facets.materials.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Color
              </label>
              <select
                value={filterColor}
                onChange={(e) => setFilterColor(e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">Todos</option>
                {facets.colors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Unidad de venta
              </label>
              <select
                value={filterUnit}
                onChange={(e) => setFilterUnit(e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">Todas</option>
                {facets.units.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABEL[u] ?? u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Precio maximo: ${priceMax}</h3>
              <input
                type="range"
                min={20}
                max={500}
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Ordenar</h3>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className={selectClass}
              >
                <option value="popular">Mas recientes</option>
                <option value="price-asc">Precio: menor a mayor</option>
                <option value="price-desc">Precio: mayor a menor</option>
                <option value="name">Nombre A-Z</option>
              </select>
            </div>
          </aside>

          <main className="flex-1">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {loading ? "Cargando..." : `${filtered.length} productos`}
              </p>
            </div>
            {loading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-xl bg-gray-100" />
                ))}
              </div>
            ) : filtered.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center text-gray-500">
                No encontramos productos con esos filtros.
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
