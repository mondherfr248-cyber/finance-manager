import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { getNextInvoiceNumber } from "@/lib/invoice-number";
import { logAudit } from "@/lib/audit";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const clientId = searchParams.get("client_id");
    const clients = await prisma.invoice.findMany({
      where: {
        deleted_at: null,
        ...(status && { status: status as "draft" | "issued" | "paid" | "cancelled" }),
        ...(clientId && { client_id: clientId }),
      },
      include: {
        client: { select: { id: true, name: true } },
      },
      orderBy: { created_at: "desc" },
    });
    return NextResponse.json(clients);
  }, ["admin", "accountant", "viewer"]);
}

export async function POST(request: Request) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await request.json();
    const { client_id, issue_date, due_date, status, lines } = body;
    if (!client_id || !issue_date || !due_date) {
      return NextResponse.json(
        { error: "client_id, issue_date, due_date required" },
        { status: 400 }
      );
    }

    const invoiceNumber = await getNextInvoiceNumber();

    let subtotal = new Decimal(0);
    let tax = new Decimal(0);
    const lineData = (lines || []).map((l: { description: string; quantity: number; unit_price: number; tax_rate: number }) => {
      const q = Number(l.quantity) || 0;
      const up = Number(l.unit_price) || 0;
      const tr = Number(l.tax_rate) || 0;
      const lineTotal = q * up * (1 + tr / 100);
      const lineTax = q * up * (tr / 100);
      subtotal = subtotal.plus(q * up);
      tax = tax.plus(lineTax);
      return {
        description: String(l.description || ""),
        quantity: new Decimal(q),
        unit_price: new Decimal(up),
        tax_rate: new Decimal(tr),
        total: new Decimal(lineTotal),
      };
    });

    const total = subtotal.plus(tax);

    const invoice = await prisma.invoice.create({
      data: {
        invoice_number: invoiceNumber,
        status: (status as "draft" | "issued") || "draft",
        issue_date: new Date(issue_date),
        due_date: new Date(due_date),
        subtotal: String(subtotal),
        tax: String(tax),
        total: String(total),
        created_by: session.sub,
        client_id,
        lines: {
          create: lineData,
        },
      },
      include: {
        client: true,
        lines: true,
      },
    });

    await logAudit(session.sub, "create", "Invoice", invoice.id, {
      invoice_number: invoice.invoice_number,
    });

    return NextResponse.json(invoice);
  }, ["admin", "accountant"]);
}
