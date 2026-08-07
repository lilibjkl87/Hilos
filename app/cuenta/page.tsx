"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock3, LogOut, PackageCheck, ReceiptText, UserRound } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, type AuthUser } from "@/context/AuthContext";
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
    quantity: number;
    lineTotalCents: number;
  }[];
};

type CustomerProfileData = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  PAID: "Pagado",
  CONFIRMED: "Confirmado",
  PREPARING: "En preparacion",
  SHIPPED: "En camino",
  READY_FOR_PICKUP: "Listo para recoger",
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

function CustomerProfile({
  token,
  user,
}: {
  token: string;
  user: AuthUser;
}) {
  const { logout, setAuth } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: user.name,
    phone: "",
    address: "",
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      apiFetch<OrderRow[]>("/customer/orders", { token }),
      apiFetch<CustomerProfileData>("/customer/profile", { token }),
    ])
      .then(([ordersResult, profileResult]) => {
        if (!alive) return;
        if (ordersResult.status === "fulfilled") {
          setOrders(ordersResult.value);
        }
        if (profileResult.status === "fulfilled") {
          const profileData = profileResult.value;
          setProfile(profileData);
          setProfileForm({
            name: profileData.name,
            phone: profileData.phone ?? "",
            address: profileData.address ?? "",
          });
        }
        if (
          ordersResult.status === "rejected" &&
          profileResult.status === "rejected"
        ) {
          setError("No se pudo actualizar tu cuenta. Recarga la pagina o vuelve a iniciar sesion.");
        } else {
          setError(null);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [token]);

  const latestOrders = orders.slice(0, 3);
  const inProgress = orders.filter(
    (order) => !["DELIVERED", "CANCELLED"].includes(order.status)
  ).length;
  const totalSpent = orders.reduce((sum, order) => sum + order.totalCents, 0);

  async function saveProfile() {
    setSavingProfile(true);
    setProfileMessage(null);
    setError(null);
    try {
      const updated = await apiFetch<
        AuthUser & { phone?: string | null; address?: string | null }
      >(
        "/customer/profile",
        {
          method: "PUT",
          token,
          body: JSON.stringify({
            name: profileForm.name,
            phone: profileForm.phone || undefined,
            address: profileForm.address,
          }),
        }
      );
      setAuth(token, updated);
      setProfile((current) =>
        current
          ? {
              ...current,
              name: updated.name,
              phone: updated.phone ?? null,
              address: updated.address ?? null,
            }
          : current
      );
      setProfileMessage("Perfil actualizado.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo guardar el perfil");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <Card className="border-brand-magenta/20">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-magenta-soft text-brand-magenta">
                <UserRound className="h-6 w-6" />
              </div>
              <CardTitle className="mt-3">Mi perfil</CardTitle>
              <CardDescription>
                Informacion de tu cuenta de cliente.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-2">
                <Label>Nombre</Label>
                <Input
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Telefono</Label>
                <Input
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  placeholder="55 0000 0000"
                />
              </div>
              <div className="space-y-2">
                <Label>Direccion</Label>
                <Input
                  value={profileForm.address}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, address: e.target.value })
                  }
                  placeholder="Calle, numero, ciudad, estado"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Email
                </p>
                <p className="break-all text-gray-700">
                  {profile?.email ?? user.email}
                </p>
              </div>
              {profileMessage && (
                <p className="rounded-md bg-green-50 px-3 py-2 text-xs text-green-700">
                  {profileMessage}
                </p>
              )}
              <Button
                type="button"
                variant="secondary"
                onClick={saveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? "Guardando..." : "Guardar perfil"}
              </Button>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button asChild>
                  <Link href="/cuenta/pedidos">Ver mis pedidos</Link>
                </Button>
                <Button type="button" variant="outline" onClick={logout}>
                  <LogOut className="h-4 w-4" />
                  Cerrar sesion
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resumen</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xl font-bold text-brand-navy">
                  {orders.length}
                </p>
                <p className="text-xs text-gray-500">Pedidos</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xl font-bold text-brand-magenta">
                  {inProgress}
                </p>
                <p className="text-xs text-gray-500">En curso</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-sm font-bold text-brand-navy">
                  {formatPrice(totalSpent / 100)}
                </p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
            </CardContent>
          </Card>
        </aside>

        <section className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <PackageCheck className="h-5 w-5 text-brand-magenta" />
                    Mis pedidos y seguimiento
                  </CardTitle>
                  <CardDescription>
                    Revisa tus compras recientes y el estado de entrega.
                  </CardDescription>
                </div>
                <Button asChild variant="outline">
                  <Link href="/cuenta/pedidos">Historial completo</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}
              {loading && (
                <p className="py-8 text-center text-sm text-gray-500">
                  Cargando pedidos...
                </p>
              )}
              {!loading &&
                latestOrders.map((order) => {
                  const currentShipment = order.shipments[0];
                  return (
                    <article
                      key={order.orderRef}
                      className="rounded-lg border border-gray-100 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-sm font-semibold text-brand-navy">
                            {order.orderRef}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {new Date(order.createdAt).toLocaleString("es-MX")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-brand-navy">
                            {formatPrice(order.totalCents / 100)}
                          </p>
                          <span
                            className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              STATUS_CLASS[order.status]
                            }`}
                          >
                            {STATUS_LABEL[order.status]}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm">
                        <p className="flex items-center gap-2 font-semibold text-gray-900">
                          <Clock3 className="h-4 w-4 text-brand-magenta" />
                          Seguimiento
                        </p>
                        {currentShipment ? (
                          <p className="mt-1 text-gray-600">
                            {currentShipment.supplier}:{" "}
                            {STATUS_LABEL[currentShipment.status]}
                            {currentShipment.trackingCode
                              ? ` - Guia ${currentShipment.trackingCode}`
                              : ""}
                          </p>
                        ) : (
                          <p className="mt-1 text-gray-500">
                            Sin movimientos registrados todavia.
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}

              {!loading && orders.length === 0 && (
                <div className="rounded-lg border border-dashed border-gray-200 px-6 py-10 text-center">
                  <ReceiptText className="mx-auto h-8 w-8 text-gray-400" />
                  <p className="mt-3 text-sm text-gray-500">
                    Todavia no tienes pedidos.
                  </p>
                  <Button asChild className="mt-4">
                    <Link href="/productos">Explorar productos</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

function CuentaForm() {
  const params = useSearchParams();
  const router = useRouter();
  const wantsRegister = params.get("registro") === "1";
  const redirectTo = params.get("redirect");
  const { setAuth, user, token } = useAuth();

  const [mode, setMode] = useState<"login" | "register">(
    wantsRegister ? "register" : "login"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
  });

  const title = useMemo(
    () => (mode === "login" ? "Iniciar sesion" : "Crear cuenta"),
    [mode]
  );

  useEffect(() => {
    if (user?.role === "ADMIN" && token) {
      router.replace("/admin");
    }
  }, [router, token, user]);

  function destinationFor(nextUser: AuthUser) {
    if (nextUser.role === "ADMIN") return "/admin";
    if (nextUser.role === "PROVIDER") return "/proveedor";
    return redirectTo || "/cuenta";
  }

  function finishAuth(nextToken: string, nextUser: AuthUser) {
    setAuth(nextToken, nextUser);
    const destination = destinationFor(nextUser);
    window.location.assign(destination);
  }

  if (user && token) {
    if (user.role === "ADMIN") {
      return (
        <div className="mx-auto max-w-2xl px-4 py-10 text-center text-sm text-gray-500">
          Abriendo panel administrador...
        </div>
      );
    }

    if (user.role === "CUSTOMER") {
      return <CustomerProfile token={token} user={user} />;
    }

    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Sesion activa</CardTitle>
            <CardDescription>
              {user.name} - {user.email} - <strong>{user.role}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/proveedor">Ir al panel Proveedor</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/productos">Explorar productos</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") {
        const res = await apiFetch<{ token: string; user: AuthUser }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        finishAuth(res.token, res.user);
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>(
          "/auth/register",
          {
            method: "POST",
            body: JSON.stringify({
              name: form.name,
              email: form.email,
              phone: form.phone || undefined,
              address: form.address,
              password: form.password,
            }),
          }
        );
        finishAuth(res.token, res.user);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Accede como cliente, proveedor o administrador."
              : "Crea tu cuenta de cliente. Si eres proveedor, usa el registro de proveedor."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={mode === "login" ? "default" : "outline"}
              onClick={() => setMode("login")}
            >
              Entrar
            </Button>
            <Button
              type="button"
              variant={mode === "register" ? "default" : "outline"}
              onClick={() => setMode("register")}
            >
              Registrarme
            </Button>
          </div>

          {mode === "register" && (
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Tu nombre"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="correo@ejemplo.com"
              type="email"
            />
          </div>

          {mode === "register" && (
            <div className="space-y-2">
              <Label>Telefono</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="55 0000 0000"
              />
            </div>
          )}

          {mode === "register" && (
            <div className="space-y-2">
              <Label>Direccion</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Calle, numero, ciudad, estado"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Contrasena</Label>
            <Input
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimo 8 caracteres"
              type="password"
            />
          </div>

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <Button type="button" className="w-full" disabled={loading} onClick={submit}>
            {loading ? "Procesando..." : title}
          </Button>

          <p className="text-xs text-gray-500">
            Proveedor: registrate en{" "}
            <Link className="text-brand-magenta underline" href="/proveedor/registro">
              Registro de proveedor
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CuentaPage() {
  return (
    <>
      <PageHeader
        title="Cuenta"
        subtitle="Perfil, pedidos y seguimiento de compras"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Cuenta" }]}
      />
      <Suspense fallback={<div className="p-10 text-center">Cargando...</div>}>
        <CuentaForm />
      </Suspense>
    </>
  );
}
