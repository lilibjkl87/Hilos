"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

type Props = {
  token: string;
  value: string;
  onChange: (url: string) => void;
  label?: string;
  uploadPath?: string;
};

export function ImageUpload({
  token,
  value,
  onChange,
  label,
  uploadPath = "/provider/upload",
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const part = result.split(",")[1];
          if (!part) reject(new Error("Archivo inválido"));
          else resolve(part);
        };
        reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch<{ url: string }>(uploadPath, {
        method: "POST",
        token,
        body: JSON.stringify({
          base64,
          mimeType: file.type,
          fileName: file.name,
        }),
      });
      onChange(res.url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {label && <Label>{label}</Label>}
      <div className="flex flex-wrap gap-2 items-center">
        <label className="cursor-pointer">
          <span className="inline-flex items-center rounded-md border px-3 py-2 text-sm font-medium hover:bg-gray-50">
            {uploading ? "Subiendo..." : "Subir archivo"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            disabled={uploading}
            onChange={onFile}
          />
        </label>
        {value && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange("")}>
            Quitar
          </Button>
        )}
      </div>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="O pega una URL https://..."
      />
      <p className="text-xs text-gray-500">
        JPG/PNG/WebP hasta 2 MB. Sin Cloudinary se guarda en{" "}
        <code className="text-xs">/uploads</code>; con variables en .env se usa Cloudinary.
      </p>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {value && (
        <div className="relative h-32 w-32 rounded-lg border overflow-hidden bg-gray-50">
          <Image
            src={value}
            alt="Vista previa"
            fill
            className="object-cover"
            unoptimized={value.startsWith("/uploads/")}
          />
        </div>
      )}
    </div>
  );
}
