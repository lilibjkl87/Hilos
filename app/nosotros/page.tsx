import Image from "next/image";
import { PageHeader } from "@/components/PageHeader";
import { getAboutImage } from "@/lib/site-images";
import { Award, Heart, Target, Users } from "lucide-react";

const values = [
  {
    icon: Target,
    title: "Mision",
    text: "Facilitar el acceso a insumos textiles de calidad para talleres, disenadores y empresas en todo Mexico.",
  },
  {
    icon: Heart,
    title: "Valores",
    text: "Honestidad, servicio cercano y compromiso con la industria textil mexicana.",
  },
  {
    icon: Users,
    title: "Equipo",
    text: "Colaboradores especializados en asesoria tecnica, ventas y soporte.",
  },
  {
    icon: Award,
    title: "Trayectoria",
    text: "Mas de 15 anos sirviendo a la industria de la confeccion y la moda.",
  },
];

export default function NosotrosPage() {
  return (
    <>
      <PageHeader
        title="Nosotros"
        subtitle="Tu aliado en insumos textiles desde 2010"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Nosotros" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-brand-navy">
              hilo-connect: conectamos tu produccion textil
            </h2>
            <p className="mt-4 leading-relaxed text-gray-600">
              Nacimos con la vision de centralizar el abasto de insumos textiles
              para talleres y empresas. Hoy operamos una tienda en linea con un
              catalogo amplio, pagos seguros y seguimiento de pedidos.
            </p>
            <p className="mt-4 leading-relaxed text-gray-600">
              Trabajamos con marcas nacionales e internacionales en hilos, telas,
              herramientas y accesorios. Nuestro equipo tecnico te ayuda a elegir
              el producto correcto para cada aplicacion.
            </p>
          </div>
          <div className="relative aspect-video overflow-hidden rounded-2xl shadow-lg">
            <Image
              src={getAboutImage()}
              alt="Equipo hilo-connect"
              fill
              className="object-cover"
            />
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border p-6 text-center transition-shadow hover:shadow-md"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-magenta-soft text-brand-magenta">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-bold text-brand-navy">{title}</h3>
              <p className="mt-2 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>

        <section className="mt-16 rounded-2xl bg-brand-magenta-soft p-8 text-center md:p-12">
          <h2 className="text-2xl font-bold text-brand-navy">
            Certificaciones y compromisos
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
            Cumplimos normas de comercio electronico, facturacion electronica y
            politicas de devolucion transparentes.
          </p>
        </section>
      </div>
    </>
  );
}
