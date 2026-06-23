"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type MonthRow = { month: string; totalCents: number };
type SupplierRow = { name: string; totalCents: number };

export function AdminCharts({
  salesByMonth,
  topSuppliers,
}: {
  salesByMonth: MonthRow[];
  topSuppliers: SupplierRow[];
}) {
  const monthData = salesByMonth.map((r) => ({
    label: r.month.slice(5) + "/" + r.month.slice(2, 4),
    total: r.totalCents / 100,
  }));

  const supplierData = topSuppliers.map((r) => ({
    name: r.name.length > 18 ? `${r.name.slice(0, 16)}…` : r.name,
    total: r.totalCents / 100,
  }));

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="rounded-xl border bg-white p-4 h-72">
        <h3 className="text-sm font-semibold text-brand-navy mb-4">
          Ventas simuladas por mes
        </h3>
        {monthData.length === 0 ? (
          <p className="text-sm text-gray-500 py-16 text-center">
            Sin ventas registradas aún.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={monthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(v: number) => [
                  `$${v.toLocaleString("es-MX")}`,
                  "Ventas",
                ]}
              />
              <Bar dataKey="total" fill="#c41e6a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="rounded-xl border bg-white p-4 h-72">
        <h3 className="text-sm font-semibold text-brand-navy mb-4">
          Top proveedores por ventas
        </h3>
        {supplierData.length === 0 ? (
          <p className="text-sm text-gray-500 py-16 text-center">
            Completa pedidos en checkout para ver datos.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={supplierData} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={100}
                tick={{ fontSize: 10 }}
              />
              <Tooltip
                formatter={(v: number) => [
                  `$${v.toLocaleString("es-MX")}`,
                  "Ventas",
                ]}
              />
              <Bar dataKey="total" fill="#1b2f50" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

    </div>
  );
}
