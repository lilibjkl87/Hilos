import Image from "next/image";
import Link from "next/link";
import { Category } from "@/lib/types";

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      href={`/productos/categoria/${category.slug}`}
      className="group flex flex-col items-center rounded-xl border border-gray-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-brand-magenta/30 transition-all"
    >
      <div className="relative h-24 w-full rounded-lg overflow-hidden bg-gray-50 mb-3">
        <Image
          src={category.image}
          alt={category.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform"
          sizes="150px"
        />
      </div>
      <h3 className="font-semibold text-gray-900 text-sm text-center">{category.name}</h3>
      <p className="mt-1 text-xs text-brand-magenta group-hover:underline">
        Ver productos →
      </p>
    </Link>
  );
}
