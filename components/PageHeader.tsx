import Link from "next/link";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumb?: { label: string; href?: string }[];
}

export function PageHeader({ title, subtitle, breadcrumb }: PageHeaderProps) {
  return (
    <div className="bg-gradient-to-r from-brand-magenta/10 to-brand-magenta-soft border-b border-brand-magenta/10">
      <div className="mx-auto max-w-7xl px-4 py-10">
        {breadcrumb && (
          <nav className="text-sm text-gray-500 mb-3 flex flex-wrap gap-1">
            {breadcrumb.map((item, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <span>/</span>}
                {item.href ? (
                  <Link href={item.href} className="hover:text-brand-magenta">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-gray-800">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-3xl md:text-4xl font-bold text-brand-navy">{title}</h1>
        {subtitle && <p className="mt-2 text-gray-600 max-w-2xl">{subtitle}</p>}
      </div>
    </div>
  );
}
