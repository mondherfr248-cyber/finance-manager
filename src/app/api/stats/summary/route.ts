import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const start = from ? new Date(from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = to ? new Date(to) : new Date();

    const [invoices, payments, cashIn, cashOut, expenses] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          deleted_at: null,
          status: { in: ["issued", "paid"] },
          issue_date: { gte: start, lte: end },
        },
      }),
      prisma.invoicePayment.findMany({
        where: {
          payment_date: { gte: start, lte: end },
          invoice: { deleted_at: null },
        },
      }),
      prisma.cashMovement.findMany({
        where: {
          deleted_at: null,
          type: "in",
          occurred_at: { gte: start, lte: end },
        },
      }),
      prisma.cashMovement.findMany({
        where: {
          deleted_at: null,
          type: "out",
          occurred_at: { gte: start, lte: end },
        },
      }),
      prisma.expense.findMany({
        where: {
          deleted_at: null,
          date: { gte: start, lte: end },
        },
      }),
    ]);

    const invoiceTotal = invoices.reduce((sum, i) => sum + Number(i.total), 0);
    const paymentTotal = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const cashInTotal = cashIn.reduce((sum, m) => sum + Number(m.amount), 0);
    const cashOutTotal = cashOut.reduce((sum, m) => sum + Number(m.amount), 0);
    const expenseTotal = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

    return NextResponse.json({
      invoice_total: invoiceTotal,
      payments_received: paymentTotal,
      cash_in: cashInTotal,
      cash_out: cashOutTotal,
      expenses: expenseTotal,
      period: { from: start.toISOString(), to: end.toISOString() },
    });
  }, ["admin", "accountant", "viewer"]);
}
