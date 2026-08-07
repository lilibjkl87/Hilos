"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Edit3,
  Image as ImageIcon,
  Package,
  Plus,
  RefreshCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  ProductFormFields,
  UNIT_LABEL,
  type ProductFormState,
} from "@/components/ProductFormFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type Category = { id: string; name: string; slug: string };
type Branch = {
  id: string;
  name: string;
  city: string;
  state: string;
  supplier: { id: string; commercialName: string };
};
type Supplier = { id: string; commercialName: string; status: string };
type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string | null;
  materialType: string | null;
  unit: "METERS" | "KILOS" | "ROLLS" | "PIECES";
  active: boolean;
  supplier: { id: string; commercialName: string };
  category: Category;
  images: { id: string; url: string }[];
  inventory: {
    id: string;
    branch: { id: string; name: string; city: string; state: string };
    stock: number;
    priceCents: number;
    active: boolean;
  }[];
};

type InventoryStats = {
  totalRows: number;
  lastUpdatedAt: string | null;
  updatedLast24h: number;
  updatedLast7d: number;
  averageAgeHours: number | null;
};

type CatalogResponse = {
  products: Product[];
  branches: Branch[];
  suppliers: Supplier[];
  inventoryStats: InventoryStats;
};

const emptyForm = (): ProductFormState => ({
  name: "",
  slug: "",
  description: "",
  categoryId: "",
  color: "",
  materialType: "",
  unit: "PIECES",
  imageUrl: "",
});

function formatInventoryAge(hours: number | null) {
  if (hours === null) return "Sin datos";
  if (hours < 1) return "Menos de 1 h";
  if (hours < 24) return `${Math.round(hours)} h`;
  return `${Math.round(hours / 24)} dias`;
}

function formatInventoryDate(value: string | null) {
  if (!value) return "Sin actualizaciones";
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function branchLabel(branch: { name: string; city: string; state: string }) {
  return `${branch.name} - ${branch.city}, ${branch.state}`;
}

export function AdminCatalogManager({
  token,
  initialProductSlug,
}: {
  token: string;
  initialProductSlug?: string | null;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [inventoryStats, setInventoryStats] = useState<InventoryStats | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [mode, setMode] = useState<"edit" | "create">("edit");
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [supplierId, setSupplierId] = useState("");
  const [active, setActive] = useState(true);
  const [inventoryForm, setInventoryForm] = useState({
    branchId: "",
    price: "0",
    stock: "0",
    active: true,
  });
  const [productSearch, setProductSearch] = useState("");
  const [branchSearch, setBranchSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId]
  );
  const productSearchMatchesSelected =
    !!selectedProduct && normalizeText(selectedProduct.name) === normalizeText(productSearch);

  const supplierBranches = useMemo(() => {
    if (!selectedProduct) return [];
    return branches.filter((b) => b.supplier.id === selectedProduct.supplier.id);
  }, [branches, selectedProduct]);

  const filteredProducts = useMemo(() => {
    const query = normalizeText(productSearch);
    if (!query) return products;
    return products.filter((product) => normalizeText(product.name).includes(query));
  }, [productSearch, products]);

  async function load(preferredSelectedId?: string) {
    setLoading(true);
    setError(null);
    try {
      const [cats, catalog] = await Promise.all([
        apiFetch<Category[]>("/catalog/categories", { token }),
        apiFetch<CatalogResponse>("/admin/catalog", { token }),
      ]);
      setCategories(cats);
      setProducts(catalog.products);
      setBranches(catalog.branches);
      setSuppliers(catalog.suppliers);
      setInventoryStats(catalog.inventoryStats);
      const productFromSlug = initialProductSlug
        ? catalog.products.find((p) => p.slug === initialProductSlug)
        : null;
      const nextSelected =
        productFromSlug?.id ??
        (preferredSelectedId && catalog.products.some((p) => p.id === preferredSelectedId)
          ? preferredSelectedId
          : selectedId && catalog.products.some((p) => p.id === selectedId)
          ? selectedId
          : catalog.products[0]?.id ?? "");
      setSelectedId(nextSelected);
      const nextProduct = catalog.products.find((p) => p.id === nextSelected);
      if (nextProduct) fillProduct(nextProduct);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo cargar catalogo");
    } finally {
      setLoading(false);
    }
  }

  function fillProduct(product: Product) {
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      categoryId: product.category?.id ?? "",
      color: product.color ?? "",
      materialType: product.materialType ?? "",
      unit: product.unit,
      imageUrl: product.images[0]?.url ?? "",
    });
    setSupplierId(product.supplier.id);
    setActive(product.active);
    setProductSearch(product.name);
    const firstInventory = product.inventory[0];
    setBranchSearch(firstInventory ? branchLabel(firstInventory.branch) : "");
    setInventoryForm({
      branchId: firstInventory?.branch.id ?? "",
      price: firstInventory ? String(firstInventory.priceCents / 100) : "0",
      stock: firstInventory ? String(firstInventory.stock) : "0",
      active: firstInventory?.active ?? true,
    });
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProductSlug]);

  function selectProduct(id: string) {
    setMode("edit");
    setSelectedId(id);
    const product = products.find((p) => p.id === id);
    if (product) fillProduct(product);
    setMessage(null);
    setError(null);
  }

  function startCreate() {
    setMode("create");
    setSelectedId("");
    setProductSearch("");
    setBranchSearch("");
    setForm(emptyForm());
    setSupplierId(suppliers[0]?.id ?? "");
    setActive(true);
    setInventoryForm({
      branchId: "",
      price: "0",
      stock: "0",
      active: true,
    });
    setMessage(null);
    setError(null);
  }

  async function createProduct() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (!supplierId) {
        throw new Error("Selecciona un proveedor");
      }
      const created = await apiFetch<Product>("/admin/products", {
        method: "POST",
        token,
        body: JSON.stringify({
          supplierId,
          name: form.name,
          slug: form.slug,
          description: form.description,
          categoryId: form.categoryId,
          color: form.color || undefined,
          materialType: form.materialType || undefined,
          unit: form.unit,
          imageUrl: form.imageUrl || undefined,
          active,
        }),
      });
      setMode("edit");
      setSelectedId(created.id);
      setMessage("Producto creado. Ahora puedes asignarle precio y stock.");
      await load(created.id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo crear el producto");
    } finally {
      setSaving(false);
    }
  }

  function selectInventoryBranch(branchId: string) {
    const inventory = selectedProduct?.inventory.find((i) => i.branch.id === branchId);
    const branch = supplierBranches.find((b) => b.id === branchId);
    setBranchSearch(branch ? branchLabel(branch) : "");
    setInventoryForm({
      branchId,
      price: inventory ? String(inventory.priceCents / 100) : "0",
      stock: inventory ? String(inventory.stock) : "0",
      active: inventory?.active ?? true,
    });
  }

  function updateProductSearch(value: string) {
    setProductSearch(value);
    const match = products.find((product) => normalizeText(product.name) === normalizeText(value));
    if (match) selectProduct(match.id);
  }

  function updateBranchSearch(value: string) {
    setBranchSearch(value);
    const normalizedValue = normalizeText(value);
    const match = supplierBranches.find(
      (branch) =>
        normalizeText(branchLabel(branch)) === normalizedValue ||
        normalizeText(branch.name) === normalizedValue
    );
    if (match) {
      selectInventoryBranch(match.id);
    } else {
      setInventoryForm((current) => ({ ...current, branchId: "" }));
    }
  }

  async function saveProduct() {
    if (!selectedProduct) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/admin/products/${selectedProduct.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          description: form.description,
          categoryId: form.categoryId,
          color: form.color || undefined,
          materialType: form.materialType || undefined,
          unit: form.unit,
          imageUrl: form.imageUrl || "",
          active,
        }),
      });
      setMessage("Producto actualizado.");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  async function saveInventory() {
    if (!selectedProduct || !inventoryForm.branchId) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const priceCents = Math.round(Number(inventoryForm.price) * 100);
      const stock = Number(inventoryForm.stock);
      if (!Number.isFinite(priceCents) || priceCents < 0) {
        throw new Error("Precio invalido");
      }
      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error("Stock invalido");
      }
      await apiFetch("/admin/inventory", {
        method: "PUT",
        token,
        body: JSON.stringify({
          productId: selectedProduct.id,
          branchId: inventoryForm.branchId,
          priceCents,
          stock,
          active: inventoryForm.active,
        }),
      });
      setMessage("Precio y stock actualizados.");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo guardar inventario");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct() {
    if (!selectedProduct) return;
    const ok = confirm("Eliminar producto? Se borrara su inventario.");
    if (!ok) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/admin/products/${selectedProduct.id}`, {
        method: "DELETE",
        token,
      });
      setMessage("Producto eliminado.");
      setSelectedId("");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-brand-magenta/20">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-brand-magenta" />
              Catalogo e inventario
            </CardTitle>
            <CardDescription>
              Edita productos, fotos, visibilidad, precios y stock por sucursal.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={startCreate} disabled={loading}>
              <Plus className="h-4 w-4" />
              Nuevo producto
            </Button>
            <Button variant="secondary" onClick={() => load()} disabled={loading}>
              <RefreshCcw className="h-4 w-4" />
              {loading ? "Cargando..." : "Actualizar"}
            </Button>
          </div>
        </div>
        {message && (
          <p className="text-sm text-green-700 rounded-md bg-green-50 px-3 py-2">
            {message}
          </p>
        )}
        {error && (
          <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
            {error}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {inventoryStats && (
          <div className="rounded-md border border-brand-navy/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-brand-navy">
                  Estadisticas de actualizacion de inventario
                </h3>
                <p className="text-sm text-gray-500">
                  Mide cada cuanto se mueve el precio o stock en las sucursales.
                </p>
              </div>
              <span className="rounded-full bg-brand-magenta/10 px-3 py-1 text-sm font-semibold text-brand-magenta">
                {inventoryStats.totalRows} registros
              </span>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Ultima actualizacion
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatInventoryDate(inventoryStats.lastUpdatedAt)}
                </p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Actualizados 24 h
                </p>
                <p className="mt-1 text-xl font-bold text-brand-navy">
                  {inventoryStats.updatedLast24h}
                </p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Actualizados 7 dias
                </p>
                <p className="mt-1 text-xl font-bold text-brand-navy">
                  {inventoryStats.updatedLast7d}
                </p>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Tiempo promedio sin actualizar
                </p>
                <p className="mt-1 text-xl font-bold text-brand-navy">
                  {formatInventoryAge(inventoryStats.averageAgeHours)}
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="rounded-md border bg-gray-50 p-3">
            <Label>Producto</Label>
            <Button
              type="button"
              variant={mode === "create" ? "default" : "outline"}
              className="mt-2 w-full justify-start"
              onClick={startCreate}
            >
              <Plus className="h-4 w-4" />
              Nuevo producto
            </Button>
            <Input
              className="mt-2 bg-white text-gray-900"
              list="admin-product-options"
              value={productSearch}
              onChange={(e) => updateProductSearch(e.target.value)}
              placeholder="Escribe el producto"
            />
            <datalist id="admin-product-options">
              {products.map((product) => (
                <option key={product.id} value={product.name} />
              ))}
            </datalist>
            {productSearch && !productSearchMatchesSelected && (
              <p className="mt-2 text-xs text-amber-700">
                Escribe el nombre exacto de un producto existente.
              </p>
            )}

            <div className="mt-4 max-h-80 space-y-2 overflow-auto pr-1">
              {filteredProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProduct(p.id)}
                  className={`w-full rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                    p.id === selectedId
                      ? "border-brand-magenta bg-white"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <span className="block font-semibold text-gray-900">{p.name}</span>
                  <span className="block text-xs text-gray-500">
                    {p.supplier.commercialName} · {UNIT_LABEL[p.unit]}
                  </span>
                </button>
              ))}
              {filteredProducts.length === 0 && (
                <p className="rounded-md border border-dashed border-gray-200 bg-white p-3 text-sm text-gray-500">
                  No hay productos con ese texto.
                </p>
              )}
            </div>
          </div>

          {mode === "create" ? (
            <div className="space-y-6">
              <div className="rounded-md border border-brand-magenta/20 bg-brand-magenta/5 p-4">
                <h3 className="flex items-center gap-2 text-base font-semibold text-brand-navy">
                  <Plus className="h-4 w-4 text-brand-magenta" />
                  Agregar producto
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <ProductFormFields
                    form={form}
                    onChange={setForm}
                    categories={categories}
                    token={token}
                    uploadPath="/admin/upload"
                  />
                  <div className="space-y-2">
                    <Label>Proveedor</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900"
                      value={supplierId}
                      onChange={(e) => setSupplierId(e.target.value)}
                    >
                      <option value="">Selecciona...</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.commercialName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Visibilidad</Label>
                    <label className="flex h-10 items-center gap-2 rounded-md border bg-white px-3 text-sm text-gray-900">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => setActive(e.target.checked)}
                      />
                      Visible en catalogo
                    </label>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={createProduct} disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? "Creando..." : "Crear producto"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMode("edit");
                      if (products[0]) selectProduct(products[0].id);
                    }}
                    disabled={saving}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          ) : selectedProduct ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <ProductFormFields
                  form={form}
                  onChange={setForm}
                  categories={categories}
                  token={token}
                  uploadPath="/admin/upload"
                />
                <div className="space-y-2">
                  <Label>Visibilidad</Label>
                  <label className="flex h-10 items-center gap-2 rounded-md border px-3 text-sm text-gray-900">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => setActive(e.target.checked)}
                    />
                    Visible en catalogo
                  </label>
                </div>
                <div className="space-y-2">
                  <Label>Proveedor</Label>
                  <div className="flex h-10 items-center rounded-md border bg-gray-50 px-3 text-sm text-gray-900">
                    {selectedProduct.supplier.commercialName}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={saveProduct} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Guardando..." : "Guardar producto"}
                </Button>
                <Button variant="destructive" onClick={deleteProduct} disabled={saving}>
                  <Trash2 className="h-4 w-4" />
                  Eliminar
                </Button>
              </div>

              <div className="rounded-md border p-4">
                <h3 className="flex items-center gap-2 text-base font-semibold text-brand-navy">
                  <Edit3 className="h-4 w-4 text-brand-magenta" />
                  Precio y stock por sucursal
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-4">
                  <div className="space-y-2 md:col-span-2">
                    <Label>Sucursal</Label>
                    <Input
                      className="bg-white text-gray-900"
                      list="admin-branch-options"
                      value={branchSearch}
                      onChange={(e) => updateBranchSearch(e.target.value)}
                      placeholder="Escribe la sucursal"
                    />
                    <datalist id="admin-branch-options">
                      {supplierBranches.map((branch) => (
                        <option key={branch.id} value={branchLabel(branch)} />
                      ))}
                    </datalist>
                    {branchSearch && !inventoryForm.branchId && (
                      <p className="text-xs text-amber-700">
                        Escribe una sucursal existente para poder guardar inventario.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Precio MXN</Label>
                    <Input
                      value={inventoryForm.price}
                      onChange={(e) =>
                        setInventoryForm({ ...inventoryForm, price: e.target.value })
                      }
                    />
                    <p className="text-xs text-gray-500">
                      {formatPrice(Number(inventoryForm.price || 0))}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Stock</Label>
                    <Input
                      value={inventoryForm.stock}
                      onChange={(e) =>
                        setInventoryForm({ ...inventoryForm, stock: e.target.value })
                      }
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-900 md:col-span-2">
                    <input
                      type="checkbox"
                      checked={inventoryForm.active}
                      onChange={(e) =>
                        setInventoryForm({
                          ...inventoryForm,
                          active: e.target.checked,
                        })
                      }
                    />
                    Inventario activo para venta
                  </label>
                  <div className="md:col-span-2">
                    <Button
                      variant="outline"
                      onClick={saveInventory}
                      disabled={saving || !inventoryForm.branchId}
                    >
                      <Save className="h-4 w-4" />
                      Guardar precio/stock
                    </Button>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-gray-500">
                        <th className="py-2 pr-4">Sucursal</th>
                        <th className="py-2 pr-4">Precio</th>
                        <th className="py-2 pr-4">Stock</th>
                        <th className="py-2 pr-4">Activo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedProduct.inventory.map((i) => (
                        <tr key={i.id} className="border-b last:border-0">
                          <td className="py-2 pr-4">
                            {i.branch.name}
                            <span className="block text-xs text-gray-500">
                              {i.branch.city}, {i.branch.state}
                            </span>
                          </td>
                          <td className="py-2 pr-4">{formatPrice(i.priceCents / 100)}</td>
                          <td className="py-2 pr-4">{i.stock}</td>
                          <td className="py-2 pr-4">{i.active ? "Si" : "No"}</td>
                        </tr>
                      ))}
                      {selectedProduct.inventory.length === 0 && (
                        <tr>
                          <td className="py-6 text-center text-gray-500" colSpan={4}>
                            Sin inventario registrado
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-md border text-sm text-gray-500">
              <ImageIcon className="mr-2 h-4 w-4" />
              Selecciona un producto para editarlo.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
