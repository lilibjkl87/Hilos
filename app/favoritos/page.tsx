"use client";

import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { useFavorites } from "@/context/FavoritesContext";

export default function FavoritosPage() {
  const { favorites } = useFavorites();

  return (
    <>
      <PageHeader
        title="Favoritos"
        subtitle={`${favorites.length} producto${favorites.length !== 1 ? "s" : ""} guardado${favorites.length !== 1 ? "s" : ""}`}
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Favoritos" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        {favorites.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500">Aún no tienes favoritos.</p>
            <Link
              href="/productos"
              className="mt-4 inline-block text-brand-magenta font-semibold hover:underline"
            >
              Explorar productos →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {favorites.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
