"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, Heart, ShoppingCart } from "lucide-react";
import { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useAuth } from "@/context/AuthContext";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { user } = useAuth();
  const fav = isFavorite(product.id);
  const isAdmin = user?.role === "ADMIN";
  const productHref = isAdmin
    ? `/admin?section=catalogo&product=${encodeURIComponent(product.slug)}`
    : `/productos/${product.slug}`;

  return (
    <article className="group flex flex-col rounded-xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <Link href={productHref} className="relative aspect-square bg-gray-50 overflow-hidden">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 768px) 50vw, 25vw"
        />
        {product.originalPrice && (
          <span className="absolute top-2 left-2 rounded bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
            Oferta
          </span>
        )}
        {!product.inStock && (
          <span className="absolute top-2 right-2 rounded bg-gray-800 px-2 py-0.5 text-xs text-white">
            Agotado
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(product);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded-full bg-white shadow ${fav ? "text-red-500" : "text-gray-400"}`}
          aria-label="Favorito"
        >
          <Heart className={`h-4 w-4 ${fav ? "fill-current" : ""}`} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={productHref}>
          <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 hover:text-brand-magenta">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-gray-500">{product.shortDescription}</p>
        <div className="mt-auto pt-3 flex items-center justify-between">
          <div>
            <p className="font-bold text-brand-navy">{formatPrice(product.price)}</p>
            {product.originalPrice && (
              <p className="text-xs text-gray-400 line-through">
                {formatPrice(product.originalPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={!product.inStock && !isAdmin}
            onClick={() => {
              if (isAdmin) {
                router.push(productHref);
                return;
              }
              addItem(product);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-magenta text-white hover:bg-brand-magenta-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label={isAdmin ? "Editar producto" : "Agregar al carrito"}
          >
            {isAdmin ? <Edit3 className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
