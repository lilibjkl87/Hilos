"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type Branch = { id: string; name: string; city: string; state: string };
type Product = { id: string; name: string; slug: string };
type SupplierMe = { branches: Branch[] };

export default function InventarioProveedorPage() {
  const { token, user } = useAuth();
  const canView = user?.role === "PROVIDER" && !!token;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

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
      setProducts((prods ?? []).map((p) => ({ id: p.id, name: p.name, slug: p.slug })));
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

  async function save() {
    if (!token) return;
    setError(null);
    setOkMsg(null);
    try {
      const priceCents = Math.round(Number(form.price) * 100);
      const stock = Number(form.stock);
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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    }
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
        subtitle="Precio y stock independiente por sucursal (MVP)"
        breadcrumb={[{ label: "Proveedor", href: "/proveedor" }, { label: "Inventario" }]}
      />
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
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

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Actualizar inventario</CardTitle>
                <CardDescription>
                  Selecciona producto + sucursal y guarda precio/stock.
                </CardDescription>
              </div>
              <Button variant="secondary" onClick={load} disabled={loading}>
                {loading ? "Cargando..." : "Actualizar"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>Producto</Label>
              <select
                className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
              >
                <option value="">Selecciona...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Sucursal</Label>
              <select
                className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
              >
                <option value="">Selecciona...</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.city}, {b.state}
                  </option>
                ))}
              </select>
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
      </div>
    </>
  );
}
