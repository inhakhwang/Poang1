import { NextResponse } from "next/server";
import { updateContact, deleteContact } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

export async function PUT(req, { params }) {
  const { id } = await params;
  const body = await req.json();
  const updated = await updateContact(id, body);
  if (!updated) return NextResponse.json({ error: "거래처를 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(_req, { params }) {
  const { id } = await params;
  const ok = await deleteContact(id);
  return NextResponse.json({ ok });
}
