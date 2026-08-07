import Image from "next/image";
import Link from "next/link";
import { heroImage } from "@/lib/images";
import { defaultSiteContent, type SiteContent } from "@/lib/site-content";
import type { Category } from "@/lib/types";
import { Package, Shield, Truck, WalletCards } from "lucide-react";

type HeroProps = {
  categories: Category[];
  content?: SiteContent;
};

export function Hero({ categories, content = defaultSiteContent.home }: HeroProps) {
  return (
    <section className="bg-white text-brand-navy">
      <div className="mx-auto max-w-7xl px-4 py-10 lg:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="order-2 lg:order-1">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-magenta">
              {content.subtitle}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight md:text-4xl lg:text-5xl">
              {content.title}{" "}
              <span className="text-brand-magenta">{content.heading}</span>
            </h1>
            <p className="mt-4 text-lg text-brand-purple">
              {content.body}
            </p>

            <form
              action="/productos"
              className="mt-8 flex flex-col overflow-hidden rounded-xl border border-brand-magenta/30 bg-white shadow-sm sm:flex-row"
            >
              <select
                name="categoria"
                className="border-b border-brand-magenta/20 bg-brand-magenta-soft px-4 py-3 text-sm text-brand-navy focus:outline-none sm:w-48 sm:border-b-0 sm:border-r"
                defaultValue=""
              >
                <option value="" className="text-gray-900">
                  Todas las categorias
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug} className="text-gray-900">
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="search"
                name="q"
                placeholder="Que producto buscas?"
                className="flex-1 bg-transparent px-4 py-3 text-sm text-brand-navy placeholder:text-brand-purple/60 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-brand-magenta px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-dark"
              >
                Buscar
              </button>
            </form>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { icon: Package, label: "Catalogo amplio" },
                { icon: Shield, label: "Pago protegido" },
                { icon: Truck, label: "Envio nacional" },
                { icon: WalletCards, label: "Metodos de pago" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-2 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-magenta/30 bg-brand-magenta/20 text-brand-magenta">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium text-brand-navy/70">{label}</span>
                </div>
              ))}
            </div>

            <Link
              href="/productos"
              className="mt-8 inline-flex rounded-lg bg-brand-magenta px-6 py-3 text-sm font-semibold text-white ring-1 ring-brand-gold/30 transition-colors hover:bg-brand-magenta-dark"
            >
              {content.ctaLabel ?? "Explorar catalogo"}
            </Link>
          </div>

          <div className="order-1 mx-auto flex w-full max-w-lg flex-col items-center gap-4 lg:order-2">
            <div className="relative aspect-square w-full overflow-hidden bg-white">
              <Image
                src={heroImage}
                alt="hilo-connect"
                fill
                className="bg-white object-contain p-2"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
