import Link from "next/link";
import { Headphones, Package, Sparkles, Truck } from "lucide-react";

const benefits = [
  {
    icon: Package,
    title: "Variedad de productos",
    desc: "Miles de referencias en hilos, telas, herramientas y accesorios.",
  },
  {
    icon: Sparkles,
    title: "Servicio confiable",
    desc: "Asesoria especializada por los canales de atencion.",
  },
  {
    icon: Truck,
    title: "Envio rapido",
    desc: "Entregas a todo Mexico con seguimiento del pedido.",
  },
  {
    icon: Headphones,
    title: "Atencion personalizada",
    desc: "Equipo experto listo para ayudarte con tu compra.",
  },
];

export function WhyBuy() {
  return (
    <aside className="rounded-xl border border-brand-magenta/20 bg-brand-magenta-soft/50 p-6">
      <h2 className="text-lg font-bold text-brand-navy">
        Por que comprar en hilo-connect?
      </h2>
      <ul className="mt-4 space-y-4">
        {benefits.map(({ icon: Icon, title, desc }) => (
          <li key={title} className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-magenta text-white">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">{title}</p>
              <p className="mt-0.5 text-xs text-gray-600">{desc}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link
        href="/productos"
        className="mt-6 block rounded-lg border-2 border-brand-magenta px-4 py-2 text-center text-sm font-semibold text-brand-magenta transition-colors hover:bg-brand-magenta hover:text-white"
      >
        Ver productos
      </Link>
    </aside>
  );
}
