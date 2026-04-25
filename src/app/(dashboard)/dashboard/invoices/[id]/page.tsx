"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/format";

type InvoiceLine = {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  total: number;
};

type Payment = {
  id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  note: string | null;
};

type Invoice = {
  id: string;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax: number;
  total: number;
  client: { id: string; name: string; address: string | null; nif: string | null; email: string | null };
  lines: InvoiceLine[];
  payments: Payment[];
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700",
  issued: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "Bank transfer",
    note: "",
  });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch(`/api/invoices/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) => {
        setInvoice({
          ...data,
          subtotal: Number(data.subtotal),
          tax: Number(data.tax),
          total: Number(data.total),
          lines: (data.lines || []).map((l: InvoiceLine) => ({
            ...l,
            quantity: Number(l.quantity),
            unit_price: Number(l.unit_price),
            tax_rate: Number(l.tax_rate),
            total: Number(l.total),
          })),
          payments: (data.payments || []).map((p: Payment) => ({
            ...p,
            amount: Number(p.amount),
          })),
        });
      })
      .catch(() => setInvoice(null))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function addPayment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/invoices/${id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentForm),
      });
      if (!res.ok) throw new Error("Failed");
      const updated = await res.json();
      setInvoice((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              payments: (updated.payments || []).map((p: Payment) => ({
                ...p,
                amount: Number(p.amount),
              })),
            }
          : null
      );
      setPaymentModal(false);
      setPaymentForm({
        amount: "",
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: "Bank transfer",
        note: "",
      });
    } finally {
      setSaving(false);
    }
  }

  async function downloadPdf() {
    try {
      const res = await fetch(`/api/invoices/${id}/pdf`);
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${invoice?.invoice_number ?? id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Failed to generate PDF");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/invoices" className="text-primary-600 hover:underline">
          ← Invoices
        </Link>
        <p className="text-red-600">Invoice not found.</p>
      </div>
    );
  }

  const paidTotal = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const remaining = Number(invoice.total) - paidTotal;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/invoices" className="text-slate-600 hover:text-slate-900">
            ← Invoices
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{invoice.invoice_number}</h1>
          <span
            className={`px-2 py-0.5 rounded text-sm font-medium ${
              statusColors[invoice.status] ?? "bg-slate-100"
            }`}
          >
            {invoice.status}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadPdf}
            className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Download PDF
          </button>
          {invoice.status !== "cancelled" && invoice.status !== "paid" && (
            <button
              type="button"
              onClick={() => setPaymentModal(true)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              Add payment
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-800 mb-2">Client</h2>
          <p className="font-medium">{invoice.client.name}</p>
          {invoice.client.email && <p className="text-sm text-slate-600">{invoice.client.email}</p>}
          {invoice.client.address && (
            <p className="text-sm text-slate-600">{invoice.client.address}</p>
          )}
          {invoice.client.nif && <p className="text-sm text-slate-600">NIF: {invoice.client.nif}</p>}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <p className="text-sm text-slate-600">Issue date: {formatDate(invoice.issue_date)}</p>
          <p className="text-sm text-slate-600">Due date: {formatDate(invoice.due_date)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-sm text-slate-600">
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4 w-24">Qty</th>
              <th className="py-3 px-4 w-28">Unit price</th>
              <th className="py-3 px-4 w-24">Tax %</th>
              <th className="py-3 px-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line) => (
              <tr key={line.id} className="border-b border-slate-100">
                <td className="py-3 px-4">{line.description}</td>
                <td className="py-3 px-4">{line.quantity}</td>
                <td className="py-3 px-4">{formatCurrency(line.unit_price)}</td>
                <td className="py-3 px-4">{line.tax_rate}%</td>
                <td className="py-3 px-4 text-right">{formatCurrency(line.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-slate-200 px-4 py-3 bg-slate-50 text-right space-y-1">
          <p className="text-sm">
            Subtotal: <strong>{formatCurrency(invoice.subtotal)}</strong>
          </p>
          <p className="text-sm">
            Tax: <strong>{formatCurrency(invoice.tax)}</strong>
          </p>
          <p className="text-lg">
            Total: <strong>{formatCurrency(invoice.total)}</strong>
          </p>
        </div>
      </div>

      {invoice.payments.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-800 mb-3">Payments</h2>
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-slate-600 border-b">
                <th className="pb-2">Date</th>
                <th className="pb-2">Method</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.payments.map((p) => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2">{formatDate(p.payment_date)}</td>
                  <td className="py-2">{p.payment_method}</td>
                  <td className="py-2 text-right">{formatCurrency(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm">
            Paid: <strong>{formatCurrency(paidTotal)}</strong>
            {remaining > 0 && (
              <span className="text-amber-600 ml-4">Remaining: {formatCurrency(remaining)}</span>
            )}
          </p>
        </div>
      )}

      {paymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Add payment</h2>
            <form onSubmit={addPayment} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount (TND) *</label>
                <input
                  type="number"
                  step={0.01}
                  min={0}
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                {remaining > 0 && (
                  <p className="text-xs text-slate-500 mt-1">Remaining: {formatCurrency(remaining)}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={paymentForm.payment_date}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, payment_date: e.target.value }))}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Method *</label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, payment_method: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option>Bank transfer</option>
                  <option>Cash</option>
                  <option>Check</option>
                  <option>Card</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Note</label>
                <input
                  value={paymentForm.note}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, note: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setPaymentModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Add payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
