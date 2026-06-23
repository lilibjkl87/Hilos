"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { categories as staticCategories } from "@/data/categories";

type Cat = { id: string; name: string; slug: string };

export function HeaderCategoriesMenu({ onNavigate }: { onNavigate?: () => void }) {
  const [categories, setCategories] = useState<Cat[]>(
    staticCategories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))
  );

  useEffect(() => {
    apiFetch<Cat[]>("/catalog/categories")
      .then((rows) => {
        if (rows.length) setCategories(rows);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/productos/categoria/${cat.slug}`}
          className="block px-4 py-2 text-sm text-gray-700 hover:bg-brand-magenta-soft hover:text-brand-magenta"
          onClick={onNavigate}
        >
          {cat.name}
        </Link>
      ))}
      <Link
        href="/productos"
        className="block px-4 py-2 text-sm font-semibold text-brand-magenta border-t mt-1"
        onClick={onNavigate}
      >
        Ver todos los productos →
      </Link>
    </>
  );
}
