import { type Role } from "@/lib/auth";
import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  return withAuth(async () => {
    const [cashIn, cashOut] = await Promise.all([
      prisma.cashMovement.findMany({
        where: { deleted_at: null, type: "in" },
      }),
      prisma.cashMovement.findMany({
        where: { deleted_at: null, type: "out" },
      }),
    ]);

    const totalIn = cashIn.reduce((sum, m) => sum + Number(m.amount), 0);
    const totalOut = cashOut.reduce((sum, m) => sum + Number(m.amount), 0);
    const balance = totalIn - totalOut;

    return NextResponse.json({
      total_in: totalIn,
      total_out: totalOut,
      balance,
    });
  }, ["admin", "accountant", "viewer"]);
}
