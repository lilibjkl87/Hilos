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

type MonthRow = { month: string; commissionCents: number };

export function AdminEarningsCharts({
  commissionByMonth,
}: {
  commissionByMonth: MonthRow[];
}) {
  const data = commissionByMonth.map((r) => ({
    label: `${r.month.slice(5)}/${r.month.slice(2, 4)}`,
    earnings: r.commissionCents / 100,
  }));

  return (
    <div className="rounded-xl border bg-white p-4 h-72">
      <h3 className="text-sm font-semibold text-brand-navy mb-4">
        Ganancias de plataforma por mes (comision sobre utilidad)
      </h3>
      {data.length === 0 ? (
        <p className="text-sm text-gray-500 py-16 text-center">
          Sin comisiones registradas. Los pedidos en checkout generan ganancias
          aquí.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: number) => [
                `$${v.toLocaleString("es-MX")}`,
                "Comisión",
              ]}
            />
            <Bar dataKey="earnings" fill="#c41e6a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
