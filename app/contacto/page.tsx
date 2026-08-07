import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { fetchSiteContent } from "@/lib/site-content-server";
import { Mail, Phone } from "lucide-react";

export default async function ContactoPage() {
  const content = await fetchSiteContent("contacto");

  return (
    <>
      <PageHeader
        title={content.title}
        subtitle={content.subtitle}
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
      />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-xl border p-6">
            <h2 className="mb-4 font-bold text-brand-navy">{content.heading}</h2>
            <ul className="space-y-4 text-sm text-gray-700">
              <li className="flex gap-3">
                <Phone className="h-5 w-5 text-brand-magenta" />
                {content.body}
              </li>
              {content.secondaryBody && (
                <li className="flex gap-3">
                  <Mail className="h-5 w-5 text-brand-magenta" />
                  {content.secondaryBody}
                </li>
              )}
            </ul>
          </div>
          {content.ctaLabel && (
            <p className="text-sm text-gray-500">{content.ctaLabel}</p>
          )}
        </div>

        <ContactForm />
      </div>
    </>
  );
}
