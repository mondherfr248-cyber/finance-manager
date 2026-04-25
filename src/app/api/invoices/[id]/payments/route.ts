import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async () => {
    const { id } = await params;
    const payments = await prisma.invoicePayment.findMany({
      where: { invoice_id: id },
      orderBy: { payment_date: "desc" },
    });
    return NextResponse.json(payments);
  }, ["admin", "accountant", "viewer"]);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id: invoice_id } = await params;
    const body = await request.json();
    const { amount, payment_date, payment_method, note } = body;
    if (amount == null || !payment_date || !payment_method) {
      return NextResponse.json(
        { error: "amount, payment_date, payment_method required" },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoice_id, deleted_at: null },
      include: { payments: true },
    });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const amountDec = new Decimal(amount);
    const payment = await prisma.invoicePayment.create({
      data: {
        invoice_id,
        amount: String(amount),
        payment_date: new Date(payment_date),
        payment_method: String(payment_method),
        note: note != null ? String(note) : null,
      },
    });

    const paidTotal = invoice.payments.reduce((sum, p) => sum.plus(new Decimal(p.amount)), new Decimal(0)).plus(amountDec);
    const newStatus = paidTotal.gte(new Decimal(invoice.total)) ? "paid" : "issued";
    await prisma.invoice.update({
      where: { id: invoice_id },
      data: { status: newStatus },
    });

    await prisma.cashMovement.create({
      data: {
        type: "in",
        amount: String(amount),
        category: "Invoice payment",
        payment_method: String(payment_method),
        occurred_at: new Date(payment_date),
        related_invoice: invoice_id,
      },
    });

    await logAudit(session.sub, "create", "InvoicePayment", payment.id, {
      invoice_id,
      amount: Number(amount),
    });

    const updated = await prisma.invoice.findUnique({
      where: { id: invoice_id },
      include: { payments: true },
    });
    return NextResponse.json(updated);
  }, ["admin", "accountant"]);
}
