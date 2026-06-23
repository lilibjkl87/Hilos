import { Package, Shield, Store, Truck } from "lucide-react";

const items = [
  { icon: Package, title: "Miles de productos", desc: "Catálogo textil completo" },
  { icon: Shield, title: "Mejores precios", desc: "Ofertas y mayoreo" },
  { icon: Truck, title: "Envíos a todo México", desc: "Entrega 24–72 horas" },
  { icon: Store, title: "Compra segura", desc: "Pagos protegidos" },
];

export function TrustBar() {
  return (
    <section className="border-y bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-magenta-soft text-brand-magenta">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">{title}</p>
              <p className="text-xs text-gray-500">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
