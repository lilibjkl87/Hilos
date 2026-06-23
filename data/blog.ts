import { BlogPost } from "@/lib/types";
import { getBlogImage } from "@/lib/site-images";

export const blogPosts: BlogPost[] = [
  {
    id: "1",
    slug: "como-elegir-hilo-poliester",
    title: "Cómo elegir el hilo de poliéster ideal para tu proyecto",
    excerpt:
      "Guía práctica para seleccionar título, color y tipo de hilo según tela y máquina.",
    content: `Elegir el hilo correcto puede marcar la diferencia en la calidad de tus prendas. Para telas ligeras, un hilo 40/2 es el estándar industrial. Para overlock, considera sets de 3,000 m en colores coordinados.

**Factores clave:** compatibilidad con la aguja, resistencia a la tensión y estabilidad del color al lavado. En hilo-connect contamos con asesores en cada sucursal para ayudarte a elegir.`,
    author: "María González",
    date: "2026-04-15",
    category: "Guías",
    image: getBlogImage("como-elegir-hilo-poliester", "blog-hilo-poliester"),
    readTime: "5 min",
  },
  {
    id: "2",
    slug: "mantenimiento-maquina-costura",
    title: "Mantenimiento básico de tu máquina de coser",
    excerpt:
      "Limpieza, lubricación y cambio de agujas: rutina que prolonga la vida de tu equipo.",
    content: `Un mantenimiento regular evita fallas costosas. Limpia el área del garfio cada semana, cambia la aguja cada 8 horas de uso y usa aceite específico para máquinas.

Visita nuestra sección de herramientas y accesorios para kits de mantenimiento.`,
    author: "Carlos Ruiz",
    date: "2026-03-28",
    category: "Taller",
    image: getBlogImage("mantenimiento-maquina-costura", "blog-mantenimiento"),
    readTime: "7 min",
  },
  {
    id: "3",
    slug: "tendencias-hilos-2026",
    title: "Tendencias en hilos e insumos para 2026",
    excerpt:
      "Colores coordinados, hilos técnicos y kits para taller dominan la temporada.",
    content: `Este año destacan los hilos de alto tenacidad para uniformes, sets de colores para colecciones capsule y accesorios de costura con acabados premium.

Explora nuestro catálogo de hilos, agujas y herramientas en hilo-connect.`,
    author: "Ana Martínez",
    date: "2026-03-10",
    category: "Tendencias",
    image: getBlogImage("tendencias-hilos-2026", "blog-tendencias-hilos"),
    readTime: "4 min",
  },
  {
    id: "4",
    slug: "guia-cierres-deslizadores",
    title: "Guía de cierres y deslizadores: tipos y usos",
    excerpt:
      "Nylon, metal, invisible: aprende cuál usar en cada prenda.",
    content: `Los cierres nylon #5 son los más versátiles. Para moda premium, el metal dorado o plateado aporta acabado superior. Siempre verifica la longitud exacta antes de comprar.

En sucursal podemos cortar cierres a medida.`,
    author: "Luis Hernández",
    date: "2026-02-20",
    category: "Guías",
    image: getBlogImage("guia-cierres-deslizadores", "blog-cierres"),
    readTime: "6 min",
  },
  {
    id: "5",
    slug: "retiro-sucursal-ventajas",
    title: "5 ventajas de retirar tu pedido en sucursal",
    excerpt:
      "Ahorra en envío, revisa tu pedido y recibe asesoría personalizada.",
    content: `Retirar en tienda te permite verificar colores y texturas, consultar con expertos y llevarte tu pedido el mismo día. Tenemos 12 sucursales en la República Mexicana.`,
    author: "Equipo hilo-connect",
    date: "2026-02-05",
    category: "Tienda",
    image: getBlogImage("retiro-sucursal-ventajas", "blog-sucursal"),
    readTime: "3 min",
  },
  {
    id: "6",
    slug: "iniciar-taller-confeccion",
    title: "Cómo iniciar tu taller de confección desde cero",
    excerpt:
      "Lista de insumos esenciales y presupuesto estimado para emprendedores.",
    content: `Comienza con hilos básicos, agujas surtidas, tijeras profesionales y telas de algodón. Un kit de costura básico puede ser tu mejor inversión inicial.

Contáctanos para planes de mayoreo en sucursales seleccionadas.`,
    author: "Patricia Soto",
    date: "2026-01-18",
    category: "Emprendimiento",
    image: getBlogImage("iniciar-taller-confeccion", "blog-taller"),
    readTime: "8 min",
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}
