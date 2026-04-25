"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatDate } from "@/lib/format";

type Balance = { total_in: number; total_out: number; balance: number };
type TimePoint = { date: string; income: number; expense: number };

export default function DashboardPage() {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [series, setSeries] = useState<TimePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [balRes, seriesRes] = await Promise.all([
          fetch("/api/stats/balance"),
          fetch("/api/stats/time-series?days=30"),
        ]);
        if (balRes.ok) setBalance(await balRes.json());
        if (seriesRes.ok) setSeries(await seriesRes.json());
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  const chartData = series.map((s) => ({
    ...s,
    dateShort: formatDate(s.date),
    total: s.income - s.expense,
  }));

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm text-slate-500 font-medium">Total In</p>
          <p className="text-2xl font-bold text-emerald-600">
            {balance ? formatCurrency(balance.total_in) : "—"}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm text-slate-500 font-medium">Total Out</p>
          <p className="text-2xl font-bold text-red-600">
            {balance ? formatCurrency(balance.total_out) : "—"}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm text-slate-500 font-medium">Balance</p>
          <p className="text-2xl font-bold text-slate-900">
            {balance ? formatCurrency(balance.balance) : "—"}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Last 30 days</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="dateShort" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v} TND`} />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), ""]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="income"
                name="Income"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="expense"
                name="Expense"
                stroke="#ef4444"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
