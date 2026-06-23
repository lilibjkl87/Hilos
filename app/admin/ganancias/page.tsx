"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, BadgePercent, Crown, HandCoins, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminEarningsCharts } from "@/components/admin/AdminEarningsCharts";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";

type SupplierCommissionRow = {
  supplierId: string;
  rank: number;
  name: string;
  commissionCents: number;
  totalCents: number;
  supplierNetCents: number;
  count: number;
  orderCount: number;
  avgOrderCents: number;
  avgCommissionRate: number;
  adminSharePct: number;
  incentive: string;
};

type CustomerRow = {
  rank: number;
  customerId: string | null;
  name: string;
  email: string | null;
  totalCents: number;
  commissionCents: number;
  lineCount: number;
  orderCount: number;
  avgOrderCents: number;
  incentive: string;
};

type EarningsResponse = {
  summary: {
    orderCount: number;
    grossCents: number;
    platformEarningsCents: number;
    paidToSuppliersCents: number;
    avgCommissionRate: number;
  };
  commissionByMonth: {
    month: string;
    commissionCents: number;
    totalCents: number;
    count: number;
  }[];
  bySupplier: SupplierCommissionRow[];
  topCustomers: CustomerRow[];
  sales: {
    id: string;
    orderRef: string;
    createdAt: string;
    customerName: string | null;
    customerEmail: string | null;
    totalCents: number;
    commissionCents: number;
    commissionRate: number;
    supplierNetCents: number;
    supplier: { commercialName: string };
    items: { quantity: number; product: { name: string } }[];
  }[];
};

function pct(value: number) {
  return `${Number(value.toFixed(1))}%`;
}

export default function AdminGananciasPage() {
  const { token, user } = useAuth();
  const [data, setData] = useState<EarningsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canView = user?.role === "ADMIN" && !!token;

  useEffect(() => {
    if (!canView) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await apiFetch<EarningsResponse>("/admin/earnings", {
          token: token!,
        });
        setData(res);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Error al cargar ganancias");
      } finally {
        setLoading(false);
      }
    })();
  }, [canView, token]);

  if (!canView) {
    return (
      <>
        <PageHeader title="Ganancias" subtitle="Acceso restringido" />
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Button asChild>
            <Link href="/cuenta">Iniciar sesion</Link>
          </Button>
        </div>
      </>
    );
  }

  const summary = data?.summary;
  const ratePct = summary ? Math.round(summary.avgCommissionRate * 100) : 10;
  const topSupplier = data?.bySupplier[0];
  const topCustomer = data?.topCustomers[0];

  return (
    <>
      <PageHeader
        title="Ganancias y comisiones"
        subtitle={`Comision promedio del admin: ${ratePct}% por venta`}
        breadcrumb={[
          { label: "Admin", href: "/admin" },
          { label: "Ganancias" },
        ]}
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-brand-magenta/30 bg-brand-magenta-soft/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-brand-magenta">
                <HandCoins className="h-4 w-4" />
                Comision admin
              </CardTitle>
              <CardDescription>Lo que retiene la plataforma</CardDescription>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-brand-navy">
              {summary ? formatPrice(summary.platformEarningsCents / 100) : "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ventas brutas</CardTitle>
              <CardDescription>Total cobrado en pedidos</CardDescription>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {summary ? formatPrice(summary.grossCents / 100) : "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pagado a proveedores</CardTitle>
              <CardDescription>Neto despues de comision</CardDescription>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-green-700">
              {summary ? formatPrice(summary.paidToSuppliersCents / 100) : "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pedidos vendidos</CardTitle>
              <CardDescription>Ordenes registradas</CardDescription>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {summary?.orderCount ?? "-"}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-brand-magenta" />
                Proveedor que mas vende
              </CardTitle>
              <CardDescription>Ideal para premiar permanencia y volumen</CardDescription>
            </CardHeader>
            <CardContent>
              {topSupplier ? (
                <div className="space-y-2">
                  <p className="text-xl font-bold text-brand-navy">
                    #{topSupplier.rank} {topSupplier.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    Vendio {formatPrice(topSupplier.totalCents / 100)} y genero{" "}
                    {formatPrice(topSupplier.commissionCents / 100)} para admin.
                  </p>
                  <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    {topSupplier.incentive}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Sin ventas todavia.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-brand-magenta" />
                Mejor cliente
              </CardTitle>
              <CardDescription>Para incentivos de recompra y fidelidad</CardDescription>
            </CardHeader>
            <CardContent>
              {topCustomer ? (
                <div className="space-y-2">
                  <p className="text-xl font-bold text-brand-navy">
                    #{topCustomer.rank} {topCustomer.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    Compro {formatPrice(topCustomer.totalCents / 100)} en{" "}
                    {topCustomer.orderCount} pedido(s).
                  </p>
                  <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    {topCustomer.incentive}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500">Sin clientes todavia.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {data && <AdminEarningsCharts commissionByMonth={data.commissionByMonth} />}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BadgePercent className="h-5 w-5 text-brand-magenta" />
              Comisiones por proveedor
            </CardTitle>
            <CardDescription>
              Calcula ventas, porcentaje que retiene admin, neto del proveedor e
              incentivo sugerido.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 pr-4">Rank</th>
                  <th className="py-2 pr-4">Proveedor</th>
                  <th className="py-2 pr-4">Pedidos</th>
                  <th className="py-2 pr-4">Ventas</th>
                  <th className="py-2 pr-4">% admin</th>
                  <th className="py-2 pr-4">Comision admin</th>
                  <th className="py-2 pr-4">Neto proveedor</th>
                  <th className="py-2 pr-4">Incentivo</th>
                </tr>
              </thead>
              <tbody>
                {(data?.bySupplier ?? []).map((row) => (
                  <tr key={row.supplierId} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-bold text-brand-magenta">
                      #{row.rank}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{row.name}</td>
                    <td className="py-3 pr-4">{row.orderCount}</td>
                    <td className="py-3 pr-4">{formatPrice(row.totalCents / 100)}</td>
                    <td className="py-3 pr-4">
                      {pct(row.adminSharePct)}
                      <span className="block text-xs text-gray-500">
                        prom. {pct(row.avgCommissionRate * 100)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-brand-magenta">
                      {formatPrice(row.commissionCents / 100)}
                    </td>
                    <td className="py-3 pr-4 text-green-700">
                      {formatPrice(row.supplierNetCents / 100)}
                    </td>
                    <td className="min-w-72 py-3 pr-4 text-gray-600">
                      {row.incentive}
                    </td>
                  </tr>
                ))}
                {!data?.bySupplier?.length && !loading && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-gray-500">
                      Sin datos. Completa pedidos desde checkout.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-magenta" />
              Mejores clientes
            </CardTitle>
            <CardDescription>
              Clientes con mayor compra acumulada para cupones, beneficios o
              atencion preferente.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 pr-4">Rank</th>
                  <th className="py-2 pr-4">Cliente</th>
                  <th className="py-2 pr-4">Pedidos</th>
                  <th className="py-2 pr-4">Compra total</th>
                  <th className="py-2 pr-4">Ticket promedio</th>
                  <th className="py-2 pr-4">Comision generada</th>
                  <th className="py-2 pr-4">Incentivo</th>
                </tr>
              </thead>
              <tbody>
                {(data?.topCustomers ?? []).map((row) => (
                  <tr key={`${row.customerId ?? row.email ?? row.name}-${row.rank}`} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-bold text-brand-magenta">
                      #{row.rank}
                    </td>
                    <td className="py-3 pr-4 font-semibold">
                      {row.name}
                      {row.email && (
                        <span className="block text-xs font-normal text-gray-500">
                          {row.email}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{row.orderCount}</td>
                    <td className="py-3 pr-4">{formatPrice(row.totalCents / 100)}</td>
                    <td className="py-3 pr-4">
                      {formatPrice(row.avgOrderCents / 100)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-brand-magenta">
                      {formatPrice(row.commissionCents / 100)}
                    </td>
                    <td className="min-w-72 py-3 pr-4 text-gray-600">
                      {row.incentive}
                    </td>
                  </tr>
                ))}
                {!data?.topCustomers?.length && !loading && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-500">
                      Sin clientes con compras registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-brand-magenta" />
              Detalle por pedido
            </CardTitle>
            <CardDescription>
              Cada fila muestra lo que se queda admin y lo que recibe el proveedor.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {loading ? (
              <p className="py-8 text-center text-gray-500">Cargando...</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="py-2 pr-4">Pedido</th>
                    <th className="py-2 pr-4">Fecha</th>
                    <th className="py-2 pr-4">Proveedor</th>
                    <th className="py-2 pr-4">Cliente</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Comision</th>
                    <th className="py-2 pr-4">Neto prov.</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.sales ?? []).map((sale) => (
                    <tr key={sale.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-mono text-xs">{sale.orderRef}</td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        {new Date(sale.createdAt).toLocaleString("es-MX")}
                      </td>
                      <td className="py-3 pr-4">{sale.supplier.commercialName}</td>
                      <td className="py-3 pr-4">
                        {sale.customerName ?? "Invitado"}
                        {sale.customerEmail && (
                          <span className="block text-xs text-gray-500">
                            {sale.customerEmail}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {formatPrice(sale.totalCents / 100)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-brand-magenta">
                        {formatPrice(sale.commissionCents / 100)}
                        <span className="block text-xs font-normal text-gray-500">
                          {pct(sale.commissionRate * 100)}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-green-700">
                        {formatPrice(sale.supplierNetCents / 100)}
                      </td>
                    </tr>
                  ))}
                  {!data?.sales?.length && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-500">
                        Sin pedidos registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Button asChild variant="outline">
          <Link href="/admin">Volver al panel admin</Link>
        </Button>
      </div>
    </>
  );
}
