import { NextResponse } from "next/server";
import { getInvoice } from "@/lib/db/repos";

export const dynamic = "force-dynamic";

/** 단건 발행 내역 조회 (인쇄 서식 등에서 사용) */
export async function GET(_req, { params }) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) return NextResponse.json({ error: "발행 건을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json(inv);
}
