import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id } = await params;
    const body = await request.json();
    const { title, amount, category, vendor, date, attachment_path } = body;
    const expense = await prisma.expense.update({
      where: { id },
      data: {
        ...(title != null && { title: String(title) }),
        ...(amount != null && { amount: String(amount) }),
        ...(category != null && { category: String(category) }),
        ...(vendor != null && { vendor: String(vendor) }),
        ...(date != null && { date: new Date(date) }),
        ...(attachment_path != null && { attachment_path: String(attachment_path) }),
      },
    });
    return NextResponse.json(expense);
  }, ["admin", "accountant"]);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id } = await params;
    await prisma.expense.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
    return NextResponse.json({ ok: true });
  }, ["admin", "accountant"]);
}
