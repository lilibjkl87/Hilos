"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Boxes, Clock3, PackageX, RefreshCw, WalletCards } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type Branch = { id: string; name: string; city: string; state: string };
type Product = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  inventory: {
    id: string;
    stock: number;
    priceCents: number;
    active: boolean;
    updatedAt: string;
    branch: Branch;
  }[];
};
type SupplierMe = { branches: Branch[] };

const LOW_STOCK_LIMIT = 10;

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function branchLabel(branch: Branch) {
  return `${branch.name} - ${branch.city}, ${branch.state}`;
}

export default function InventarioProveedorPage() {
  const { token, user, hydrated } = useAuth();
  const canView = user?.role === "PROVIDER" && !!token;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [productQuery, setProductQuery] = useState("");
  const [branchQuery, setBranchQuery] = useState("");

  const [form, setForm] = useState({
    productId: "",
    branchId: "",
    price: "0",
    stock: "0",
  });

  async function load() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [me, prods] = await Promise.all([
        apiFetch<SupplierMe>("/provider/me", { token }),
        apiFetch<Product[]>("/provider/products", { token }),
      ]);
      setBranches(me.branches ?? []);
      setProducts(prods ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (canView) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void load();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView]);

  const selectionOk = useMemo(
    () => form.productId && form.branchId,
    [form.productId, form.branchId]
  );

  const inventoryRows = useMemo(
    () =>
      products.flatMap((product) =>
        product.inventory.map((row) => ({
          ...row,
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          productActive: product.active,
        }))
      ),
    [products]
  );

  const metrics = useMemo(() => {
    const totalStock = inventoryRows.reduce((sum, row) => sum + row.stock, 0);
    const inventoryValueCents = inventoryRows.reduce(
      (sum, row) => sum + row.stock * row.priceCents,
      0
    );
    const outOfStock = inventoryRows.filter((row) => row.stock === 0).length;
    const lowStock = inventoryRows.filter(
      (row) => row.stock > 0 && row.stock <= LOW_STOCK_LIMIT
    ).length;
    const activeRows = inventoryRows.filter((row) => row.active).length;
    const lastUpdated = inventoryRows.reduce<string | null>((latest, row) => {
      if (!latest) return row.updatedAt;
      return new Date(row.updatedAt) > new Date(latest) ? row.updatedAt : latest;
    }, null);
    return {
      totalStock,
      inventoryValueCents,
      outOfStock,
      lowStock,
      activeRows,
      lastUpdated,
    };
  }, [inventoryRows]);

  const alertRows = useMemo(
    () =>
      inventoryRows
        .filter((row) => row.stock <= LOW_STOCK_LIMIT || !row.active)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 8),
    [inventoryRows]
  );

  const selectedProduct = products.find((p) => p.id === form.productId);
  const selectedBranch = branches.find((b) => b.id === form.branchId);

  function updateProductQuery(value: string) {
    const match = products.find((product) => normalizeText(product.name) === normalizeText(value));
    setProductQuery(value);
    setForm((current) => ({ ...current, productId: match?.id ?? "" }));
  }

  function updateBranchQuery(value: string) {
    const normalizedValue = normalizeText(value);
    const match = branches.find(
      (branch) =>
        normalizeText(branchLabel(branch)) === normalizedValue ||
        normalizeText(branch.name) === normalizedValue
    );
    setBranchQuery(value);
    setForm((current) => ({ ...current, branchId: match?.id ?? "" }));
  }

  async function save() {
    if (!token) return;
    setError(null);
    setOkMsg(null);
    try {
      const priceCents = Math.round(Number(form.price) * 100);
      const stock = Number(form.stock);
      if (!form.productId) throw new Error("Escribe un producto existente.");
      if (!form.branchId) throw new Error("Escribe una sucursal existente.");
      if (!Number.isFinite(priceCents) || priceCents < 0) throw new Error("Precio inválido");
      if (!Number.isFinite(stock) || stock < 0) throw new Error("Stock inválido");

      await apiFetch("/provider/inventory", {
        method: "PUT",
        token,
        body: JSON.stringify({
          productId: form.productId,
          branchId: form.branchId,
          priceCents,
          stock,
          active: true,
        }),
      });
      setOkMsg("Inventario actualizado.");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Inventario" subtitle="Cargando sesion" />
        <div className="mx-auto max-w-3xl px-4 py-10 text-center text-gray-500">
          Cargando sesion...
        </div>
      </>
    );
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Inventario" subtitle="Acceso restringido" />
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>No autorizado</CardTitle>
              <CardDescription>Inicia sesión como proveedor.</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Button asChild>
                <Link href="/cuenta">Iniciar sesión</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/">Volver</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Inventario por sucursal"
        subtitle="Control de existencias, alertas y valor del inventario por sucursal"
        breadcrumb={[{ label: "Proveedor", href: "/proveedor" }, { label: "Inventario" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        {error && (
          <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
            {error}
          </p>
        )}
        {okMsg && (
          <p className="text-sm text-green-700 rounded-md bg-green-50 px-3 py-2">
            {okMsg}
          </p>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {[
            {
              label: "Unidades totales",
              value: metrics.totalStock.toLocaleString("es-MX"),
              icon: Boxes,
              tone: "text-brand-navy",
            },
            {
              label: "Valor inventario",
              value: formatPrice(metrics.inventoryValueCents / 100),
              icon: WalletCards,
              tone: "text-brand-magenta",
            },
            {
              label: "Stock bajo",
              value: metrics.lowStock.toString(),
              icon: AlertTriangle,
              tone: "text-amber-700",
            },
            {
              label: "Agotados",
              value: metrics.outOfStock.toString(),
              icon: PackageX,
              tone: "text-red-700",
            },
            {
              label: "Ultima actualizacion",
              value: metrics.lastUpdated
                ? new Date(metrics.lastUpdated).toLocaleString("es-MX", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Sin datos",
              icon: Clock3,
              tone: "text-gray-700",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={`rounded-lg bg-gray-50 p-2 ${item.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      {item.label}
                    </p>
                    <p className={`mt-1 text-lg font-bold ${item.tone}`}>
                      {item.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {alertRows.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-900">
                <AlertTriangle className="h-5 w-5" />
                Alertas de stock
              </CardTitle>
              <CardDescription>
                Atiende primero los productos agotados o con {LOW_STOCK_LIMIT} unidades o menos.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 lg:grid-cols-2">
              {alertRows.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-100 bg-white px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-gray-950">{row.productName}</p>
                    <p className="text-sm text-gray-500">
                      {row.branch.name} - {row.branch.city}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      row.stock === 0
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {row.stock === 0 ? "Agotado" : `${row.stock} disponibles`}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Actualizar inventario</CardTitle>
                <CardDescription>
                  Escribe producto + sucursal y guarda precio/stock.
                </CardDescription>
              </div>
              <Button variant="secondary" onClick={load} disabled={loading}>
                <RefreshCw className="h-4 w-4" />
                {loading ? "Cargando..." : "Actualizar"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>Producto</Label>
              <Input
                list="provider-product-options"
                value={productQuery}
                onChange={(e) => updateProductQuery(e.target.value)}
                placeholder="Escribe el nombre del producto"
              />
              <datalist id="provider-product-options">
                {products.map((product) => (
                  <option key={product.id} value={product.name} />
                ))}
              </datalist>
              {productQuery && !form.productId && (
                <p className="text-xs text-amber-700">
                  Escribe un producto existente para poder guardar.
                </p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Sucursal</Label>
              <Input
                list="provider-branch-options"
                value={branchQuery}
                onChange={(e) => updateBranchQuery(e.target.value)}
                placeholder="Escribe la sucursal"
              />
              <datalist id="provider-branch-options">
                {branches.map((branch) => (
                  <option key={branch.id} value={branchLabel(branch)} />
                ))}
              </datalist>
              {branchQuery && !form.branchId && (
                <p className="text-xs text-amber-700">
                  Escribe una sucursal existente para poder guardar.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Precio (MXN)</Label>
              <Input
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="Ej. 85"
              />
              <p className="text-xs text-gray-500">
                Preview: {formatPrice(Number(form.price || 0))}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Stock</Label>
              <Input
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="Ej. 120"
              />
            </div>

            {selectedProduct && selectedBranch && (
              <div className="rounded-lg bg-gray-50 p-4 text-sm md:col-span-2">
                <p className="font-semibold text-gray-950">Resumen del cambio</p>
                <p className="mt-1 text-gray-600">
                  {selectedProduct.name} en {selectedBranch.name}:{" "}
                  <strong>{Number(form.stock || 0).toLocaleString("es-MX")}</strong>{" "}
                  unidades a <strong>{formatPrice(Number(form.price || 0))}</strong>.
                </p>
                {Number(form.stock || 0) <= LOW_STOCK_LIMIT && (
                  <p className="mt-2 rounded-md bg-amber-100 px-3 py-2 text-amber-800">
                    Este nivel generara una alerta de stock bajo.
                  </p>
                )}
              </div>
            )}

            <div className="md:col-span-2 flex gap-2">
              <Button disabled={!selectionOk} onClick={save}>
                Guardar inventario
              </Button>
              <Button variant="outline" asChild>
                <Link href="/proveedor/productos">Volver a productos</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Detalle de inventario</CardTitle>
            <CardDescription>
              Existencias por producto y sucursal. Las filas con alerta necesitan reposicion.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-3 pr-4">Producto</th>
                  <th className="py-3 pr-4">Sucursal</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 pr-4">Precio</th>
                  <th className="py-3 pr-4">Valor</th>
                  <th className="py-3 pr-4">Estado</th>
                  <th className="py-3">Actualizado</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {inventoryRows.map((row) => {
                  const isOut = row.stock === 0;
                  const isLow = row.stock > 0 && row.stock <= LOW_STOCK_LIMIT;
                  return (
                    <tr key={row.id} className={isOut || isLow ? "bg-amber-50/40" : ""}>
                      <td className="py-3 pr-4 font-medium text-gray-950">
                        {row.productName}
                      </td>
                      <td className="py-3 pr-4 text-gray-600">
                        {row.branch.name}
                        <span className="block text-xs text-gray-400">
                          {row.branch.city}, {row.branch.state}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-semibold">{row.stock}</td>
                      <td className="py-3 pr-4">{formatPrice(row.priceCents / 100)}</td>
                      <td className="py-3 pr-4">
                        {formatPrice((row.priceCents * row.stock) / 100)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            isOut
                              ? "bg-red-100 text-red-700"
                              : isLow
                                ? "bg-amber-100 text-amber-800"
                                : row.active
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {isOut
                            ? "Agotado"
                            : isLow
                              ? "Stock bajo"
                              : row.active
                                ? "Disponible"
                                : "Inactivo"}
                        </span>
                      </td>
                      <td className="py-3 text-gray-500">
                        {new Date(row.updatedAt).toLocaleString("es-MX")}
                      </td>
                    </tr>
                  );
                })}
                {inventoryRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      Todavia no hay inventario registrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
