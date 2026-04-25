"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate } from "@/lib/format";

type Client = { id: string; name: string };

type Line = { description: string; quantity: number; unit_price: number; tax_rate: number };

const defaultLine: Line = { description: "", quantity: 1, unit_price: 0, tax_rate: 0 };

export default function NewInvoicePage() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [client_id, setClientId] = useState("");
  const [issue_date, setIssueDate] = useState("");
  const [due_date, setDueDate] = useState("");
  const [lines, setLines] = useState<Line[]>([{ ...defaultLine }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = new Date();
    setIssueDate(d.toISOString().slice(0, 10));
    setDueDate(new Date(d.setMonth(d.getMonth() + 1)).toISOString().slice(0, 10));
    fetch("/api/clients")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setClients);
  }, []);

  function addLine() {
    setLines((l) => [...l, { ...defaultLine }]);
  }

  function removeLine(i: number) {
    setLines((l) => l.filter((_, idx) => idx !== i));
  }

  function updateLine(i: number, field: keyof Line, value: string | number) {
    setLines((l) => {
      const next = [...l];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!client_id) {
      setError("Select a client");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id,
          issue_date,
          due_date,
          status: "draft",
          lines: lines.map((l) => ({
            description: l.description,
            quantity: Number(l.quantity) || 0,
            unit_price: Number(l.unit_price) || 0,
            tax_rate: Number(l.tax_rate) || 0,
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to create invoice");
        return;
      }
      const inv = await res.json();
      router.push(`/dashboard/invoices/${inv.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/invoices"
          className="text-slate-600 hover:text-slate-900"
        >
          ← Invoices
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">New invoice</h1>
      </div>

      <form onSubmit={submit} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client *</label>
              <select
                value={client_id}
                onChange={(e) => setClientId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Issue date</label>
                <input
                  type="date"
                  value={issue_date}
                  onChange={(e) => setIssueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Due date</label>
                <input
                  type="date"
                  value={due_date}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-slate-800">Lines</h2>
            <button
              type="button"
              onClick={addLine}
              className="text-sm text-primary-600 hover:underline"
            >
              + Add line
            </button>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 text-left text-sm text-slate-600">
                <th className="pb-2 pr-2">Description</th>
                <th className="pb-2 pr-2 w-24">Qty</th>
                <th className="pb-2 pr-2 w-28">Unit price</th>
                <th className="pb-2 pr-2 w-24">Tax %</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="py-2 pr-2">
                    <input
                      value={line.description}
                      onChange={(e) => updateLine(i, "description", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded"
                      placeholder="Description"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={line.quantity || ""}
                      onChange={(e) => updateLine(i, "quantity", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={line.unit_price || ""}
                      onChange={(e) => updateLine(i, "unit_price", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={line.tax_rate || ""}
                      onChange={(e) => updateLine(i, "tax_rate", e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded"
                    />
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => removeLine(i)}
                      disabled={lines.length <= 1}
                      className="text-red-600 hover:underline disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create invoice"}
          </button>
          <Link
            href="/dashboard/invoices"
            className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
