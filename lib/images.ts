/**
 * Imágenes vía Picsum (estables por seed).
 * Las URLs de Unsplash anteriores devolvían 404.
 */
export function imageUrl(seed: string, width = 500, height = 500): string {
  const safe = encodeURIComponent(seed.replace(/\s+/g, "-").toLowerCase());
  return `https://picsum.photos/seed/hiloconecta-${safe}/${width}/${height}`;
}

/** Imagen hero oficial hilo-connect */
export const logoImage = "/images/logo_hilo.jpeg";
export const heroImage = logoImage;
export const mapImage = imageUrl("mapa-mexico", 600, 400);
