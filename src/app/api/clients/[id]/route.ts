import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async () => {
    const { id } = await params;
    const client = await prisma.client.findUnique({
      where: { id },
    });
    if (!client) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(client);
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
    const { name, address, nif, phone, email } = body;
    const client = await prisma.client.update({
      where: { id },
      data: {
        ...(name != null && { name: String(name) }),
        ...(address != null && { address: String(address) }),
        ...(nif != null && { nif: String(nif) }),
        ...(phone != null && { phone: String(phone) }),
        ...(email != null && { email: String(email) }),
      },
    });
    return NextResponse.json(client);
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
    await prisma.client.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  }, ["admin", "accountant"]);
}
