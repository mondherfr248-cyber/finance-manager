import { prisma } from "./prisma";

const PREFIX = "F";
const SEQ_LENGTH = 4;

export async function getNextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `${PREFIX}${year}-`;

  const last = await prisma.invoice.findFirst({
    where: {
      invoice_number: { startsWith: prefix },
      deleted_at: null,
    },
    orderBy: { invoice_number: "desc" },
    select: { invoice_number: true },
  });

  let nextSeq = 1;
  if (last) {
    const seqPart = last.invoice_number.slice(prefix.length);
    const num = parseInt(seqPart, 10);
    if (!isNaN(num)) nextSeq = num + 1;
  }

  const seq = nextSeq.toString().padStart(SEQ_LENGTH, "0");
  const candidate = `${prefix}${seq}`;

  const exists = await prisma.invoice.findUnique({
    where: { invoice_number: candidate },
  });
  if (exists) {
    return getNextInvoiceNumber();
  }

  return candidate;
}
