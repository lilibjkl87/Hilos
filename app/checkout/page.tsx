"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle,
  CreditCard,
  Landmark,
  Mail,
  MapPin,
  Store,
} from "lucide-react";
import { BranchesMap, type MapBranch } from "@/components/BranchesMap";
import { PageHeader } from "@/components/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiFetch } from "@/lib/api";
import type { ApiCatalogBranch } from "@/lib/branches";
import { formatPrice } from "@/lib/format";

type CheckoutBranch = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
};

type CustomerProfile = {
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
};

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { token, user, hydrated } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingFulfillment, setSavingFulfillment] = useState(false);
  const [fulfillmentSaved, setFulfillmentSaved] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [orderCancelled, setOrderCancelled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fulfillmentError, setFulfillmentError] = useState<string | null>(null);
  const [branches, setBranches] = useState<CheckoutBranch[]>([]);
  const [branchesError, setBranchesError] = useState<string | null>(null);
  const [savedAddress, setSavedAddress] = useState("");

  const shipping = subtotal >= 999 ? 0 : 99;
  const total = subtotal + (items.length > 0 ? shipping : 0);

  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    calle: "",
    ciudad: "",
    cp: "",
    direccionGuardada: "",
    entrega: "domicilio",
    sucursal: "",
    pago: "tarjeta",
    cardName: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvv: "",
  });

  useEffect(() => {
    if (user?.role !== "CUSTOMER") return;
    let alive = true;
    apiFetch<CustomerProfile>("/customer/profile", { token: token ?? undefined })
      .then((profile) => {
        if (!alive) return;
        const address = profile.address ?? "";
        setSavedAddress(address);
        setForm((f) => ({
          ...f,
          nombre: f.nombre || profile.name || user.name,
          email: f.email || profile.email || user.email,
          telefono: f.telefono || profile.phone || "",
          calle: f.calle || address,
          direccionGuardada: address,
        }));
      })
      .catch(() => {
        if (!alive) return;
        setForm((f) => ({
          ...f,
          nombre: f.nombre || user.name,
          email: f.email || user.email,
        }));
      });
    return () => {
      alive = false;
    };
  }, [token, user]);

  useEffect(() => {
    if (!done || !token || !orderId) return;
    apiFetch<ApiCatalogBranch[]>(
      `/catalog/branches?orderRef=${encodeURIComponent(orderId)}`,
      { token }
    )
      .then((rows) => {
        setBranches(
          rows.map((b) => ({
            id: b.id,
            name: b.name,
            address: b.address,
            city: b.city,
            state: b.state,
            lat: b.lat ?? 19.4326,
            lng: b.lng ?? -99.1332,
          }))
        );
        setBranchesError(null);
      })
      .catch((e: unknown) => {
        setBranches([]);
        setBranchesError(
          e instanceof Error ? e.message : "No se pudieron cargar sucursales."
        );
      });
  }, [done, orderId, token]);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace("/cuenta?redirect=/checkout");
  }, [hydrated, router, user]);

  const mapBranches: MapBranch[] = useMemo(
    () =>
      branches.map((b) => ({
        id: b.id,
        name: b.name,
        city: b.city,
        state: b.state,
        lat: b.lat,
        lng: b.lng,
      })),
    [branches]
  );

  if (items.length === 0 && !done) {
    return (
      <>
        <PageHeader title="Checkout" />
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <p className="text-gray-500">No hay productos en tu carrito.</p>
          <Link
            href="/productos"
            className="mt-4 inline-block text-brand-magenta underline"
          >
            Ir al catalogo
          </Link>
        </div>
      </>
    );
  }

  const validateCard = () => {
    if (form.pago !== "tarjeta") return true;
    const cardNumber = form.cardNumber.replace(/\D/g, "");
    const cardCvv = form.cardCvv.replace(/\D/g, "");
    if (form.cardName.trim().length < 3) {
      setError("Escribe el nombre que aparece en la tarjeta.");
      return false;
    }
    if (cardNumber.length < 12) {
      setError("El numero de tarjeta debe tener al menos 12 digitos.");
      return false;
    }
    if (!/^\d{2}\/\d{2}$/.test(form.cardExpiry.trim())) {
      setError("La fecha de vencimiento debe tener formato MM/AA.");
      return false;
    }
    if (cardCvv.length < 3) {
      setError("El CVV debe tener al menos 3 digitos.");
      return false;
    }
    return true;
  };

  const paymentHelp: Record<string, { title: string; text: string }> = {
    tarjeta: {
      title: "Tarjeta",
      text: "Se capturan datos de tarjeta y se valida el formato. Es una simulacion: no se realiza ningun cargo real.",
    },
    spei: {
      title: "Transferencia SPEI",
      text: "El sistema registra el pedido como pagado y muestra una referencia conceptual. En una integracion real se esperaria la confirmacion bancaria.",
    },
    oxxo: {
      title: "OXXO",
      text: "El sistema simula una orden de pago en efectivo. En una integracion real se generaria una referencia para pagar en tienda.",
    },
    contra_entrega: {
      title: "Contra entrega",
      text: "El pedido queda registrado para pagar al recibirlo. En este MVP se marca como pagado para poder continuar con entrega y seguimiento.",
    },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/cuenta?redirect=/checkout");
      return;
    }
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    if (!validateCard()) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{
        orderId: string;
        totalCents: number;
        emailSent?: boolean;
      }>("/catalog/checkout", {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify({
          customerEmail: form.email || undefined,
          customerName: form.nombre || undefined,
          paymentMethod: form.pago,
          paymentDetails:
            form.pago === "tarjeta"
              ? {
                  holder: form.cardName.trim(),
                  last4: form.cardNumber.replace(/\D/g, "").slice(-4),
                }
              : undefined,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      setOrderId(res.orderId);
      setEmailSent(!!res.emailSent);
      setDone(true);
      clearCart();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo completar el pedido");
    } finally {
      setSubmitting(false);
    }
  };

  async function saveFulfillment() {
    if (!token || !orderId) return;
    setSavingFulfillment(true);
    setFulfillmentError(null);
    try {
      if (form.entrega === "sucursal" && !form.sucursal) {
        throw new Error("Selecciona una sucursal para recoger tu pedido.");
      }
      if (form.entrega === "domicilio") {
        if (!form.calle.trim() || !form.ciudad.trim() || !form.cp.trim()) {
          throw new Error("Completa la direccion de entrega.");
        }
      }
      await apiFetch(`/customer/orders/${orderId}/fulfillment`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          deliveryMethod: form.entrega,
          branchId: form.entrega === "sucursal" ? form.sucursal : undefined,
          shippingAddress:
            form.entrega === "domicilio"
              ? {
                  street: form.calle,
                  city: form.ciudad,
                  zip: form.cp,
                  phone: form.telefono,
                }
              : { phone: form.telefono },
        }),
      });
      setFulfillmentSaved(true);
    } catch (e: unknown) {
      setFulfillmentError(e instanceof Error ? e.message : "No se pudo guardar la entrega");
    } finally {
      setSavingFulfillment(false);
    }
  }

  async function cancelOrder() {
    if (!token || !orderId) return;
    const ok = confirm("Cancelar esta compra? Se devolvera el inventario al proveedor.");
    if (!ok) return;
    setCancellingOrder(true);
    setFulfillmentError(null);
    try {
      await apiFetch(`/customer/orders/${orderId}/cancel`, {
        method: "POST",
        token,
      });
      setOrderCancelled(true);
      setFulfillmentSaved(false);
    } catch (e: unknown) {
      setFulfillmentError(e instanceof Error ? e.message : "No se pudo cancelar la compra");
    } finally {
      setCancellingOrder(false);
    }
  }

  if (done) {
    const selectedBranch = branches.find((b) => b.id === form.sucursal);
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
          <h1 className="mt-4 text-2xl font-bold text-brand-navy">
            {orderCancelled ? "Pedido cancelado" : "Pedido pagado"}
          </h1>
          <p className="mt-2 text-gray-600">
            Tu numero de pedido es <strong>{orderId}</strong>.
          </p>
          {orderCancelled && (
            <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
              La compra fue cancelada y el inventario se devolvio al proveedor.
            </p>
          )}
          {emailSent && form.email && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-green-700">
              <Mail className="h-4 w-4" />
              Confirmacion simulada enviada a {form.email}
            </p>
          )}
        </div>

        <section className="mt-10 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-brand-navy">
                Elige como recibir tu pedido
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Esta informacion se muestra despues de pagar para confirmar la
                entrega o el punto de recoleccion.
              </p>
            </div>
            {fulfillmentSaved && (
              <span className="rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-700">
                Entrega guardada
              </span>
            )}
          </div>

          {fulfillmentError && (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {fulfillmentError}
            </p>
          )}

          <div className="mt-5 grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="space-y-4">
              <div className="grid gap-3">
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm">
                  <input
                    type="radio"
                    checked={form.entrega === "domicilio"}
                    onChange={() =>
                      setForm({ ...form, entrega: "domicilio" })
                    }
                  />
                  <span>
                    <span className="block font-semibold text-gray-900">
                      Enviar a domicilio
                    </span>
                    <span className="text-xs text-gray-500">
                      Recibe el pedido en tu direccion.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm">
                  <input
                    type="radio"
                    checked={form.entrega === "sucursal"}
                    onChange={() => setForm({ ...form, entrega: "sucursal" })}
                  />
                  <span>
                    <span className="block font-semibold text-gray-900">
                      Recoger en tienda
                    </span>
                    <span className="text-xs text-gray-500">
                      Elige una ubicacion en el mapa.
                    </span>
                  </span>
                </label>
              </div>

              {form.entrega === "domicilio" ? (
                <div className="space-y-3">
                  {savedAddress ? (
                    <div className="rounded-lg border border-brand-gold/30 bg-brand-gold/10 p-4 text-sm">
                      <p className="font-semibold text-brand-navy">
                        Domicilio guardado
                      </p>
                      <p className="mt-1 text-gray-700">{savedAddress}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            calle: savedAddress,
                            direccionGuardada: savedAddress,
                            entrega: "domicilio",
                          })
                        }
                        className="mt-3 rounded-md border border-brand-gold px-3 py-2 text-xs font-semibold text-brand-navy"
                      >
                        Usar este domicilio
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      No tienes un domicilio guardado. Puedes capturarlo aqui o
                      agregarlo desde tu perfil.
                    </div>
                  )}
                  <input
                    required
                    placeholder="Calle, numero, colonia, referencias"
                    value={form.calle}
                    onChange={(e) => setForm({ ...form, calle: e.target.value })}
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                  />
                  <input
                    required
                    placeholder="Ciudad"
                    value={form.ciudad}
                    onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                  />
                  <input
                    required
                    placeholder="Codigo postal"
                    value={form.cp}
                    onChange={(e) => setForm({ ...form, cp: e.target.value })}
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                  />
                  <Link
                    href="/cuenta"
                    className="inline-block text-xs font-semibold text-brand-magenta underline"
                  >
                    Editar domicilio guardado en mi perfil
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {branchesError && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      {branchesError}
                    </p>
                  )}
                  <select
                    required
                    value={form.sucursal}
                    onChange={(e) =>
                      setForm({ ...form, sucursal: e.target.value })
                    }
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                    disabled={branches.length === 0}
                  >
                    <option value="">Selecciona sucursal</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} - {b.city}, {b.state}
                      </option>
                    ))}
                  </select>
                  {selectedBranch && (
                    <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-600">
                      <MapPin className="mr-1 inline h-4 w-4 text-brand-magenta" />
                      {selectedBranch.address}
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={saveFulfillment}
                disabled={savingFulfillment || orderCancelled}
                className="w-full rounded-lg bg-brand-magenta px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {savingFulfillment ? "Guardando..." : "Guardar entrega"}
              </button>
              <button
                type="button"
                onClick={cancelOrder}
                disabled={cancellingOrder || orderCancelled}
                className="w-full rounded-lg border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700 disabled:opacity-60"
              >
                {orderCancelled
                  ? "Compra cancelada"
                  : cancellingOrder
                    ? "Cancelando..."
                    : "Cancelar mi compra"}
              </button>

              <div className="flex flex-wrap gap-3 pt-2">
                {user?.role === "CUSTOMER" && (
                  <Link
                    href="/cuenta/pedidos"
                    className="rounded-lg border border-brand-magenta px-5 py-3 text-sm font-semibold text-brand-magenta"
                  >
                    Ver seguimiento
                  </Link>
                )}
                <Link
                  href="/productos"
                  className="rounded-lg border px-5 py-3 text-sm font-semibold"
                >
                  Seguir comprando
                </Link>
              </div>
            </div>

            {form.entrega === "sucursal" ? (
              <BranchesMap
                branches={mapBranches}
                selectedId={form.sucursal}
                onSelect={(id) => setForm({ ...form, sucursal: id })}
                height="420px"
              />
            ) : (
              <div className="flex min-h-[420px] items-center justify-center rounded-xl border bg-gray-50 p-6 text-center text-sm text-gray-500">
                Al elegir envio a domicilio, el proveedor preparara el envio con
                la direccion que guardes.
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Finalizar compra"
        breadcrumb={[
          { label: "Carrito", href: "/carrito" },
          { label: "Checkout" },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {error && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="mb-8 flex gap-2">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-2 flex-1 rounded-full ${
                s <= step ? "bg-brand-magenta" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
        <p className="mb-6 text-sm text-gray-500">
          Paso {step} de 2: {step === 1 ? "Datos" : "Pago"}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <input
                required
                placeholder="Nombre completo"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
              />
              <input
                required
                type="email"
                placeholder="Correo electronico"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
              />
              <input
                required
                placeholder="Telefono"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
              />
            </>
          )}

          {step === 2 && (
            <>
              <div className="rounded-lg bg-gray-50 p-4 text-sm">
                <p>
                  <strong>Total a pagar:</strong> {formatPrice(total)}
                </p>
                <p className="text-gray-500">{items.length} productos</p>
                <p className="mt-2 text-xs text-gray-500">
                  Despues de pagar podras elegir el metodo de entrega.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: "tarjeta",
                    title: "Tarjeta",
                    text: "Credito o debito",
                    icon: CreditCard,
                  },
                  {
                    id: "spei",
                    title: "Transferencia SPEI",
                    text: "Referencia bancaria",
                    icon: Landmark,
                  },
                  { id: "oxxo", title: "OXXO", text: "Pago en efectivo", icon: Store },
                  {
                    id: "contra_entrega",
                    title: "Contra entrega",
                    text: "Pago al recibir",
                    icon: Banknote,
                  },
                ].map((p) => {
                  const Icon = p.icon;
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm transition-colors ${
                        form.pago === p.id
                          ? "border-brand-magenta bg-pink-50"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={form.pago === p.id}
                        onChange={() => setForm({ ...form, pago: p.id })}
                      />
                      <Icon className="h-5 w-5 text-brand-magenta" />
                      <span>
                        <span className="block font-semibold text-gray-900">
                          {p.title}
                        </span>
                        <span className="block text-xs text-gray-500">
                          {p.text}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="rounded-lg border border-brand-gold/30 bg-brand-gold/10 px-4 py-3 text-sm text-gray-700">
                <p className="font-semibold text-brand-navy">
                  {paymentHelp[form.pago].title}
                </p>
                <p className="mt-1">{paymentHelp[form.pago].text}</p>
              </div>
              {form.pago === "tarjeta" && (
                <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Nombre en la tarjeta"
                    value={form.cardName}
                    onChange={(e) =>
                      setForm({ ...form, cardName: e.target.value })
                    }
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900 sm:col-span-2"
                  />
                  <input
                    required
                    inputMode="numeric"
                    placeholder="Numero de tarjeta"
                    value={form.cardNumber}
                    onChange={(e) =>
                      setForm({ ...form, cardNumber: e.target.value })
                    }
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900 sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="MM/AA"
                    value={form.cardExpiry}
                    onChange={(e) =>
                      setForm({ ...form, cardExpiry: e.target.value })
                    }
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                  />
                  <input
                    required
                    inputMode="numeric"
                    placeholder="CVV"
                    value={form.cardCvv}
                    onChange={(e) => setForm({ ...form, cardCvv: e.target.value })}
                    className="w-full rounded-lg border px-4 py-3 text-sm text-gray-900"
                  />
                  <p className="text-xs text-gray-500 sm:col-span-2">
                    Pago simulado para el MVP; no se procesan cargos reales.
                  </p>
                </div>
              )}
            </>
          )}

          <div className="flex gap-3 pt-4">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="rounded-lg border px-6 py-3 text-sm font-medium"
              >
                Atras
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-lg bg-brand-magenta py-3 text-sm font-semibold text-white hover:bg-brand-magenta-dark disabled:opacity-60"
            >
              {submitting
                ? "Procesando..."
                : step === 2
                  ? `Pagar ${formatPrice(total)}`
                  : "Continuar"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
