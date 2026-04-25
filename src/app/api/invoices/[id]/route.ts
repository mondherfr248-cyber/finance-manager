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
    const invoice = await prisma.invoice.findFirst({
      where: { id, deleted_at: null },
      include: {
        client: true,
        lines: true,
        payments: true,
      },
    });
    if (!invoice) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(invoice);
  }, ["admin", "accountant", "viewer"]);
}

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
    const existing = await prisma.invoice.findFirst({
      where: { id, deleted_at: null },
      include: { lines: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { status, issue_date, due_date, lines } = body;

    if (lines && Array.isArray(lines)) {
      await prisma.invoiceLine.deleteMany({ where: { invoice_id: id } });
      let subtotal = new Decimal(0);
      let tax = new Decimal(0);
      const lineData = lines.map((l: { description: string; quantity: number; unit_price: number; tax_rate: number }) => {
        const q = Number(l.quantity) || 0;
        const up = Number(l.unit_price) || 0;
        const tr = Number(l.tax_rate) || 0;
        const lineTotal = q * up * (1 + tr / 100);
        const lineTax = q * up * (tr / 100);
        subtotal = subtotal.plus(q * up);
        tax = tax.plus(lineTax);
        return {
          invoice_id: id,
          description: String(l.description || ""),
          quantity: String(q),
          unit_price: String(up),
          tax_rate: String(tr),
          total: String(lineTotal),
        };
      });
      await prisma.invoiceLine.createMany({ data: lineData });
      const total = subtotal.plus(tax);
      await prisma.invoice.update({
        where: { id },
        data: {
          subtotal: String(subtotal),
          tax: String(tax),
          total: String(total),
          ...(status != null && { status: status as "draft" | "issued" | "paid" | "cancelled" }),
          ...(issue_date != null && { issue_date: new Date(issue_date) }),
          ...(due_date != null && { due_date: new Date(due_date) }),
        },
      });
    } else {
      await prisma.invoice.update({
        where: { id },
        data: {
          ...(status != null && { status: status as "draft" | "issued" | "paid" | "cancelled" }),
          ...(issue_date != null && { issue_date: new Date(issue_date) }),
          ...(due_date != null && { due_date: new Date(due_date) }),
        },
      });
    }

    const updated = await prisma.invoice.findUnique({
      where: { id },
      include: { client: true, lines: true, payments: true },
    });
    await logAudit(session.sub, "update", "Invoice", id, {});
    return NextResponse.json(updated);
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
    const invoice = await prisma.invoice.findFirst({
      where: { id, deleted_at: null },
    });
    if (!invoice) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    await prisma.invoice.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
    await logAudit(session.sub, "delete", "Invoice", id, {
      invoice_number: invoice.invoice_number,
    });
    return NextResponse.json({ ok: true });
  }, ["admin", "accountant"]);
}
