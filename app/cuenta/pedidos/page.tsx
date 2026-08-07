"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, PackageCheck } from "lucide-react";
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

type OrderRow = {
  orderRef: string;
  createdAt: string;
  totalCents: number;
  status: OrderStatus;
  paymentMethod: "CARD" | "SPEI" | "OXXO" | "CASH_ON_DELIVERY";
  deliveryMethod: "HOME_DELIVERY" | "PICKUP";
  branch: { name: string; city: string } | null;
  shipments: {
    saleId: string;
    supplier: string;
    status: OrderStatus;
    trackingCode: string | null;
    statusNote: string | null;
    statusUpdatedAt: string | null;
  }[];
  lines: {
    supplier: string;
    productName: string;
    productSlug: string;
    imageUrl: string | null;
    quantity: number;
    lineTotalCents: number;
  }[];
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

const STATUS_CLASS: Record<OrderStatus, string> = {
  PAID: "bg-blue-50 text-blue-700",
  CONFIRMED: "bg-indigo-50 text-indigo-700",
  PREPARING: "bg-amber-50 text-amber-700",
  SHIPPED: "bg-purple-50 text-purple-700",
  READY_FOR_PICKUP: "bg-cyan-50 text-cyan-700",
  DELIVERED: "bg-green-50 text-green-700",
  CANCELLED: "bg-red-50 text-red-700",
};

const PAYMENT_LABEL = {
  CARD: "Tarjeta",
  SPEI: "SPEI",
  OXXO: "OXXO",
  CASH_ON_DELIVERY: "Contra entrega",
} as const;

export default function MisPedidosPage() {
  const { token, user, hydrated } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [openTracking, setOpenTracking] = useState<Record<string, boolean>>({});
  const [cancellingRef, setCancellingRef] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canView = user?.role === "CUSTOMER" && !!token;

  async function loadOrders() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await apiFetch<OrderRow[]>("/customer/orders", { token });
      setOrders(rows);
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? `No se pudo actualizar el historial. ${e.message}`
          : "No se pudo actualizar el historial."
      );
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
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView, token]);

  async function cancelOrder(orderRef: string) {
    if (!token) return;
    const ok = confirm("Cancelar esta compra? Se devolvera el inventario al proveedor.");
    if (!ok) return;
    setCancellingRef(orderRef);
    setError(null);
    try {
      await apiFetch(`/customer/orders/${orderRef}/cancel`, {
        method: "POST",
        token,
      });
      await loadOrders();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo cancelar el pedido");
    } finally {
      setCancellingRef(null);
    }
  }

  if (!hydrated) {
    return (
      <>
        <PageHeader title="Mis pedidos" subtitle="Cargando sesion" />
        <div className="mx-auto max-w-2xl px-4 py-10 text-center text-gray-500">
          Cargando sesion...
        </div>
      </>
    );
  }

  if (!canView) {
    return (
      <>
        <PageHeader title="Mis pedidos" subtitle="Acceso restringido" />
        <div className="mx-auto max-w-2xl px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>Inicia sesion como cliente</CardTitle>
              <CardDescription>
                El historial de pedidos esta disponible para cuentas de cliente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/cuenta">Ir a mi cuenta</Link>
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
        title="Mis pedidos"
        subtitle="Historial de compras y seguimiento"
        breadcrumb={[
          { label: "Cuenta", href: "/cuenta" },
          { label: "Pedidos" },
        ]}
      />
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading && (
          <p className="py-12 text-center text-gray-500">Cargando pedidos...</p>
        )}

        {!loading &&
          orders.map((order) => {
            const firstLine = order.lines[0];
            const isTrackingOpen = openTracking[order.orderRef] ?? false;
            const canCancel = ![
              "CANCELLED",
              "SHIPPED",
              "READY_FOR_PICKUP",
              "DELIVERED",
            ].includes(order.status);
            return (
              <Card key={order.orderRef} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="font-mono text-base">
                        {order.orderRef}
                      </CardTitle>
                      <CardDescription>
                        {new Date(order.createdAt).toLocaleString("es-MX")}
                        {order.branch &&
                          ` - Retiro: ${order.branch.name}, ${order.branch.city}`}
                      </CardDescription>
                    </div>
                    <p className="text-xl font-bold text-brand-navy">
                      {formatPrice(order.totalCents / 100)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span
                      className={`rounded-full px-2 py-1 font-semibold ${
                        STATUS_CLASS[order.status]
                      }`}
                    >
                      {STATUS_LABEL[order.status]}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-700">
                      Pago: {PAYMENT_LABEL[order.paymentMethod]}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-700">
                      {order.deliveryMethod === "PICKUP"
                        ? "Retiro en sucursal"
                        : "Envio a domicilio"}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-[1fr_220px]">
                    <div className="space-y-3">
                      {order.lines.map((line, i) => (
                        <div
                          key={`${order.orderRef}-${i}`}
                          className="flex gap-4 rounded-lg border border-gray-100 bg-white p-3"
                        >
                          <Link
                            href={`/productos/${line.productSlug}`}
                            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border bg-gray-50"
                          >
                            {line.imageUrl ? (
                              <Image
                                src={line.imageUrl}
                                alt={line.productName}
                                fill
                                className="object-cover"
                                sizes="80px"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-gray-400">
                                <PackageCheck className="h-8 w-8" />
                              </div>
                            )}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/productos/${line.productSlug}`}
                              className="font-semibold text-gray-900 hover:text-brand-magenta"
                            >
                              {line.productName}
                            </Link>
                            <p className="mt-1 text-sm text-gray-500">
                              {line.supplier} · Cantidad: {line.quantity}
                            </p>
                            <p className="mt-2 font-semibold text-brand-navy">
                              {formatPrice(line.lineTotalCents / 100)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase text-gray-500">
                        Estado del pedido
                      </p>
                      <p className="mt-2 text-lg font-bold text-brand-navy">
                        {STATUS_LABEL[order.status]}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {firstLine
                          ? `${firstLine.productName}${
                              order.lines.length > 1
                                ? ` y ${order.lines.length - 1} mas`
                                : ""
                            }`
                          : "Pedido"}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenTracking((current) => ({
                            ...current,
                            [order.orderRef]: !isTrackingOpen,
                          }))
                        }
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-magenta px-4 py-2 text-sm font-semibold text-white hover:bg-brand-magenta-dark"
                      >
                        {isTrackingOpen
                          ? "Ocultar seguimiento"
                          : "Ver seguimiento"}
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isTrackingOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelOrder(order.orderRef)}
                        disabled={!canCancel || cancellingRef === order.orderRef}
                        className="mt-2 flex w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {order.status === "CANCELLED"
                          ? "Pedido cancelado"
                          : cancellingRef === order.orderRef
                            ? "Cancelando..."
                            : "Cancelar compra"}
                      </button>
                      {!canCancel && order.status !== "CANCELLED" && (
                        <p className="mt-2 text-xs text-gray-500">
                          Ya no se puede cancelar desde la cuenta por el avance del pedido.
                        </p>
                      )}
                    </div>
                  </div>

                  {isTrackingOpen && (
                    <div className="rounded-lg border bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase text-gray-500">
                        Seguimiento
                      </p>
                      <div className="mt-3 grid gap-2">
                        {order.shipments.map((shipment) => (
                          <div
                            key={shipment.saleId}
                            className="rounded-md bg-white px-3 py-3 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold">
                                {shipment.supplier}
                              </span>
                              <span
                                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                  STATUS_CLASS[shipment.status]
                                }`}
                              >
                                {STATUS_LABEL[shipment.status]}
                              </span>
                            </div>
                            {shipment.trackingCode && (
                              <p className="mt-1 text-xs text-gray-600">
                                Guia:{" "}
                                <span className="font-mono">
                                  {shipment.trackingCode}
                                </span>
                              </p>
                            )}
                            {shipment.statusNote && (
                              <p className="mt-1 text-xs text-gray-500">
                                {shipment.statusNote}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

        {!loading && orders.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              Aun no tienes pedidos.{" "}
              <Link href="/productos" className="text-brand-magenta underline">
                Explorar catalogo
              </Link>
            </CardContent>
          </Card>
        )}

        <Button asChild variant="outline">
          <Link href="/cuenta">Volver a mi cuenta</Link>
        </Button>
      </div>
    </>
  );
}
