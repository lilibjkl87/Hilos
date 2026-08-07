"use client";

import { useState } from "react";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  return (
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
  );
}
