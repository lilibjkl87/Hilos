"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import {
  ProductFormFields,
  UNIT_LABEL,
  type ProductFormState,
} from "@/components/ProductFormFields";

type Category = { id: string; name: string; slug: string };
type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string | null;
  materialType: string | null;
  unit: "METERS" | "KILOS" | "ROLLS" | "PIECES";
  active: boolean;
  category: Category;
  images: { id: string; url: string }[];
  inventory: { id: string; branch: { id: string; name: string }; stock: number; priceCents: number }[];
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

export default function ProveedorProductosPage() {
  const { token, user, hydrated } = useAuth();
  const canView = user?.role === "PROVIDER" && !!token;

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<ProductFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ProductFormState>(emptyForm);
  const [savingEdit, setSavingEdit] = useState(false);

  async function refresh() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [cats, prods] = await Promise.all([
        apiFetch<Category[]>("/catalog/categories", { token }),
        apiFetch<Product[]>("/provider/products", { token }),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (canView) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void refresh();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView]);

  const totals = useMemo(() => {
    return {
      products: products.length,
      active: products.filter((p) => p.active).length,
    };
  }, [products]);

  async function createProduct() {
    if (!token) return;
    setError(null);
    const descriptionCanBeEmpty = true;
    if (!descriptionCanBeEmpty)
      setError("La descripción debe tener al menos 3 caracteres.");
    try {
      await apiFetch("/provider/products", {
        method: "POST",
        token,
        body: JSON.stringify({
          ...createForm,
          color: createForm.color || undefined,
          materialType: createForm.materialType || undefined,
          imageUrl: createForm.imageUrl || undefined,
        }),
      });
      setCreateOpen(false);
      setCreateForm(emptyForm());
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setCreateOpen(false);
    setEditForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      categoryId: p.category?.id ?? "",
      color: p.color ?? "",
      materialType: p.materialType ?? "",
      unit: p.unit,
      imageUrl: p.images[0]?.url ?? "",
    });
  }

  async function saveEdit() {
    if (!token || !editingId) return;
    const descriptionCanBeEmpty = true;
    if (!descriptionCanBeEmpty)
      setError("La descripción debe tener al menos 3 caracteres.");
    setSavingEdit(true);
    setError(null);
    try {
      await apiFetch(`/provider/products/${editingId}`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          name: editForm.name,
          slug: editForm.slug,
          description: editForm.description,
          categoryId: editForm.categoryId,
          color: editForm.color || undefined,
          materialType: editForm.materialType || undefined,
          unit: editForm.unit,
          imageUrl: editForm.imageUrl || undefined,
        }),
      });
      setEditingId(null);
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleActive(p: Product) {
    if (!token) return;
    await apiFetch(`/provider/products/${p.id}`, {
      method: "PUT",
      token,
      body: JSON.stringify({ active: !p.active }),
    });
    await refresh();
  }

  async function remove(p: Product) {
    if (!token) return;
    const ok = confirm("¿Eliminar producto? Se borrará su inventario (MVP).");
    if (!ok) return;
    await apiFetch(`/provider/products/${p.id}`, { method: "DELETE", token });
    await refresh();
  }

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Productos" subtitle="Cargando sesion" />
        <div className="mx-auto max-w-3xl px-4 py-10 text-center text-gray-500">
          Cargando sesion...
        </div>
      </>
    );
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Productos" subtitle="Acceso restringido" />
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
        title="Productos"
        subtitle="CRUD de productos del proveedor (MVP)"
        breadcrumb={[{ label: "Proveedor", href: "/proveedor" }, { label: "Productos" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        {error && (
          <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
            {error}
          </p>
        )}

        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Total</CardTitle>
              <CardDescription>Productos registrados</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-brand-navy">
              {totals.products}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Activos</CardTitle>
              <CardDescription>Visibles para clientes</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-brand-navy">
              {totals.active}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Acciones</CardTitle>
              <CardDescription>Administración</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button onClick={() => setCreateOpen(!createOpen)}>
                {createOpen ? "Cerrar" : "Nuevo producto"}
              </Button>
              <Button variant="secondary" onClick={refresh} disabled={loading}>
                {loading ? "Cargando..." : "Actualizar"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {createOpen && (
          <Card>
            <CardHeader>
              <CardTitle>Crear producto</CardTitle>
              <CardDescription>
                Sube una imagen o pega una URL. Materiales textiles sin tallas.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <ProductFormFields
                form={createForm}
                onChange={setCreateForm}
                categories={categories}
                token={token ?? undefined}
              />
              <div className="md:col-span-2 flex gap-2">
                <Button onClick={createProduct}>Crear</Button>
                <Button variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {editingId && (
          <Card className="border-brand-magenta/40">
            <CardHeader>
              <CardTitle>Editar producto</CardTitle>
              <CardDescription>Actualiza datos e imagen del catálogo.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <ProductFormFields
                form={editForm}
                onChange={setEditForm}
                categories={categories}
                token={token ?? undefined}
              />
              <div className="md:col-span-2 flex gap-2">
                <Button disabled={savingEdit} onClick={saveEdit}>
                  {savingEdit ? "Guardando..." : "Guardar cambios"}
                </Button>
                <Button variant="outline" onClick={() => setEditingId(null)}>
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Listado</CardTitle>
            <CardDescription>
              Para inventario por sucursal, usa la sección “Inventario por sucursal”.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4">Producto</th>
                  <th className="py-2 pr-4">Categoría</th>
                  <th className="py-2 pr-4">Unidad</th>
                  <th className="py-2 pr-4">Activo</th>
                  <th className="py-2 pr-4">Inventario</th>
                  <th className="py-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-500 font-mono">{p.slug}</p>
                    </td>
                    <td className="py-3 pr-4">{p.category?.name}</td>
                    <td className="py-3 pr-4">{UNIT_LABEL[p.unit]}</td>
                    <td className="py-3 pr-4">{p.active ? "Sí" : "No"}</td>
                    <td className="py-3 pr-4 text-xs text-gray-600">
                      {p.inventory.length === 0
                        ? "Sin inventario"
                        : p.inventory
                            .slice(0, 2)
                            .map((i) => `${i.branch.name}: ${i.stock}`)
                            .join(" · ")}
                      {p.inventory.length > 2 ? " · ..." : ""}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => startEdit(p)}>
                          Editar
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => toggleActive(p)}>
                          {p.active ? "Desactivar" : "Activar"}
                        </Button>
                        <Button size="sm" variant="secondary" asChild>
                          <Link href="/proveedor/inventario">Inventario</Link>
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => remove(p)}>
                          Eliminar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && !loading && (
                  <tr>
                    <td className="py-10 text-center text-gray-500" colSpan={6}>
                      Sin productos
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
