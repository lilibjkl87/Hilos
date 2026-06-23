"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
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

type OrderStatus =
  | "PAID"
  | "CONFIRMED"
  | "PREPARING"
  | "SHIPPED"
  | "READY_FOR_PICKUP"
  | "DELIVERED"
  | "CANCELLED";

type SaleRow = {
  id: string;
  orderRef: string;
  status: OrderStatus;
  trackingCode: string | null;
  statusNote: string | null;
  deliveryMethod: "HOME_DELIVERY" | "PICKUP";
  paymentMethod: "CARD" | "SPEI" | "OXXO" | "CASH_ON_DELIVERY";
  totalCents: number;
  commissionCents: number;
  supplierNetCents: number;
  createdAt: string;
  branch?: { name: string; city: string } | null;
  items: { quantity: number; product: { name: string } }[];
};

type SalesResponse = {
  summary: {
    count: number;
    totalCents: number;
    commissionCents: number;
    netCents: number;
  };
  sales: SaleRow[];
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  PAID: "Pagado",
  CONFIRMED: "Confirmado",
  PREPARING: "En preparacion",
  SHIPPED: "En camino",
  READY_FOR_PICKUP: "Listo para retiro",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PAID: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "SHIPPED",
  SHIPPED: "DELIVERED",
  READY_FOR_PICKUP: "DELIVERED",
};

export default function ProveedorVentasPage() {
  const { token, user } = useAuth();
  const [data, setData] = useState<SalesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canView = user?.role === "PROVIDER" && !!token;

  async function loadSales() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiFetch<SalesResponse>("/provider/sales", { token });
      setData(res);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!canView) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    void loadSales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView, token]);

  async function updateStatus(sale: SaleRow, status: OrderStatus) {
    if (!token) return;
    const needsTracking =
      status === "SHIPPED" && sale.deliveryMethod === "HOME_DELIVERY";
    const trackingCode = needsTracking
      ? prompt("Guia de envio:") || sale.trackingCode || ""
      : sale.trackingCode || undefined;
    const statusNote =
      prompt("Nota para el cliente (opcional):") ||
      (status === "READY_FOR_PICKUP"
        ? "Tu pedido esta listo para retirar en sucursal."
        : status === "DELIVERED"
          ? "Pedido entregado."
          : undefined);

    await apiFetch(`/provider/sales/${sale.id}/status`, {
      method: "PUT",
      token,
      body: JSON.stringify({ status, trackingCode, statusNote }),
    });
    await loadSales();
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Pedidos" subtitle="Acceso restringido" />
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>No autorizado</CardTitle>
              <CardDescription>Inicia sesion como proveedor.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/cuenta">Iniciar sesion</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const summary = data?.summary;

  return (
    <>
      <PageHeader
        title="Pedidos y ventas"
        subtitle="Gestiona pedidos como un marketplace: confirma, prepara, envia y entrega."
        breadcrumb={[
          { label: "Proveedor", href: "/proveedor" },
          { label: "Pedidos" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
        {error && (
          <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
            {error}
          </p>
        )}

        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pedidos</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {summary?.count ?? "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ventas brutas</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {summary ? formatPrice(summary.totalCents / 100) : "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Comision plataforma</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-brand-navy">
              {summary ? formatPrice(summary.commissionCents / 100) : "-"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Neto proveedor</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-green-700">
              {summary ? formatPrice(summary.netCents / 100) : "-"}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Bandeja de pedidos</CardTitle>
            <CardDescription>
              Cada fila representa tu parte de un pedido. Si un carrito tiene
              varios proveedores, cada proveedor gestiona su envio.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {loading ? (
              <p className="text-gray-500 py-8 text-center">Cargando...</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-2 pr-4">Pedido</th>
                    <th className="py-2 pr-4">Estado</th>
                    <th className="py-2 pr-4">Entrega</th>
                    <th className="py-2 pr-4">Productos</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Neto</th>
                    <th className="py-2 pr-4">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.sales ?? []).map((sale) => {
                    const next =
                      sale.status === "PREPARING" &&
                      sale.deliveryMethod === "PICKUP"
                        ? "READY_FOR_PICKUP"
                        : NEXT_STATUS[sale.status];
                    return (
                      <tr key={sale.id} className="border-b last:border-0">
                        <td className="py-3 pr-4">
                          <span className="block font-mono text-xs">
                            {sale.orderRef}
                          </span>
                          {new Date(sale.createdAt).toLocaleString("es-MX")}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold">
                            {STATUS_LABEL[sale.status]}
                          </span>
                          {sale.trackingCode && (
                            <span className="mt-1 block text-xs text-gray-500">
                              Guia {sale.trackingCode}
                            </span>
                          )}
                          {sale.statusNote && (
                            <span className="mt-1 block text-xs text-gray-500">
                              {sale.statusNote}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {sale.branch
                            ? `${sale.branch.name} (${sale.branch.city})`
                            : sale.deliveryMethod === "PICKUP"
                              ? "Retiro en sucursal"
                              : "Envio a domicilio"}
                        </td>
                        <td className="py-3 pr-4">
                          {sale.items
                            .map((i) => `${i.quantity}x ${i.product.name}`)
                            .join(", ")}
                        </td>
                        <td className="py-3 pr-4">
                          {formatPrice(sale.totalCents / 100)}
                        </td>
                        <td className="py-3 pr-4 text-green-700">
                          {formatPrice(sale.supplierNetCents / 100)}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-2">
                            {next && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateStatus(sale, next)}
                              >
                                Avanzar
                              </Button>
                            )}
                            {sale.status !== "DELIVERED" &&
                              sale.status !== "CANCELLED" && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() =>
                                    updateStatus(sale, "CANCELLED")
                                  }
                                >
                                  Cancelar
                                </Button>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!data?.sales?.length && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-500">
                        Aun no hay ventas. Completa un pedido desde el checkout.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Button asChild variant="outline">
          <Link href="/proveedor">Volver al panel</Link>
        </Button>
      </div>
    </>
  );
}
