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

type Expense = {
  id: string;
  title: string;
  amount: number | string;
  category: string;
  vendor: string | null;
  date: string;
  attachment_path: string | null;
};

const columnHelper = createColumnHelper<Expense>();

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"closed" | "new" | "edit">("closed");
  const [form, setForm] = useState<Partial<Expense> & { title?: string; amount?: string; category?: string; vendor?: string | null; date?: string }>({});
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/expenses")
      .then((r) => {
        if (!r.ok) throw new Error(`Expenses HTTP ${r.status}`);
        return r.json();
      })
      .then((data) =>
        setExpenses(
          data.map((d: Expense) => ({
            ...d,
            amount: Number(d.amount),
          }))
        )
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || form.amount == null || !form.category || !form.date) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        amount: parseFloat(String(form.amount)) || 0,
        category: form.category,
        vendor: form.vendor ?? null,
        date: form.date,
      };
      if (form.id) {
        await fetch(`/api/expenses/${form.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setModal("closed");
      setForm({});
      load();
    } finally {
      setSaving(false);
    }
  }

  const columns: any[] = [
    columnHelper.accessor("date", {
      header: "Date",
      cell: ({ getValue }) => formatDate(getValue() as string),
    }),
    columnHelper.accessor("title", { header: "Title" }),
    columnHelper.accessor("category", { header: "Category" }),
    columnHelper.accessor("vendor", { header: "Vendor" }),
    columnHelper.accessor("amount", {
      header: "Amount",
      cell: ({ getValue }) => formatCurrency(getValue() as number),
    }),
  ];

  const table = useReactTable({
    data: expenses,
    columns: [
      ...columns,
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setForm({
                  ...row.original,
                  amount: String(row.original.amount),
                  date: row.original.date.slice(0, 10),
                });
                setModal("edit");
              }}
              className="text-primary-600 hover:underline text-sm"
            >
              Edit
            </button>
          </div>
        ),
      },
    ],
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
        <button
          type="button"
          onClick={() => {
            setForm({
              title: "",
              amount: "",
              category: "",
              vendor: "",
              date: new Date().toISOString().slice(0, 10),
            });
            setModal("new");
          }}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          New expense
        </button>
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

      {modal !== "closed" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">
              {modal === "new" ? "New expense" : "Edit expense"}
            </h2>
            <form onSubmit={save} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                <input
                  value={form.title ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount (TND) *</label>
                <input
                  type="number"
                  step={0.01}
                  value={form.amount ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                <input
                  value={form.category ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vendor</label>
                <input
                  value={form.vendor ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, vendor: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={form.date ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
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
