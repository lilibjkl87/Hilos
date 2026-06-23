import { Category } from "@/lib/types";

export const categories: Category[] = [
  {
    id: "hilos",
    name: "Hilos",
    slug: "hilos",
    description: "Hilos de poliéster, algodón, nylon y especialidades para confección e industrial.",
    image: "/images/categorias/hilos.png",
    productCount: 48,
  },
  {
    id: "carretes",
    name: "Carretes y bobinas",
    slug: "carretes-y-bobinas",
    description: "Carretes metálicos, plásticos y bobinas para máquinas industriales.",
    image: "/images/categorias/carretes-y-bobinas.png",
    productCount: 22,
  },
  {
    id: "agujas",
    name: "Agujas",
    slug: "agujas",
    description: "Agujas universales, para cuero, bordado y máquinas overlock.",
    image: "/images/categorias/agujas.png",
    productCount: 35,
  },
  {
    id: "accesorios",
    name: "Accesorios de costura",
    slug: "accesorios-de-costura",
    description: "Cintas métricas, alfileres, dedales, marcadores y más.",
    image: "/images/categorias/accesorios-de-costura.png",
    productCount: 56,
  },
  {
    id: "cierres",
    name: "Cierres y deslizadores",
    slug: "cierres-y-deslizadores",
    description: "Cierres nylon, metálicos y deslizadores de repuesto.",
    image: "/images/categorias/cierres-y-deslizadores.png",
    productCount: 41,
  },
  {
    id: "cintas",
    name: "Cintas y elásticos",
    slug: "cintas-y-elasticos",
    description: "Cintas decorativas, bias, elásticos y velcro.",
    image: "/images/categorias/cintas-y-elasticos.png",
    productCount: 38,
  },
  {
    id: "herramientas",
    name: "Herramientas",
    slug: "herramientas",
    description: "Tijeras, cortadores, pinzas y herramientas de taller.",
    image: "/images/categorias/herramientas.png",
    productCount: 29,
  },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
