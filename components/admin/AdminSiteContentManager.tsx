"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import {
  defaultSiteContent,
  type SiteContent,
  type SiteContentKey,
} from "@/lib/site-content";

const editableKeys: SiteContentKey[] = ["home", "nosotros", "blog", "contacto"];

type FormState = Omit<SiteContent, "key" | "label">;

function toForm(content: SiteContent): FormState {
  return {
    title: content.title,
    subtitle: content.subtitle,
    heading: content.heading,
    body: content.body,
    secondaryBody: content.secondaryBody ?? "",
    ctaLabel: content.ctaLabel ?? "",
  };
}

export function AdminSiteContentManager({ token }: { token: string }) {
  const [activeKey, setActiveKey] = useState<SiteContentKey>("home");
  const [contents, setContents] = useState<Record<SiteContentKey, SiteContent>>(
    defaultSiteContent
  );
  const [form, setForm] = useState<FormState>(toForm(defaultSiteContent.home));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const rows = await apiFetch<SiteContent[]>("/admin/site-content", { token });
      const next = { ...defaultSiteContent };
      for (const row of rows) {
        if (editableKeys.includes(row.key)) next[row.key] = row;
      }
      setContents(next);
      setForm(toForm(next[activeKey]));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo cargar contenido");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectKey(key: SiteContentKey) {
    setActiveKey(key);
    setForm(toForm(contents[key]));
    setMessage(null);
    setError(null);
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const saved = await apiFetch<SiteContent>(`/admin/site-content/${activeKey}`, {
        method: "PUT",
        token,
        body: JSON.stringify(form),
      });
      const next = { ...contents, [activeKey]: saved };
      setContents(next);
      setForm(toForm(saved));
      setMessage(`Contenido de ${saved.label} actualizado.`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  const activeContent = contents[activeKey];

  return (
    <Card className="border-brand-magenta/20">
      <CardHeader>
        <CardTitle>Contenido del sitio</CardTitle>
        <CardDescription>
          Edita los textos visibles en Inicio, Nosotros, Blog y Contacto.
        </CardDescription>
        {message && (
          <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-5 text-gray-900">
        <div className="flex flex-wrap gap-2 rounded-lg border bg-gray-50 p-2">
          {editableKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => selectKey(key)}
              className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                activeKey === key
                  ? "bg-white text-brand-navy shadow-sm"
                  : "text-gray-600 hover:text-brand-magenta"
              }`}
            >
              {contents[key].label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Titulo de pagina</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label>Subtitulo</Label>
            <Input
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              disabled={loading}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Encabezado interno</Label>
            <Input
              value={form.heading}
              onChange={(e) => setForm({ ...form, heading: e.target.value })}
              disabled={loading}
            />
            {activeKey === "home" && (
              <p className="text-xs text-gray-500">
                En Inicio este texto aparece resaltado dentro del titulo principal.
              </p>
            )}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Texto principal</Label>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              disabled={loading}
              rows={4}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Texto secundario</Label>
            <textarea
              value={form.secondaryBody ?? ""}
              onChange={(e) =>
                setForm({ ...form, secondaryBody: e.target.value })
              }
              disabled={loading}
              rows={3}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Boton, horario o texto de apoyo</Label>
            <Input
              value={form.ctaLabel ?? ""}
              onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
              disabled={loading}
            />
          </div>
        </div>

        <div className="rounded-md bg-gray-50 p-4 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">Vista de referencia</p>
          <p className="mt-1">
            Editando: <strong>{activeContent.label}</strong>. Los cambios se ven al
            recargar la pagina publica correspondiente.
          </p>
        </div>

        <Button onClick={save} disabled={saving || loading}>
          <Save className="h-4 w-4" />
          {saving ? "Guardando..." : "Guardar contenido"}
        </Button>
      </CardContent>
    </Card>
  );
}
