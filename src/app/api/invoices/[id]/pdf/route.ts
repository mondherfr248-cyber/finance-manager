import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatDate, formatCurrency } from "@/lib/format";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async () => {
    const { id } = await params;
    const invoice = await prisma.invoice.findFirst({
      where: { id, deleted_at: null },
      include: { client: true, lines: true },
    });
    if (!invoice) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const page = doc.addPage([595, 842]);
    const { height } = page.getSize();
    let y = height - 50;

    const draw = (text: string, x: number, size: number, bold = false) => {
      const f = bold ? fontBold : font;
      page.drawText(text, { x, y, size, font: f, color: rgb(0.1, 0.1, 0.1) });
      y -= size + 2;
    };

    page.drawText("INVOICE", { x: 50, y, size: 20, font: fontBold, color: rgb(0, 0, 0) });
    y -= 25;

    draw(`Number: ${invoice.invoice_number}`, 50, 12, true);
    draw(`Issue date: ${formatDate(invoice.issue_date)}`, 50, 10);
    draw(`Due date: ${formatDate(invoice.due_date)}`, 50, 10);
    draw(`Status: ${invoice.status}`, 50, 10);
    y -= 15;

    draw("Bill to:", 50, 11, true);
    draw(invoice.client.name, 50, 10);
    if (invoice.client.address) draw(invoice.client.address, 50, 10);
    if (invoice.client.email) draw(invoice.client.email, 50, 10);
    if (invoice.client.nif) draw(`NIF: ${invoice.client.nif}`, 50, 10);
    y -= 20;

    const colDesc = 50;
    const colQty = 350;
    const colPrice = 400;
    const colTotal = 520;

    draw("Description", colDesc, 10, true);
    page.drawText("Qty", { x: colQty, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    page.drawText("Unit price", { x: colPrice, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    page.drawText("Total", { x: colTotal, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    y -= 15;

    for (const line of invoice.lines) {
      const desc = line.description.slice(0, 45);
      page.drawText(desc, { x: colDesc, y, size: 9, font, color: rgb(0.2, 0.2, 0.2) });
      page.drawText(String(line.quantity), { x: colQty, y, size: 9, font, color: rgb(0.2, 0.2, 0.2) });
      page.drawText(formatCurrency(Number(line.unit_price)), {
        x: colPrice,
        y,
        size: 9,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
      page.drawText(formatCurrency(Number(line.total)), {
        x: colTotal,
        y,
        size: 9,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
      y -= 14;
    }

    y -= 10;
    page.drawText(`Subtotal: ${formatCurrency(Number(invoice.subtotal))}`, {
      x: colTotal - 120,
      y,
      size: 10,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 12;
    page.drawText(`Tax: ${formatCurrency(Number(invoice.tax))}`, {
      x: colTotal - 120,
      y,
      size: 10,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= 12;
    page.drawText(`Total: ${formatCurrency(Number(invoice.total))}`, {
      x: colTotal - 120,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0, 0, 0),
    });

    const pdfBytes = await doc.save();
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${invoice.invoice_number}.pdf"`,
      },
    });
  }, ["admin", "accountant", "viewer"]);
}
