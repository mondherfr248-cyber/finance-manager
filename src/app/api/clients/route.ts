import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  return withAuth(async () => {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const clients = await prisma.client.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { nif: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { name: "asc" },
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
    const { name, address, nif, phone, email } = body;
    if (!name) {
      return NextResponse.json({ error: "name required" }, { status: 400 });
    }
    const client = await prisma.client.create({
      data: {
        name: String(name),
        address: address != null ? String(address) : null,
        nif: nif != null ? String(nif) : null,
        phone: phone != null ? String(phone) : null,
        email: email != null ? String(email) : null,
      },
    });
    return NextResponse.json(client);
  }, ["admin", "accountant", "viewer"]);
}
