import { MapPin, Package, ShieldCheck, Smile, Users } from "lucide-react";

const stats = [
  { icon: Package, value: "+25,000", label: "Productos disponibles" },
  { icon: ShieldCheck, value: "100%", label: "Pago protegido" },
  { icon: Users, value: "+8,000", label: "Clientes satisfechos" },
  { icon: MapPin, value: "32", label: "Estados con envio" },
  { icon: Smile, value: "+98%", label: "Satisfaccion" },
];

export function StatsBar() {
  return (
    <section className="bg-brand-navy text-white">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-5">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <Icon className="h-6 w-6 text-white/60" />
              <p className="text-2xl font-bold md:text-3xl">{value}</p>
              <p className="text-xs text-white/70">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
