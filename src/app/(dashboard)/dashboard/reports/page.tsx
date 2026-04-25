"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/format";

type Summary = {
  invoice_total: number;
  payments_received: number;
  cash_in: number;
  cash_out: number;
  expenses: number;
  period: { from: string; to: string };
};

type TimePoint = { date: string; income: number; expense: number };

export default function ReportsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [series, setSeries] = useState<TimePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    setLoading(true);
    const from = new Date();
    from.setDate(from.getDate() - days);
    const to = new Date();
    const fromStr = from.toISOString().slice(0, 10);
    const toStr = to.toISOString().slice(0, 10);
    Promise.all([
      fetch(`/api/stats/summary?from=${fromStr}&to=${toStr}`).then(async (r) => {
        if (!r.ok) throw new Error(`Summary HTTP ${r.status}`);
        return r.json();
      }),
      fetch(`/api/stats/time-series?days=${days}`).then(async (r) => {
        if (!r.ok) throw new Error(`Time-series HTTP ${r.status}`);
        return r.json();
      }),
    ]).then(([sum, ts]) => {
      setSummary(sum);
      setSeries(ts);
      setLoading(false);
    }).catch((err) => {
      console.error('Reports load error:', err);
      setLoading(false);
    });
  }, [days]);

  if (loading && !summary) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  const chartData = series.map((s) => ({
    ...s,
    dateShort: formatDate(s.date),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="px-3 py-2 border border-slate-300 rounded-lg"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 font-medium">Invoice total</p>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(summary.invoice_total)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 font-medium">Payments received</p>
            <p className="text-xl font-bold text-emerald-600">
              {formatCurrency(summary.payments_received)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 font-medium">Cash in</p>
            <p className="text-xl font-bold text-emerald-600">
              {formatCurrency(summary.cash_in)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 font-medium">Cash out</p>
            <p className="text-xl font-bold text-red-600">
              {formatCurrency(summary.cash_out)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 font-medium">Expenses</p>
            <p className="text-xl font-bold text-red-600">
              {formatCurrency(summary.expenses)}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Income vs expense</h2>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="dateShort" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v} TND`} />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), ""]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Legend />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[2, 2, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
