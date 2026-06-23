import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

const faqs = [
  {
    q: "Cuanto tarda el envio?",
    a: "Los envios estandar tardan de 24 a 72 horas habiles segun tu ubicacion.",
  },
  {
    q: "Cual es el monto minimo para envio gratis?",
    a: "Envio gratis en compras mayores a $999 MXN en zonas participantes.",
  },
  {
    q: "Cuando elijo como recibir mi pedido?",
    a: "Despues de confirmar el pago, el sistema muestra las opciones de entrega disponibles para tu pedido.",
  },
  {
    q: "Como funcionan las devoluciones?",
    a: "Tienes 15 dias para devolver productos sin abrir, en empaque original.",
  },
  {
    q: "Facturan?",
    a: "Si, emitimos factura electronica CFDI. Indica tus datos fiscales al finalizar tu compra.",
  },
  {
    q: "Tienen mayoreo?",
    a: "Si, escribenos a ventas@hilo-connect.mx para recibir atencion de mayoreo.",
  },
];

export default function AyudaPage() {
  return (
    <>
      <PageHeader
        title="Centro de ayuda"
        subtitle="Preguntas frecuentes, envios y politicas"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Ayuda" }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-12 grid gap-4 sm:grid-cols-2">
          {[
            { href: "/productos", label: "Catalogo" },
            { href: "/contacto", label: "Contacto" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-xl border p-4 text-center font-semibold text-brand-magenta hover:bg-brand-magenta-soft"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <h2 className="mb-6 text-xl font-bold text-brand-navy">
          Preguntas frecuentes
        </h2>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <details key={faq.q} className="group rounded-xl border bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold text-gray-900">
                {faq.q}
                <span className="text-brand-magenta transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="px-5 pb-4 text-sm text-gray-600">{faq.a}</p>
            </details>
          ))}
        </div>

        <section id="privacidad" className="mt-16">
          <h2 className="text-lg font-bold text-brand-navy">Aviso de privacidad</h2>
          <p className="mt-2 text-sm text-gray-600">
            hilo-connect protege tus datos personales. Usamos tu informacion para
            procesar pedidos, facturacion y comunicacion relacionada con tu compra.
          </p>
        </section>

        <section id="terminos" className="mt-8">
          <h2 className="text-lg font-bold text-brand-navy">Terminos y condiciones</h2>
          <p className="mt-2 text-sm text-gray-600">
            Al comprar aceptas nuestros terminos de venta, politicas de envio y
            devolucion. Los precios pueden cambiar sin previo aviso.
          </p>
        </section>
      </div>
    </>
  );
}
