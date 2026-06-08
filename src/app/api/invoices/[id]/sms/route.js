import { NextResponse } from "next/server";
import { getInvoice, getSupplier } from "@/lib/db/repos";
import { sendSmsInvoice } from "@/lib/popbill";

export const dynamic = "force-dynamic";

/** 발행 사실 안내 문자(SMS) 전송 */
export async function POST(_req, { params }) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) {
    return NextResponse.json({ ok: false, message: "발행 건을 찾을 수 없습니다." }, { status: 404 });
  }
  const receiver = inv.buyer?.tel;
  if (!receiver) {
    return NextResponse.json(
      { ok: false, message: "이 거래처에 등록된 휴대폰번호가 없어 문자를 보낼 수 없습니다." },
      { status: 400 }
    );
  }
  const supplier = await getSupplier();
  const res = await sendSmsInvoice(inv.mgtKey, { sender: supplier.tel, receiver });
  return NextResponse.json(
    { ok: res.success, message: res.message },
    { status: res.success ? 200 : 400 }
  );
}
