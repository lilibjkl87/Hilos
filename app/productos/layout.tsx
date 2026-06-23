import { Suspense } from "react";

export default function ProductosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<div className="p-10 text-center">Cargando...</div>}>{children}</Suspense>;
}
