"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, Heart, Minus, Plus, ShoppingCart, Truck } from "lucide-react";
import { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useAuth } from "@/context/AuthContext";
import { ProductCard } from "./ProductCard";

export function ProductDetail({
  product,
  relatedProducts = [],
}: {
  product: Product;
  relatedProducts?: Product[];
}) {
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const { addItem } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { user } = useAuth();
  const related = relatedProducts;

  useEffect(() => {
    if (user?.role === "ADMIN") {
      router.replace(`/admin?section=catalogo&product=${encodeURIComponent(product.slug)}`);
    }
  }, [product.slug, router, user]);

  function buyNow() {
    addItem(product, qty);
    router.push(user ? "/checkout" : "/cuenta?redirect=/checkout");
  }

  if (user?.role === "ADMIN") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-gray-500">
        Abriendo editor del producto...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl border bg-gray-50">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover"
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>

        <div>
          <p className="text-sm font-medium text-brand-magenta">SKU: {product.sku}</p>
          <h1 className="mt-2 text-3xl font-bold text-brand-navy">{product.name}</h1>
          <p className="mt-2 text-gray-600">{product.shortDescription}</p>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-brand-navy">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-lg text-gray-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            {product.description}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {Object.entries(product.specs).map(([key, val]) => (
              <div key={key} className="rounded-lg bg-gray-50 px-3 py-2">
                <dt className="text-xs text-gray-500">{key}</dt>
                <dd className="font-medium">{val}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex items-center gap-2 text-sm text-green-700">
            <Truck className="h-4 w-4" />
            {product.inStock
              ? "En stock - envio en 24 a 72 h"
              : "Agotado temporalmente"}
          </div>

          <div className="mt-8 flex flex-wrap items-start gap-4">
            <div className="flex items-center rounded-lg border">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="p-3 hover:bg-gray-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty(qty + 1)}
                className="p-3 hover:bg-gray-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-w-64 flex-col gap-2">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => addItem(product, qty)}
                className="flex items-center justify-center gap-2 rounded-lg bg-brand-magenta px-6 py-3 font-semibold text-white hover:bg-brand-magenta-dark disabled:opacity-40"
              >
                <ShoppingCart className="h-5 w-5" />
                Agregar al carrito
              </button>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={buyNow}
                className="flex items-center justify-center gap-2 rounded-lg border border-brand-magenta px-6 py-3 font-semibold text-brand-magenta hover:bg-pink-50 disabled:opacity-40"
              >
                <CreditCard className="h-5 w-5" />
                Comprar ahora
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleFavorite(product)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium ${
                isFavorite(product.id)
                  ? "border-red-200 bg-red-50 text-red-500"
                  : "border-gray-200 text-gray-600"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isFavorite(product.id) ? "fill-current" : ""}`}
              />
              Favoritos
            </button>
          </div>

          <p className="mt-6 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Las opciones de entrega se muestran despues de confirmar el pago.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-xl font-bold text-brand-navy">
            Productos relacionados
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
