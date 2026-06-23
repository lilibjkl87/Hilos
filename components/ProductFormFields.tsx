"use client";

import { ImageUpload } from "@/components/ImageUpload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Unit = "METERS" | "KILOS" | "ROLLS" | "PIECES";

const UNIT_LABEL: Record<Unit, string> = {
  METERS: "Metros",
  KILOS: "Kilos",
  ROLLS: "Rollos",
  PIECES: "Piezas",
};

export type ProductFormState = {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  color: string;
  materialType: string;
  unit: Unit;
  imageUrl: string;
};

type Category = { id: string; name: string };

type Props = {
  form: ProductFormState;
  onChange: (form: ProductFormState) => void;
  categories: Category[];
  token?: string;
  uploadPath?: string;
};

export function ProductFormFields({
  form,
  onChange,
  categories,
  token,
  uploadPath,
}: Props) {
  const set = (patch: Partial<ProductFormState>) =>
    onChange({ ...form, ...patch });

  return (
    <>
      <div className="space-y-2">
        <Label>Nombre</Label>
        <Input
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>Enlace del producto</Label>
        <Input
          value={form.slug}
          onChange={(e) => set({ slug: e.target.value })}
          placeholder="ejemplo: hilo-poliester-40-2"
        />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>Descripcion</Label>
        <Input
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>Categoria</Label>
        <select
          className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900"
          value={form.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
        >
          <option value="">Selecciona...</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label>Unidad de venta</Label>
        <select
          className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900"
          value={form.unit}
          onChange={(e) => set({ unit: e.target.value as Unit })}
        >
          {Object.keys(UNIT_LABEL).map((k) => (
            <option key={k} value={k}>
              {UNIT_LABEL[k as Unit]}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label>Color (opcional)</Label>
        <Input value={form.color} onChange={(e) => set({ color: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label>Tipo de material (opcional)</Label>
        <Input
          value={form.materialType}
          onChange={(e) => set({ materialType: e.target.value })}
        />
      </div>
      <div className="md:col-span-2">
        {token && (
          <ImageUpload
            token={token}
            uploadPath={uploadPath}
            label="Imagen principal"
            value={form.imageUrl}
            onChange={(imageUrl) => set({ imageUrl })}
          />
        )}
      </div>
    </>
  );
}

export { UNIT_LABEL };
