"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";

export default function CarritoPage() {
  const { items, updateQuantity, removeItem, subtotal, itemCount } = useCart();
  const shipping = subtotal >= 999 ? 0 : 99;
  const total = subtotal + (items.length > 0 ? shipping : 0);

  return (
    <>
      <PageHeader
        title="Carrito de compras"
        subtitle={`${itemCount} artículo${itemCount !== 1 ? "s" : ""} en tu carrito`}
        breadcrumb={[
          { label: "Inicio", href: "/" },
          { label: "Carrito" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        {items.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">Tu carrito está vacío</p>
            <Link
              href="/productos"
              className="mt-4 inline-block rounded-lg bg-brand-magenta px-6 py-3 text-white font-semibold hover:bg-brand-magenta-dark"
            >
              Explorar productos
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {items.map(({ product, quantity }) => (
                <article
                  key={product.id}
                  className="flex gap-4 rounded-xl border bg-white p-4 shadow-sm"
                >
                  <div className="relative h-24 w-24 shrink-0 rounded-lg overflow-hidden bg-gray-50">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/productos/${product.slug}`}
                      className="font-semibold text-gray-900 hover:text-brand-magenta line-clamp-2"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {product.shortDescription}
                    </p>
                    <p className="mt-2 font-bold text-brand-navy">
                      {formatPrice(product.price)}
                    </p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex items-center rounded border">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity - 1)
                          }
                          className="p-2 hover:bg-gray-50"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-sm">{quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(product.id, quantity + 1)
                          }
                          className="p-2 hover:bg-gray-50"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="font-bold text-brand-navy shrink-0">
                    {formatPrice(product.price * quantity)}
                  </p>
                </article>
              ))}
            </div>

            <aside className="rounded-xl border bg-gray-50 p-6 h-fit sticky top-24">
              <h2 className="font-bold text-lg text-brand-navy">Resumen</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-600">Subtotal</dt>
                  <dd className="font-medium">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Envío</dt>
                  <dd className="font-medium">
                    {shipping === 0 ? "Gratis" : formatPrice(shipping)}
                  </dd>
                </div>
                {subtotal < 999 && (
                  <p className="text-xs text-brand-magenta">
                    Agrega {formatPrice(999 - subtotal)} más para envío gratis
                  </p>
                )}
                <div className="flex justify-between border-t pt-2 text-base font-bold">
                  <dt>Total</dt>
                  <dd className="text-brand-navy">{formatPrice(total)}</dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                className="mt-6 block w-full text-center rounded-lg bg-brand-magenta py-3 font-semibold text-white hover:bg-brand-magenta-dark"
              >
                Proceder al pago
              </Link>
              <Link
                href="/productos"
                className="mt-3 block text-center text-sm text-brand-magenta hover:underline"
              >
                Seguir comprando
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
