"use client";

import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Mail, Phone } from "lucide-react";

export default function ContactoPage() {
  const [sent, setSent] = useState(false);

  return (
    <>
      <PageHeader
        title="Contacto"
        subtitle="Estamos para ayudarte con pedidos, productos y soporte"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
      />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-xl border p-6">
            <h2 className="mb-4 font-bold text-brand-navy">Atencion al cliente</h2>
            <ul className="space-y-4 text-sm text-gray-700">
              <li className="flex gap-3">
                <Phone className="h-5 w-5 text-brand-magenta" />
                800 123 4567
              </li>
              <li className="flex gap-3">
                <Mail className="h-5 w-5 text-brand-magenta" />
                ventas@hilo-connect.mx - soporte@hilo-connect.mx
              </li>
            </ul>
          </div>
          <p className="text-sm text-gray-500">
            Horario de atencion: Lun-Vie 8:00-20:00, Sab 9:00-14:00
          </p>
        </div>

        <div className="rounded-xl border bg-gray-50 p-6">
          <p className="mb-4 rounded-md border bg-white px-3 py-2 text-xs text-gray-500">
            Formulario de demostracion (MVP): el mensaje no se envia por correo;
            solo simula el envio en pantalla.
          </p>
          {sent ? (
            <p className="py-8 text-center font-medium text-green-700">
              Mensaje enviado. Te responderemos en menos de 24 horas.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="space-y-4"
            >
              <h2 className="font-bold text-brand-navy">Envianos un mensaje</h2>
              <input
                required
                placeholder="Nombre"
                className="w-full rounded-lg border bg-white px-4 py-3 text-sm text-gray-900"
              />
              <input
                required
                type="email"
                placeholder="Correo"
                className="w-full rounded-lg border bg-white px-4 py-3 text-sm text-gray-900"
              />
              <select className="w-full rounded-lg border bg-white px-4 py-3 text-sm text-gray-900">
                <option>Consulta general</option>
                <option>Pedido en linea</option>
                <option>Mayoreo</option>
                <option>Devoluciones</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Mensaje"
                className="w-full rounded-lg border bg-white px-4 py-3 text-sm text-gray-900"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-brand-magenta py-3 font-semibold text-white hover:bg-brand-magenta-dark"
              >
                Enviar mensaje
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
