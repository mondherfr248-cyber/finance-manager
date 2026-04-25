import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const category = searchParams.get("category");
    const where: { deleted_at: null; date?: { gte?: Date; lte?: Date }; category?: string } = {
      deleted_at: null,
    };
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }
    if (category) where.category = category;
    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { date: "desc" },
    });
    return NextResponse.json(expenses);
  }, ["admin", "accountant", "viewer"]);
}

export async function POST(request: Request) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await request.json();
    const { title, amount, category, vendor, date, attachment_path } = body;
    if (!title || amount == null || !category || !date) {
      return NextResponse.json(
        { error: "title, amount, category, date required" },
        { status: 400 }
      );
    }
    const expense = await prisma.expense.create({
      data: {
        title: String(title),
        amount: String(amount),
        category: String(category),
        vendor: vendor != null ? String(vendor) : null,
        date: new Date(date),
        attachment_path: attachment_path != null ? String(attachment_path) : null,
      },
    });
    return NextResponse.json(expense);
  }, ["admin", "accountant"]);
}
