import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const days = Math.min(365, Math.max(7, parseInt(searchParams.get("days") ?? "30", 10)));
    const start = new Date();
    start.setDate(start.getDate() - days);
    start.setHours(0, 0, 0, 0);

    const [payments, cashIn, cashOut, expenses] = await Promise.all([
      prisma.invoicePayment.findMany({
        where: {
          payment_date: { gte: start },
          invoice: { deleted_at: null },
        },
      }),
      prisma.cashMovement.findMany({
        where: {
          deleted_at: null,
          type: "in",
          occurred_at: { gte: start },
        },
      }),
      prisma.cashMovement.findMany({
        where: {
          deleted_at: null,
          type: "out",
          occurred_at: { gte: start },
        },
      }),
      prisma.expense.findMany({
        where: {
          deleted_at: null,
          date: { gte: start },
        },
      }),
    ]);

    const byDate: Record<string, { date: string; income: number; expense: number }> = {};
    const add = (d: Date, key: "income" | "expense", value: number) => {
      const k = d.toISOString().slice(0, 10);
      if (!byDate[k]) byDate[k] = { date: k, income: 0, expense: 0 };
      byDate[k][key] += value;
    };

    payments.forEach((p) => add(new Date(p.payment_date), "income", Number(p.amount)));
    cashIn.forEach((c) => add(new Date(c.occurred_at), "income", Number(c.amount)));
    cashOut.forEach((c) => add(new Date(c.occurred_at), "expense", Number(c.amount)));
    expenses.forEach((e) => add(new Date(e.date), "expense", Number(e.amount)));

    const series = Object.values(byDate).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return NextResponse.json(series);
  }, ["admin", "accountant", "viewer"]);
}