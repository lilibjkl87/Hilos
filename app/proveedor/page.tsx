"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { GeoPicker } from "@/components/GeoPicker";
import { StateSelect } from "@/components/StateSelect";

type Branch = {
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
};

const emptyBranchForm = () => ({
  name: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  phone: "",
  hours: "",
  lat: "",
  lng: "",
});

type SupplierMe = {
  id: string;
  commercialName: string;
  status: string;
  bankName: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankClabe: string | null;
  branches: Branch[];
};

export default function ProveedorPage() {
  const { token, user, hydrated } = useAuth();
  const [me, setMe] = useState<SupplierMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsWarning, setStatsWarning] = useState<string | null>(null);
  const [branchOpen, setBranchOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [branchSaving, setBranchSaving] = useState(false);
  const [bankSaving, setBankSaving] = useState(false);
  const [bankMessage, setBankMessage] = useState<string | null>(null);
  const [branchForm, setBranchForm] = useState(emptyBranchForm);
  const [bankForm, setBankForm] = useState({
    bankName: "",
    bankAccountHolder: "",
    bankAccountNumber: "",
    bankClabe: "",
  });

  const canView = user?.role === "PROVIDER" && !!token;

  async function loadMe() {
    if (!token) return;
    const data = await apiFetch<SupplierMe>("/provider/me", { token });
    setMe(data);
    setBankForm({
      bankName: data.bankName ?? "",
      bankAccountHolder: data.bankAccountHolder ?? "",
      bankAccountNumber: data.bankAccountNumber ?? "",
      bankClabe: data.bankClabe ?? "",
    });
  }

  async function loadDashboard() {
    if (!token) return;
    setLoading(true);
    setError(null);
    setStatsWarning(null);
    try {
      await loadMe();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo cargar el panel");
      setLoading(false);
      return;
    }
    try {
      const products = await apiFetch<unknown[]>("/provider/products", { token });
      setProductCount(products.length);
    } catch {
      setStatsWarning(
        "No se pudieron cargar productos. Revisa la conexión e intenta recargar."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!canView) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView, token]);

  const statusLabel: Record<string, string> = {
    APPROVED: "Aprobado",
    PENDING: "Pendiente de aprobación",
    REJECTED: "Rechazado",
  };

  const statusClass: Record<string, string> = {
    APPROVED: "text-green-700 bg-green-50 border-green-200",
    PENDING: "text-amber-800 bg-amber-50 border-amber-200",
    REJECTED: "text-red-700 bg-red-50 border-red-200",
  };

  function branchPayload() {
    return {
      name: branchForm.name,
      address: branchForm.address,
      city: branchForm.city,
      state: branchForm.state,
      zip: branchForm.zip || undefined,
      phone: branchForm.phone || undefined,
      hours: branchForm.hours || undefined,
      lat: branchForm.lat ? parseFloat(branchForm.lat) : undefined,
      lng: branchForm.lng ? parseFloat(branchForm.lng) : undefined,
    };
  }

  function openNewBranch() {
    setEditingBranchId(null);
    setBranchForm(emptyBranchForm());
    setBranchOpen(true);
  }

  function startEditBranch(b: Branch) {
    setEditingBranchId(b.id);
    setBranchOpen(true);
    setBranchForm({
      name: b.name,
      address: b.address,
      city: b.city,
      state: b.state,
      zip: b.zip ?? "",
      phone: b.phone ?? "",
      hours: b.hours ?? "",
      lat: b.lat != null ? String(b.lat) : "",
      lng: b.lng != null ? String(b.lng) : "",
    });
  }

  async function saveBranch() {
    if (!token) return;
    if (!branchForm.state.trim()) {
      setError("Selecciona el estado de la sucursal.");
      return;
    }
    setBranchSaving(true);
    setError(null);
    try {
      if (editingBranchId) {
        await apiFetch(`/provider/branches/${editingBranchId}`, {
          method: "PUT",
          token,
          body: JSON.stringify(branchPayload()),
        });
      } else {
        await apiFetch("/provider/branches", {
          method: "POST",
          token,
          body: JSON.stringify({ ...branchPayload(), active: true }),
        });
      }
      setBranchOpen(false);
      setEditingBranchId(null);
      setBranchForm(emptyBranchForm());
      await loadMe();
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Error al guardar sucursal"
      );
    } finally {
      setBranchSaving(false);
    }
  }

  async function toggleBranchActive(b: Branch) {
    if (!token) return;
    try {
      await apiFetch(`/provider/branches/${b.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify({ active: !b.active }),
      });
      await loadMe();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  async function saveBankAccount() {
    if (!token) return;
    setBankSaving(true);
    setBankMessage(null);
    setError(null);
    try {
      await apiFetch("/provider/bank-account", {
        method: "PUT",
        token,
        body: JSON.stringify(bankForm),
      });
      setBankMessage("Cuenta para transferencias guardada.");
      await loadMe();
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "No se pudo guardar la cuenta bancaria"
      );
    } finally {
      setBankSaving(false);
    }
  }

  const stats = useMemo(() => {
    const branches = me?.branches ?? [];
    return {
      branches: branches.length,
      activeBranches: branches.filter((b) => b.active).length,
    };
  }, [me]);

  if (!hydrated || (canView && loading && !me)) {
    return (
      <>
        <PageHeader title="Panel Proveedor" subtitle="Cargando..." />
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-gray-500">
          Cargando tu panel...
        </div>
      </>
    );
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Panel Proveedor" subtitle="Acceso restringido" />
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
                <Link href="/proveedor/registro">Registrarme como proveedor</Link>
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
        title="Panel Proveedor"
        subtitle="Gestión de sucursales, productos e inventario (MVP)"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Proveedor" }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
        {error && (
          <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
            {error}
          </p>
        )}
        {statsWarning && (
          <p className="text-sm text-amber-800 rounded-md bg-amber-50 border border-amber-200 px-3 py-2">
            {statsWarning}{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void loadDashboard()}
            >
              Reintentar
            </button>
          </p>
        )}
        {me?.status === "PENDING" && (
          <p className="text-sm text-amber-900 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            Tu cuenta está <strong>pendiente de aprobación</strong>. Puedes
            preparar sucursales, productos e inventario; la cuenta queda lista cuando
            un administrador te apruebe en el panel admin.
          </p>
        )}
        {me?.status === "REJECTED" && (
          <p className="text-sm text-red-800 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
            Tu solicitud fue rechazada. Contacta al administrador o regístrate de
            nuevo con datos actualizados.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Proveedor</CardTitle>
              <CardDescription>{me?.commercialName ?? "..."}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-2">
              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  statusClass[me?.status ?? ""] ?? "bg-gray-50"
                }`}
              >
                {statusLabel[me?.status ?? ""] ?? me?.status}
              </span>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Sucursales</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {stats.branches}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Sucursales activas</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {stats.activeBranches}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Productos</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {productCount}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/proveedor/productos">Gestionar productos</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/proveedor/inventario">Inventario por sucursal</Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Cuenta para transferencias</CardTitle>
            <CardDescription>
              Datos bancarios donde el administrador puede pagarte las ventas.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Banco</Label>
              <Input
                value={bankForm.bankName}
                onChange={(e) =>
                  setBankForm({ ...bankForm, bankName: e.target.value })
                }
                placeholder="BBVA, Santander, Banorte..."
              />
            </div>
            <div className="space-y-2">
              <Label>Titular de la cuenta</Label>
              <Input
                value={bankForm.bankAccountHolder}
                onChange={(e) =>
                  setBankForm({
                    ...bankForm,
                    bankAccountHolder: e.target.value,
                  })
                }
                placeholder="Nombre o razon social"
              />
            </div>
            <div className="space-y-2">
              <Label>Numero de cuenta</Label>
              <Input
                value={bankForm.bankAccountNumber}
                onChange={(e) =>
                  setBankForm({
                    ...bankForm,
                    bankAccountNumber: e.target.value,
                  })
                }
                placeholder="Cuenta para transferencia"
              />
            </div>
            <div className="space-y-2">
              <Label>CLABE interbancaria</Label>
              <Input
                value={bankForm.bankClabe}
                onChange={(e) =>
                  setBankForm({ ...bankForm, bankClabe: e.target.value })
                }
                placeholder="18 digitos"
              />
            </div>
            {bankMessage && (
              <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700 md:col-span-2">
                {bankMessage}
              </p>
            )}
            <div className="md:col-span-2">
              <Button onClick={saveBankAccount} disabled={bankSaving}>
                {bankSaving ? "Guardando..." : "Guardar cuenta"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <CardTitle>Mis sucursales</CardTitle>
              <Button
                variant="outline"
                onClick={() => {
                  if (branchOpen) {
                    setBranchOpen(false);
                    setEditingBranchId(null);
                  } else {
                    openNewBranch();
                  }
                }}
              >
                {branchOpen ? "Cancelar" : "Crear sucursal"}
              </Button>
            </div>
            <CardDescription>
              Agrega puntos de venta para asignar inventario y precios por sucursal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {branchOpen && (
              <div className="rounded-xl border bg-gray-50 p-4 grid md:grid-cols-2 gap-4">
                <p className="md:col-span-2 text-sm font-medium text-brand-navy">
                  {editingBranchId ? "Editar sucursal" : "Nueva sucursal"}
                </p>
                <div className="space-y-2 md:col-span-2">
                  <Label>Nombre de sucursal</Label>
                  <Input
                    value={branchForm.name}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, name: e.target.value })
                    }
                    placeholder="Sucursal Guadalajara Centro"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Dirección</Label>
                  <Input
                    value={branchForm.address}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, address: e.target.value })
                    }
                    placeholder="Calle, número, colonia"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Ciudad</Label>
                  <Input
                    value={branchForm.city}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, city: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <StateSelect
                    value={branchForm.state}
                    onChange={(state) =>
                      setBranchForm({ ...branchForm, state })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>C.P. (opcional)</Label>
                  <Input
                    value={branchForm.zip}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, zip: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono (opcional)</Label>
                  <Input
                    value={branchForm.phone}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, phone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Horario (opcional)</Label>
                  <Input
                    value={branchForm.hours}
                    onChange={(e) =>
                      setBranchForm({ ...branchForm, hours: e.target.value })
                    }
                    placeholder="Lun–Sáb 9:00–18:00"
                  />
                </div>
                <GeoPicker
                  lat={branchForm.lat}
                  lng={branchForm.lng}
                  onChange={(lat, lng) =>
                    setBranchForm({ ...branchForm, lat, lng })
                  }
                />
                <div className="md:col-span-2">
                  <Button disabled={branchSaving} onClick={saveBranch}>
                    {branchSaving ? "Guardando..." : "Guardar sucursal"}
                  </Button>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4">Sucursal</th>
                  <th className="py-2 pr-4">Ciudad</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 pr-4">Activa</th>
                  <th className="py-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(me?.branches ?? []).map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-semibold">{b.name}</td>
                    <td className="py-3 pr-4">{b.city}</td>
                    <td className="py-3 pr-4">{b.state}</td>
                    <td className="py-3 pr-4">{b.active ? "Sí" : "No"}</td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEditBranch(b)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => toggleBranchActive(b)}
                        >
                          {b.active ? "Desactivar" : "Activar"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!me?.branches?.length && (
                  <tr>
                    <td className="py-10 text-center text-gray-500" colSpan={5}>
                      <p>Sin sucursales todavía.</p>
                      <Button
                        type="button"
                        variant="link"
                        className="text-brand-magenta mt-2"
                        onClick={openNewBranch}
                      >
                        Crear la primera sucursal →
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
