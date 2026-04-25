import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

type Role = "admin" | "accountant" | "viewer";

export async function withAuth(
  handler: (session: { sub: string; email: string; role: Role }) => Promise<NextResponse>,
  allowedRoles?: Role[]
): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return handler(session);
}
