"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export default function RegistroProveedorPage() {
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accept, setAccept] = useState(false);

  const [form, setForm] = useState({
    commercialName: "",
    legalName: "",
    rfc: "",
    fiscalAddress: "",
    phone: "",
    email: "",
    password: "",
    paymentProofUrl: "",
  });

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      if (!accept) throw new Error("Debes aceptar términos y condiciones");
      await apiFetch("/auth/register-supplier", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          paymentProofUrl: form.paymentProofUrl || undefined,
          acceptedTermsVersion: "v1",
        }),
      });
      setOk(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Registro de proveedor"
        subtitle="Flujo de alta con aprobación por administrador (MVP)"
        breadcrumb={[{ label: "Inicio", href: "/" }, { label: "Proveedor" }, { label: "Registro" }]}
      />

      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Alta de proveedor</CardTitle>
            <CardDescription>
              Completa tu información, sube comprobante (simulado) y espera aprobación del administrador.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {ok ? (
              <div className="rounded-lg bg-green-50 p-4 text-green-800">
                Registro enviado. Tu cuenta quedará <strong>pendiente</strong> hasta ser aprobada.
                <div className="mt-3 flex gap-2">
                  <Button asChild>
                    <Link href="/cuenta">Ir a iniciar sesión</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/">Volver al inicio</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nombre comercial</Label>
                    <Input value={form.commercialName} onChange={(e) => setForm({ ...form, commercialName: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Razón social</Label>
                    <Input value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>RFC (obligatorio)</Label>
                    <Input value={form.rfc} onChange={(e) => setForm({ ...form, rfc: e.target.value })} placeholder="ABC010101AAA" />
                  </div>
                  <div className="space-y-2">
                    <Label>Teléfono</Label>
                    <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Correo</Label>
                    <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Contraseña</Label>
                    <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Dirección fiscal</Label>
                  <Input value={form.fiscalAddress} onChange={(e) => setForm({ ...form, fiscalAddress: e.target.value })} placeholder="Calle, número, ciudad, estado" />
                </div>

                <div className="space-y-2">
                  <Label>Comprobante de pago (URL simulada / Cloudinary)</Label>
                  <Input value={form.paymentProofUrl} onChange={(e) => setForm({ ...form, paymentProofUrl: e.target.value })} placeholder="https://..." />
                  <p className="text-xs text-gray-500">
                    Para el MVP escolar basta con pegar una URL o dejarlo vacío.
                  </p>
                </div>

                <div className="rounded-xl border bg-gray-50 p-4">
                  <p className="font-semibold text-brand-navy">Términos y condiciones (resumen)</p>
                  <ul className="mt-2 text-sm text-gray-600 list-disc pl-5 space-y-1">
                    <li>Uso responsable de la plataforma.</li>
                    <li>Comisión simulada por venta: 10%.</li>
                    <li>Suspensión por incumplimiento.</li>
                    <li>Protección de datos.</li>
                  </ul>
                  <label className="mt-4 flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                    Acepto términos y condiciones.
                  </label>
                </div>

                {error && (
                  <p className="text-sm text-red-600 rounded-md bg-red-50 px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button disabled={loading} onClick={submit}>
                    {loading ? "Enviando..." : "Enviar registro"}
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/cuenta">Ya tengo cuenta</Link>
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
