"use client";

import { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from "@tanstack/react-table";
import { formatCurrency, formatDate } from "@/lib/format";

type Movement = {
  id: string;
  type: "in" | "out";
  amount: number;
  category: string;
  payment_method: string;
  occurred_at: string;
  related_invoice: string | null;
};

const columnHelper = createColumnHelper<Movement>();

export default function CashPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("");
  const [modal, setModal] = useState<"closed" | "new">("closed");
  const [form, setForm] = useState({
    type: "in" as "in" | "out",
    amount: "",
    category: "",
    payment_method: "Bank transfer",
    occurred_at: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    const q = typeFilter ? `?type=${typeFilter}` : "";
    fetch(`/api/cash${q}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Cash HTTP ${r.status}`);
        return r.json();
      })
      .then((data) =>
        setMovements(
          data.map((d: Movement) => ({
            ...d,
            amount: Number(d.amount),
          }))
        )
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [typeFilter]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: parseFloat(form.amount) || 0,
        }),
      });
      setModal("closed");
      setForm({
        type: "in",
        amount: "",
        category: "",
        payment_method: "Bank transfer",
        occurred_at: new Date().toISOString().slice(0, 10),
      });
      load();
    } finally {
      setSaving(false);
    }
  }

  const columns: ColumnDef<Movement, any>[] = [
    columnHelper.accessor("occurred_at", {
      header: "Date",
      cell: ({ getValue }) => formatDate(getValue() as string),
    }),
    columnHelper.accessor("type", {
      header: "Type",
      cell: ({ getValue }) => (
        <span
          className={
            getValue() === "in"
              ? "text-emerald-600 font-medium"
              : "text-red-600 font-medium"
          }
        >
          {getValue()}
        </span>
      ),
    }),
    columnHelper.accessor("amount", {
      header: "Amount",
      cell: ({ row, getValue }) => (
        <span
          className={
            row.original.type === "in" ? "text-emerald-600" : "text-red-600"
          }
        >
          {formatCurrency(getValue() as number)}
        </span>
      ),
    }),
    columnHelper.accessor("category", { header: "Category" }),
    columnHelper.accessor("payment_method", { header: "Method" }),
  ];

  const table = useReactTable({
    data: movements,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Cash movements</h1>
        <div className="flex gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="">All</option>
            <option value="in">In</option>
            <option value="out">Out</option>
          </select>
          <button
            type="button"
            onClick={() => setModal("new")}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            New movement
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((h) => (
                    <th
                      key={h.id}
                      className="text-left py-3 px-4 text-sm font-medium text-slate-700"
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="py-3 px-4 text-sm text-slate-800">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal === "new" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">New cash movement</h2>
            <form onSubmit={save} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, type: e.target.value as "in" | "out" }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="in">In</option>
                  <option value="out">Out</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount (TND) *</label>
                <input
                  type="number"
                  step={0.01}
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment method *</label>
                <select
                  value={form.payment_method}
                  onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option>Bank transfer</option>
                  <option>Cash</option>
                  <option>Check</option>
                  <option>Card</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={form.occurred_at}
                  onChange={(e) => setForm((f) => ({ ...f, occurred_at: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setModal("closed")}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
