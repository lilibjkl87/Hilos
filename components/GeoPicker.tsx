"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin } from "lucide-react";

type Props = {
  lat: string;
  lng: string;
  onChange: (lat: string, lng: string) => void;
};

export function GeoPicker({ lat, lng, onChange }: Props) {
  const latNum = parseFloat(lat);
  const lngNum = parseFloat(lng);
  const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);

  function useMyLocation() {
    if (!navigator.geolocation) {
      alert("Tu navegador no soporta geolocalización.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(
          pos.coords.latitude.toFixed(6),
          pos.coords.longitude.toFixed(6)
        );
      },
      () => alert("No se pudo obtener la ubicación. Revisa permisos del navegador.")
    );
  }

  const mapSrc = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lngNum - 0.02}%2C${latNum - 0.02}%2C${lngNum + 0.02}%2C${latNum + 0.02}&layer=mapnik&marker=${latNum}%2C${lngNum}`
    : "https://www.openstreetmap.org/export/embed.html?bbox=-118.5%2C14.5%2C-86.5%2C32.5&layer=mapnik";

  return (
    <div className="space-y-3 md:col-span-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Label className="flex items-center gap-1">
          <MapPin className="h-4 w-4 text-brand-magenta" />
          Ubicación en mapa (opcional)
        </Label>
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
          Usar mi ubicación
        </Button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">Latitud</Label>
          <Input
            value={lat}
            onChange={(e) => onChange(e.target.value, lng)}
            placeholder="19.432600"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">Longitud</Label>
          <Input
            value={lng}
            onChange={(e) => onChange(lat, e.target.value)}
            placeholder="-99.133200"
          />
        </div>
      </div>
      <div className="rounded-lg border overflow-hidden h-48 bg-gray-100">
        <iframe title="Vista previa mapa" src={mapSrc} className="w-full h-full border-0" />
      </div>
    </div>
  );
}
