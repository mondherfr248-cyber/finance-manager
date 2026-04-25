import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  return withAuth(async () => {
    const users = await prisma.user.findMany({
      orderBy: { created_at: "desc" },
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        created_at: true,
      },
    });
    return NextResponse.json(users);
  }, ["admin", "accountant", "viewer"]);
}

export async function POST(request: Request) {
  return withAuth(async (session) => {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const body = await request.json();
    const { email, password, full_name, role } = body;
    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "email, password, full_name, role required" },
        { status: 400 }
      );
    }
    const hashed = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: String(email).toLowerCase().trim(),
        password: hashed,
        full_name: String(full_name),
        role: role,
      },
      select: { id: true, email: true, full_name: true, role: true },
    });
    return NextResponse.json(user);
  }, ["admin"]);
}
