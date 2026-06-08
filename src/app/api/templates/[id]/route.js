import { NextResponse } from "next/server";
import { deleteTemplate } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

export async function DELETE(_req, { params }) {
  const { id } = await params;
  const ok = await deleteTemplate(id);
  return NextResponse.json({ ok });
}
