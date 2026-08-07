export type SiteContentKey = "home" | "nosotros" | "blog" | "contacto";

export type SiteContent = {
  key: SiteContentKey;
  label: string;
  title: string;
  subtitle: string;
  heading: string;
  body: string;
  secondaryBody?: string | null;
  ctaLabel?: string | null;
};

export const defaultSiteContent: Record<SiteContentKey, SiteContent> = {
  home: {
    key: "home",
    label: "Inicio",
    title: "Todo lo que necesitas para tu",
    subtitle: "Conectamos tu produccion",
    heading: "produccion textil",
    body: "Hilos, herramientas y accesorios con pago seguro y envio a todo Mexico.",
    ctaLabel: "Explorar catalogo",
  },
  nosotros: {
    key: "nosotros",
    label: "Nosotros",
    title: "Nosotros",
    subtitle: "Tu aliado en insumos textiles desde 2010",
    heading: "hilo-connect: conectamos tu produccion textil",
    body:
      "Nacimos con la vision de centralizar el abasto de insumos textiles para talleres y empresas. Hoy operamos una tienda en linea con un catalogo amplio, pagos seguros y seguimiento de pedidos.",
    secondaryBody:
      "Trabajamos con marcas nacionales e internacionales en hilos, telas, herramientas y accesorios. Nuestro equipo tecnico te ayuda a elegir el producto correcto para cada aplicacion.",
  },
  blog: {
    key: "blog",
    label: "Blog",
    title: "Blog",
    subtitle: "Guias, tendencias y consejos para tu taller textil",
    heading: "Contenido para comprar y producir mejor",
    body:
      "Consulta recomendaciones, tendencias y guias practicas para elegir insumos textiles con mayor seguridad.",
  },
  contacto: {
    key: "contacto",
    label: "Contacto",
    title: "Contacto",
    subtitle: "Estamos para ayudarte con pedidos, productos y soporte",
    heading: "Atencion al cliente",
    body: "800 123 4567",
    secondaryBody: "ventas@hilo-connect.mx - soporte@hilo-connect.mx",
    ctaLabel: "Horario de atencion: Lun-Vie 8:00-20:00, Sab 9:00-14:00",
  },
};

export const siteContentList = Object.values(defaultSiteContent);
