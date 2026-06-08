import { NextResponse } from "next/server";
import { getInvoice } from "@/lib/db/repos";
import { resendInvoice } from "@/lib/popbill";

export const dynamic = "force-dynamic";

/** 발행 사실 메일 재전송 */
export async function POST(_req, { params }) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) {
    return NextResponse.json({ ok: false, message: "발행 건을 찾을 수 없습니다." }, { status: 404 });
  }
  const email = inv.buyer?.email;
  if (!email) {
    return NextResponse.json(
      { ok: false, message: "이 거래처에 등록된 이메일이 없어 재전송할 수 없습니다." },
      { status: 400 }
    );
  }
  const res = await resendInvoice(inv.mgtKey, { email });
  return NextResponse.json(
    { ok: res.success, message: res.message },
    { status: res.success ? 200 : 400 }
  );
}
