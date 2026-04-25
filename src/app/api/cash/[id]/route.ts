import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { type Role } from "@/lib/auth";
import { Decimal } from "@prisma/client/runtime/library";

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
    const { type, amount, category, payment_method, occurred_at } = body;
    const movement = await prisma.cashMovement.update({
      where: { id },
      data: {
        ...(type && { type: type as "in" | "out" }),
        ...(amount != null && { amount: new Decimal(amount) }),
        ...(category != null && { category: String(category) }),
        ...(payment_method != null && { payment_method: String(payment_method) }),
        ...(occurred_at != null && { occurred_at: new Date(occurred_at) }),
      },
    });
    return NextResponse.json(movement);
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
    await prisma.cashMovement.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
    return NextResponse.json({ ok: true });
  }, ["admin", "accountant"]);
}
