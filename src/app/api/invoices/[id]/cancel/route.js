import { NextResponse } from "next/server";
import { getInvoice, updateInvoice } from "@/lib/db/repos";
import { cancelInvoice } from "@/lib/popbill";
import { STATE, interpretState } from "@/lib/popbill/states";

export const dynamic = "force-dynamic";

/** 발행 취소 (국세청 전송 성공 건만) */
export async function POST(_req, { params }) {
  const { id } = await params;
  const inv = await getInvoice(id);
  if (!inv) {
    return NextResponse.json({ ok: false, message: "발행 건을 찾을 수 없습니다." }, { status: 404 });
  }
  if (inv.stateCode === STATE.CANCELLED) {
    return NextResponse.json({ ok: false, message: "이미 취소된 건입니다." }, { status: 400 });
  }
  if (inv.stateCode !== STATE.SENT_OK) {
    return NextResponse.json(
      { ok: false, message: "국세청 전송이 완료된 건만 취소할 수 있습니다." },
      { status: 400 }
    );
  }

  const res = await cancelInvoice(inv.mgtKey);
  if (!res.success) {
    return NextResponse.json({ ok: false, message: res.message }, { status: 502 });
  }

  const interp = interpretState(STATE.CANCELLED);
  const updated = await updateInvoice(id, {
    stateCode: STATE.CANCELLED,
    stateLabel: interp.label,
    confirmed: false,
    cancelledAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, invoice: updated, message: "세금계산서 발행을 취소했습니다." });
}
