import Link from "next/link";
import { Headphones, ShieldCheck, Truck } from "lucide-react";

export function TopBar() {
  return (
    <div className="bg-brand-charcoal text-white text-xs border-b border-brand-magenta/20">
      <div className="mx-auto max-w-7xl px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 md:gap-6">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5" />
            Envíos a todo México
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Compra segura
          </span>
          <span className="hidden sm:flex items-center gap-1.5">
            <Headphones className="h-3.5 w-3.5" />
            Soporte especializado
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/ayuda" className="hover:text-white transition-colors">
            Ayuda
          </Link>
        </div>
      </div>
    </div>
  );
}
