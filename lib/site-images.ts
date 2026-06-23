import { imageUrl } from "@/lib/images";

/**
 * Rutas locales cuando existan en public/images/.
 * Mientras no haya archivo, se usa Picsum como respaldo.
 */
export const LOCAL_ABOUT = "/images/nosotros/nosotros.png";

const LOCAL_BLOG: Record<string, string> = {
  "como-elegir-hilo-poliester": "/images/blog/como-elegir-hilo-poliester.png",
  "mantenimiento-maquina-costura": "/images/blog/mantenimiento-maquina-costura.png",
  "tendencias-hilos-2026": "/images/blog/tendencias-hilos-2026.png",
  "guia-cierres-deslizadores": "/images/blog/guia-cierres-deslizadores.png",
  "retiro-sucursal-ventajas": "/images/blog/retiro-sucursal-ventajas.png",
  "iniciar-taller-confeccion": "/images/blog/iniciar-taller-confeccion.png",
};

/** Imágenes locales ya subidas en public/images/ */
const LOCAL_ABOUT_READY = true;
const LOCAL_BLOG_READY = new Set<string>([
  "como-elegir-hilo-poliester",
  "mantenimiento-maquina-costura",
  "tendencias-hilos-2026",
  "guia-cierres-deslizadores",
  "retiro-sucursal-ventajas",
  "iniciar-taller-confeccion",
]);

export function getAboutImage(): string {
  return LOCAL_ABOUT_READY ? LOCAL_ABOUT : imageUrl("nosotros-taller", 1200, 675);
}

export function getBlogImage(slug: string, fallbackSeed: string): string {
  if (LOCAL_BLOG_READY.has(slug) && LOCAL_BLOG[slug]) {
    return LOCAL_BLOG[slug];
  }
  return imageUrl(fallbackSeed, 800, 450);
}
