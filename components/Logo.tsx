import Image from "next/image";
import Link from "next/link";
import { logoImage } from "@/lib/images";

export function Logo({
  compact = false,
  variant = "default",
}: {
  compact?: boolean;
  variant?: "default" | "light";
}) {
  const titleClass =
    variant === "light"
      ? "text-white group-hover:text-brand-gold"
      : "text-brand-navy group-hover:text-brand-magenta";
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-brand-gold/50 group-hover:ring-brand-magenta transition-shadow">
        <Image
          src={logoImage}
          alt="hilo-connect"
          fill
          className="object-contain object-center"
          sizes="48px"
        />
      </div>
      {!compact && (
        <div>
          <span
            className={`text-xl font-bold transition-colors ${titleClass}`}
          >
            hilo-connect
          </span>
          <p
            className={`text-[10px] leading-none hidden sm:block uppercase tracking-wide ${
              variant === "light" ? "text-white/70" : "text-brand-charcoal/70"
            }`}
          >
            Teje el futuro
          </p>
        </div>
      )}
    </Link>
  );
}
