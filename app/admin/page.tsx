"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import {
  BarChart3,
  Boxes,
  FileText,
  LayoutDashboard,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { AdminCatalogManager } from "@/components/admin/AdminCatalogManager";
import { AdminSiteContentManager } from "@/components/admin/AdminSiteContentManager";

type Dashboard = {
  suppliers: { total: number; pending: number; approved: number; rejected: number };
  productCount: number;
  branchCount: number;
  sales: {
    count: number;
    totalCents: number;
    commissionCents: number;
    netCents: number;
  };
  salesByMonth: { month: string; totalCents: number }[];
  topSuppliers: { name: string; totalCents: number }[];
  supplierUpdates: {
    supplierId: string;
    name: string;
    lastUpdatedAt: string | null;
    updatedLast7d: boolean;
  }[];
};

type SupplierRow = {
  id: string;
  commercialName: string;
  legalName: string;
  rfc: string;
  fiscalAddress: string;
  costOfSaleRate: number;
  commissionRate: number;
  bankName: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankClabe: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  paymentProofUrl?: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    status: string;
    createdAt: string;
  };
};

type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: string;
  createdAt: string;
  orderCount: number;
};

type UsersTab = "proveedores" | "clientes";
type AdminSection = "resumen" | "catalogo" | "contenido" | "usuarios";

const supplierStatusCopy: Record<SupplierRow["status"], string> = {
  PENDING: "Pendiente de revision",
  APPROVED: "Proveedor aprobado",
  REJECTED: "Proveedor rechazado",
};

const supplierStatusClass: Record<SupplierRow["status"], string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

function accountStatusCopy(status: string) {
  if (status === "DISABLED") return "Acceso desactivado";
  if (status === "PENDING") return "Acceso pendiente";
  return "Acceso activo";
}

function accountStatusClass(status: string) {
  if (status === "DISABLED") return "bg-red-100 text-red-800";
  if (status === "PENDING") return "bg-amber-100 text-amber-800";
  return "bg-green-100 text-green-800";
}

export default function AdminPage() {
  const { token, user, hydrated } = useAuth();
  const searchParams = useSearchParams();
  const requestedSection = searchParams.get("section");
  const requestedProduct = searchParams.get("product");
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [financialForms, setFinancialForms] = useState<
    Record<string, { costOfSalePct: string; commissionPct: string }>
  >({});
  const [usersTab, setUsersTab] = useState<UsersTab>("proveedores");
  const [activeSection, setActiveSection] = useState<AdminSection>(
    requestedSection === "catalogo" || requestedProduct ? "catalogo" : "resumen"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canView = user?.role === "ADMIN" && !!token;

  async function refresh() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [rows, cust, dash] = await Promise.all([
        apiFetch<SupplierRow[]>("/admin/suppliers", { token }),
        apiFetch<CustomerRow[]>("/admin/customers", { token }),
        apiFetch<Dashboard>("/admin/dashboard", { token }),
      ]);
      setSuppliers(rows);
      setFinancialForms(
        Object.fromEntries(
          rows.map((supplier) => [
            supplier.id,
            {
              costOfSalePct: String(Math.round(supplier.costOfSaleRate * 100)),
              commissionPct: String(Math.round(supplier.commissionRate * 100)),
            },
          ])
        )
      );
      setCustomers(cust);
      setDashboard(dash);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (canView) refresh();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView]);

  const stats = useMemo(() => {
    if (dashboard) {
      return {
        total: dashboard.suppliers.total,
        pending: dashboard.suppliers.pending,
        approved: dashboard.suppliers.approved,
        products: dashboard.productCount,
        branches: dashboard.branchCount,
        sales: dashboard.sales,
      };
    }
    const total = suppliers.length;
    const pending = suppliers.filter((s) => s.status === "PENDING").length;
    const approved = suppliers.filter((s) => s.status === "APPROVED").length;
    return {
      total,
      pending,
      approved,
      products: 0,
      branches: 0,
      sales: { count: 0, totalCents: 0, commissionCents: 0, netCents: 0 },
    };
  }, [suppliers, dashboard]);

  async function approve(id: string) {
    if (!token) return;
    await apiFetch(`/admin/suppliers/${id}/approve`, { method: "POST", token });
    await refresh();
  }

  async function reject(id: string) {
    if (!token) return;
    const reason = prompt("Motivo de rechazo (demo):") ?? "";
    if (reason.trim().length < 3) return;
    await apiFetch(`/admin/suppliers/${id}/reject`, {
      method: "POST",
      token,
      body: JSON.stringify({ reason }),
    });
    await refresh();
  }

  async function toggleSupplier(id: string) {
    if (!token) return;
    await apiFetch(`/admin/suppliers/${id}/toggle`, { method: "POST", token });
    await refresh();
  }

  async function toggleCustomer(userId: string) {
    if (!token) return;
    await apiFetch(`/admin/customers/${userId}/toggle`, {
      method: "POST",
      token,
    });
    await refresh();
  }

  async function deleteSupplier(id: string) {
    if (!token) return;
    const ok = confirm(
      "¿Eliminar proveedor? Esto borrará sucursales, productos e inventario (MVP)."
    );
    if (!ok) return;
    await apiFetch(`/admin/suppliers/${id}`, { method: "DELETE", token });
    await refresh();
  }

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Admin" subtitle="Cargando sesion" />
        <div className="mx-auto max-w-3xl px-4 py-10 text-center text-gray-500">
          Cargando sesion...
        </div>
      </>
    );
  }

  async function saveSupplierFinancials(id: string) {
    if (!token) return;
    const form = financialForms[id];
    if (!form) return;
    const costOfSalePct = Number(form.costOfSalePct);
    const commissionPct = Number(form.commissionPct);
    if (
      Number.isNaN(costOfSalePct) ||
      Number.isNaN(commissionPct) ||
      costOfSalePct < 0 ||
      costOfSalePct > 100 ||
      commissionPct < 0 ||
      commissionPct > 100
    ) {
      setError("Los porcentajes deben estar entre 0 y 100.");
      return;
    }
    setError(null);
    await apiFetch(`/admin/suppliers/${id}/financials`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ costOfSalePct, commissionPct }),
    });
    await refresh();
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Admin" subtitle="Acceso restringido" />
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>No autorizado</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/cuenta">Iniciar sesión</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/">Volver al inicio</Link>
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
        title="Panel Administrador"
        subtitle="Gestión de proveedores y control del sistema (MVP)"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Admin" }]}
      />

      <div className="bg-[#07143a] text-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[240px_1fr]">
          <aside className="h-fit rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="px-3 py-2">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-gold">
                Admin
              </p>
              <h2 className="mt-1 text-lg font-bold">Centro de control</h2>
            </div>
            <nav className="mt-3 space-y-1 text-sm">
              <button
                type="button"
                onClick={() => setActiveSection("resumen")}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                  activeSection === "resumen"
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-brand-gold" />
                Resumen
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsersTab("proveedores");
                  setActiveSection("usuarios");
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                  activeSection === "usuarios" && usersTab === "proveedores"
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Store className="h-4 w-4 text-brand-gold" />
                Proveedores
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsersTab("clientes");
                  setActiveSection("usuarios");
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                  activeSection === "usuarios" && usersTab === "clientes"
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Users className="h-4 w-4 text-brand-gold" />
                Clientes
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("catalogo")}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                  activeSection === "catalogo"
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Boxes className="h-4 w-4 text-brand-gold" />
                Catalogo
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("contenido")}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                  activeSection === "contenido"
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <FileText className="h-4 w-4 text-brand-gold" />
                Contenido
              </button>
              <Link
                href="/admin/ganancias"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <BarChart3 className="h-4 w-4 text-brand-gold" />
                Ganancias
              </Link>
            </nav>
            <div className="mt-4 rounded-md border border-brand-magenta/30 bg-brand-magenta/10 p-3 text-xs text-white/70">
              <ShieldCheck className="mb-2 h-4 w-4 text-brand-magenta" />
              Acciones administrativas: cuentas, catalogo, inventario y comisiones.
            </div>
          </aside>

          <main className="space-y-8">
            <section className="rounded-lg border border-white/10 bg-[#0d1020] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-gold">
                    Consola administrativa
                  </p>
                  <h2 className="mt-2 text-2xl font-bold">
                    Operacion del marketplace
                  </h2>
                  <p className="mt-1 text-sm text-white/65">
                    Supervisa proveedores, clientes, catalogo, inventario y
                    comisiones.
                  </p>
                </div>
                <div className="rounded-md border border-brand-gold/40 bg-white/5 px-4 py-3 text-sm">
                  <span className="block text-white/60">Sesion</span>
                  <strong>{user?.name}</strong>
                  <span className="ml-2 rounded-full bg-brand-magenta px-2 py-0.5 text-xs font-semibold">
                    ADMIN
                  </span>
                </div>
              </div>
            </section>
            {activeSection === "resumen" && (
              <>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Proveedores</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {stats.total}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Proveedores pendientes de aprobacion
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-amber-600">
              {stats.pending}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Aprobados</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-green-700">
              {stats.approved}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Productos activos</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {stats.products}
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
              <CardTitle className="text-sm">Ingresos (sim.)</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-magenta">
              {formatPrice(stats.sales.totalCents / 100)}
            </CardContent>
          </Card>
        </div>

        {dashboard && (
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <Card className="border-brand-magenta/20">
              <CardContent className="pt-6">
                <p className="text-gray-500">Tus ganancias (10% sobre utilidad)</p>
                <p className="text-xl font-bold text-brand-magenta">
                  {formatPrice(dashboard.sales.commissionCents / 100)}
                </p>
                <Button asChild variant="link" className="mt-2 h-auto p-0 text-brand-magenta">
                  <Link href="/admin/ganancias">Ver detalle de ganancias →</Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-gray-500">Neto proveedores</p>
                <p className="text-xl font-bold text-green-700">
                  {formatPrice(dashboard.sales.netCents / 100)}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {dashboard && (
          <Card>
            <CardHeader>
              <CardTitle>Proveedores actualizados</CardTitle>
              <CardDescription>
                Se considera actualizado si movio precio o stock en los ultimos 7 dias.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm text-gray-900">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="py-2 pr-4">Proveedor</th>
                    <th className="py-2 pr-4">Ultima actualizacion</th>
                    <th className="py-2 pr-4">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.supplierUpdates.map((row) => (
                    <tr key={row.supplierId} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-semibold">{row.name}</td>
                      <td className="py-3 pr-4 text-gray-600">
                        {row.lastUpdatedAt
                          ? new Date(row.lastUpdatedAt).toLocaleString("es-MX")
                          : "Sin actualizaciones"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            row.updatedLast7d
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {row.updatedLast7d ? "Actualizado" : "Requiere revision"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {dashboard && (
          <AdminCharts
            salesByMonth={dashboard.salesByMonth}
            topSuppliers={dashboard.topSuppliers}
          />
        )}

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/admin/ganancias">Ganancias y comisiones</Link>
          </Button>
        </div>
              </>
            )}

        {activeSection === "catalogo" && (
        <section id="catalogo">
          <AdminCatalogManager token={token} initialProductSlug={requestedProduct} />
        </section>
        )}

        {activeSection === "contenido" && (
        <section id="contenido">
          <AdminSiteContentManager token={token} />
        </section>
        )}

        {activeSection === "usuarios" && (
        <Card id="usuarios">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex rounded-lg border p-1 bg-gray-50">
                <button
                  type="button"
                  onClick={() => setUsersTab("proveedores")}
                  className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                    usersTab === "proveedores"
                      ? "bg-white text-brand-navy shadow-sm"
                      : "text-gray-600 hover:text-brand-magenta"
                  }`}
                >
                  Proveedores ({suppliers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setUsersTab("clientes")}
                  className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                    usersTab === "clientes"
                      ? "bg-white text-brand-navy shadow-sm"
                      : "text-gray-600 hover:text-brand-magenta"
                  }`}
                >
                  Clientes ({customers.length})
                </button>
              </div>
              <Button variant="secondary" onClick={refresh} disabled={loading}>
                {loading ? "Cargando..." : "Actualizar"}
              </Button>
            </div>
            {usersTab === "proveedores" && (
              <CardDescription className="text-gray-700">
                Aprobacion define si el proveedor puede vender. Acceso define si
                puede iniciar sesion; un proveedor aprobado entra mientras su
                acceso siga activo.
              </CardDescription>
            )}
            {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
          </CardHeader>
          <CardContent className="overflow-x-auto text-gray-900">
            {usersTab === "proveedores" ? (
            <table className="w-full text-sm text-gray-900">
              <thead>
                <tr className="text-left text-gray-700 border-b">
                  <th className="py-2 pr-4">Proveedor</th>
                  <th className="py-2 pr-4">Contacto</th>
                  <th className="py-2 pr-4">RFC</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Cuenta transferencias</th>
                  <th className="py-2 pr-4">Costo venta %</th>
                  <th className="py-2 pr-4">Comision utilidad %</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 pr-4">Cuenta</th>
                  <th className="py-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">
                        {s.commercialName}
                      </p>
                      <p className="text-xs text-gray-500">{s.legalName}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Direccion: {s.fiscalAddress}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-gray-700">{s.user.name}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-gray-900">{s.rfc}</td>
                    <td className="py-3 pr-4 text-gray-900">{s.user.email}</td>
                    <td className="min-w-64 py-3 pr-4 text-xs text-gray-700">
                      {s.bankName || s.bankAccountHolder || s.bankAccountNumber || s.bankClabe ? (
                        <div className="space-y-1 rounded-md bg-gray-50 p-3">
                          <p className="font-semibold text-gray-900">
                            {s.bankName ?? "Banco no indicado"}
                          </p>
                          <p>Titular: {s.bankAccountHolder ?? "Sin titular"}</p>
                          <p>Cuenta: {s.bankAccountNumber ?? "Sin cuenta"}</p>
                          <p>CLABE: {s.bankClabe ?? "Sin CLABE"}</p>
                        </div>
                      ) : (
                        <span className="text-gray-500">
                          Sin cuenta registrada por el proveedor
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={
                          financialForms[s.id]?.costOfSalePct ??
                          String(Math.round(s.costOfSaleRate * 100))
                        }
                        onChange={(e) =>
                          setFinancialForms((current) => ({
                            ...current,
                            [s.id]: {
                              costOfSalePct: e.target.value,
                              commissionPct:
                                current[s.id]?.commissionPct ??
                                String(Math.round(s.commissionRate * 100)),
                            },
                          }))
                        }
                        className="h-10 w-24 rounded-md border border-gray-300 px-3 text-gray-900"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={
                            financialForms[s.id]?.commissionPct ??
                            String(Math.round(s.commissionRate * 100))
                          }
                          onChange={(e) =>
                            setFinancialForms((current) => ({
                              ...current,
                              [s.id]: {
                                costOfSalePct:
                                  current[s.id]?.costOfSalePct ??
                                  String(Math.round(s.costOfSaleRate * 100)),
                                commissionPct: e.target.value,
                              },
                            }))
                          }
                          className="h-10 w-24 rounded-md border border-gray-300 px-3 text-gray-900"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => saveSupplierFinancials(s.id)}
                        >
                          Guardar
                        </Button>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${supplierStatusClass[s.status]}`}
                      >
                        {supplierStatusCopy[s.status]}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${accountStatusClass(s.user.status)}`}
                      >
                        {accountStatusCopy(s.user.status)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {s.status === "PENDING" ? (
                            <>
                              <Button size="sm" onClick={() => approve(s.id)}>
                                Aprobar proveedor
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => reject(s.id)}
                              >
                                Rechazar proveedor
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs font-semibold text-gray-700">
                              Decision de aprobacion tomada
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleSupplier(s.id)}
                          >
                            {s.user.status === "DISABLED"
                              ? "Activar acceso"
                              : "Desactivar acceso"}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteSupplier(s.id)}
                          >
                            Eliminar
                          </Button>
                          {s.paymentProofUrl && (
                            <Button size="sm" variant="link" asChild>
                              <a
                                href={s.paymentProofUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Ver comprobante
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
                {suppliers.length === 0 && !loading && (
                  <tr>
                    <td className="py-10 text-center text-gray-500" colSpan={11}>
                      Sin proveedores
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4">Nombre</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Teléfono</th>
                  <th className="py-2 pr-4">Direccion</th>
                  <th className="py-2 pr-4">Registro</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-semibold text-gray-900">
                      {c.name}
                    </td>
                    <td className="py-3 pr-4">{c.email}</td>
                    <td className="py-3 pr-4">{c.phone ?? "—"}</td>
                    <td className="max-w-64 py-3 pr-4 text-gray-700">
                      {c.address ?? "Sin direccion"}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-gray-600">
                      {new Date(c.createdAt).toLocaleDateString("es-MX")}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          c.status === "DISABLED"
                            ? "bg-red-100 text-red-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleCustomer(c.id)}
                      >
                        {c.status === "DISABLED" ? "Activar" : "Deshabilitar"}
                      </Button>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && !loading && (
                  <tr>
                    <td className="py-10 text-center text-gray-500" colSpan={7}>
                      Sin clientes registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            )}
          </CardContent>
        </Card>
        )}
          </main>
        </div>
      </div>
    </>
  );
}
