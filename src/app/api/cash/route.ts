import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const where: { deleted_at: null; type?: "in" | "out"; occurred_at?: { gte?: Date; lte?: Date } } = {
      deleted_at: null,
    };
    if (type === "in" || type === "out") where.type = type;
    if (from || to) {
      where.occurred_at = {};
      if (from) where.occurred_at.gte = new Date(from);
      if (to) where.occurred_at.lte = new Date(to);
    }
    const movements = await prisma.cashMovement.findMany({
      where,
      orderBy: { occurred_at: "desc" },
    });
    return NextResponse.json(movements);
  }, ["admin", "accountant", "viewer"]);
}

export async function POST(request: Request) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await request.json();
    const { type, amount, category, payment_method, occurred_at, related_invoice } = body;
    if (!type || amount == null || !category || !payment_method || !occurred_at) {
      return NextResponse.json(
        { error: "type, amount, category, payment_method, occurred_at required" },
        { status: 400 }
      );
    }
    if (type !== "in" && type !== "out") {
      return NextResponse.json({ error: "type must be in or out" }, { status: 400 });
    }
    const movement = await prisma.cashMovement.create({
      data: {
        type: type as "in" | "out",
        amount: String(amount),
        category: String(category),
        payment_method: String(payment_method),
        occurred_at: new Date(occurred_at),
        related_invoice: related_invoice != null ? String(related_invoice) : null,
      },
    });
    return NextResponse.json(movement);
  }, ["admin", "accountant"]);
}