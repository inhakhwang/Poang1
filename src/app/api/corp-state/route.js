import { NextResponse } from "next/server";
import { checkCorpState } from "@/lib/popbill";

export const dynamic = "force-dynamic";

/** 사업자 휴·폐업 상태 조회: GET /api/corp-state?corpNum=1234567890 */
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const corpNum = searchParams.get("corpNum") || "";
  const res = await checkCorpState(corpNum);
  return NextResponse.json(res);
}
