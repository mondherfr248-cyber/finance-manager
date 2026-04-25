import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const STORAGE_DIR = path.join(process.cwd(), "storage");

export async function POST(request: Request) {
  return withAuth(async (session) => {
    if (session.role === "viewer") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file" }, { status: 400 });
    }

    await mkdir(STORAGE_DIR, { recursive: true });
    const ext = path.extname(file.name) || "";
    const base = path.basename(file.name, ext);
    const safeName = `${base}-${Date.now()}${ext}`.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = path.join(STORAGE_DIR, safeName);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    const relativePath = `storage/${safeName}`;
    return NextResponse.json({ path: relativePath, filename: safeName });
  }, ["admin", "accountant"]);
}
