import { NextResponse } from "next/server";
import { listContacts, upsertContact } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await listContacts());
}

// 거래처 직접 등록/갱신 (사업자번호 기준 upsert)
export async function POST(req) {
  const body = await req.json();
  const saved = await upsertContact(body);
  return NextResponse.json(saved);
}
