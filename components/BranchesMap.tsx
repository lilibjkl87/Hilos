"use client";

import { useEffect, useRef } from "react";

export type MapBranch = {
  id: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
};

type Props = {
  branches: MapBranch[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  height?: string;
};

export function BranchesMap({
  branches,
  selectedId,
  onSelect,
  height = "400px",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || branches.length === 0) return;

    let cancelled = false;

    (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");

      if (cancelled || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const icon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      const map = L.map(containerRef.current, { scrollWheelZoom: true });
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const bounds = L.latLngBounds([]);
      branches.forEach((b) => {
        const marker = L.marker([b.lat, b.lng], { icon }).addTo(map);
        marker.bindPopup(`<strong>${b.name}</strong><br/>${b.city}, ${b.state}`);
        marker.on("click", () => onSelect?.(b.id));
        bounds.extend([b.lat, b.lng]);
      });

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      } else {
        map.setView([19.4326, -99.1332], 5);
      }

      if (selectedId) {
        const sel = branches.find((b) => b.id === selectedId);
        if (sel) map.setView([sel.lat, sel.lng], 14);
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branches, selectedId]);

  if (branches.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border bg-gray-50 text-sm text-gray-500"
        style={{ height }}
      >
        No hay ubicaciones disponibles en el mapa.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="z-0 overflow-hidden rounded-xl border"
        style={{ height }}
      />
      {selectedId && (
        <p className="text-xs font-medium text-brand-magenta">
          Ubicacion seleccionada
        </p>
      )}
    </div>
  );
}
