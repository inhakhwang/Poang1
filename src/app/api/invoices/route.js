import { NextResponse } from "next/server";
import { issueInvoice, getInvoiceStatus } from "@/lib/popbill";
import { interpretState, isConfirmedSuccess } from "@/lib/popbill/states";
import { getSupplier, addInvoice, upsertContact } from "@/lib/db/repos";
import { calcVat, calcTotal, digitsOnly } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function GET() {
  const { listInvoices } = await import("@/lib/db/repos");
  return NextResponse.json(await listInvoices());
}

/**
 * 세금계산서 발행
 * body: { buyer, items[], supplyAmount, writeDate, memo }
 * 흐름: 발행 요청 → 국세청 전송상태 폴링 → 전송성공+승인번호 확인 →
 *       이력 저장 + (확정 성공 시) 거래처 자동 저장
 */
export async function POST(req) {
  const body = await req.json();
  const supplier = await getSupplier();

  // ── 과세형태/영수청구 (기본값) ──
  const taxType = ["과세", "영세", "면세"].includes(body.taxType) ? body.taxType : "과세";
  const purposeType = ["영수", "청구"].includes(body.purposeType) ? body.purposeType : "청구";

  // ── 서버측 금액 재계산(신뢰 가능한 값, 과세형태 반영) ──
  const supplyAmount = parseInt(digitsOnly(body.supplyAmount) || "0", 10);
  const vat = calcVat(supplyAmount, taxType);
  const total = calcTotal(supplyAmount, taxType);

  // ── 필수값 검증 ──
  if (!supplier.corpNum || digitsOnly(supplier.corpNum).length !== 10) {
    return NextResponse.json(
      { ok: false, message: "먼저 [설정]에서 공급자(사업자) 정보를 입력해 주세요." },
      { status: 400 }
    );
  }
  if (!body.buyer || digitsOnly(body.buyer.corpNum).length !== 10) {
    return NextResponse.json(
      { ok: false, message: "공급받는 자의 사업자등록번호를 다시 확인해 주세요." },
      { status: 400 }
    );
  }
  if (supplyAmount <= 0) {
    return NextResponse.json(
      { ok: false, message: "공급가액을 입력해 주세요." },
      { status: 400 }
    );
  }

  const payload = {
    supplier,
    buyer: body.buyer,
    writeDate: body.writeDate,
    taxType,
    purposeType,
    items: body.items || [],
    supplyAmount,
    vat,
    total,
    memo: body.memo || "",
  };

  // 1) 발행 요청
  const issued = await issueInvoice(payload);
  if (!issued.success) {
    return NextResponse.json({ ok: false, message: issued.message }, { status: 502 });
  }

  // 2) 국세청 전송 상태 폴링 (최대 약 4초)
  let status = await getInvoiceStatus(issued.mgtKey);
  for (let i = 0; i < 8 && !interpretState(status.stateCode).final; i++) {
    await sleep(500);
    status = await getInvoiceStatus(issued.mgtKey);
  }

  const interp = interpretState(status.stateCode);
  const confirmed = isConfirmedSuccess(status);

  // 3) 이력 저장
  const invoice = await addInvoice({
    mgtKey: issued.mgtKey,
    issuedAt: new Date().toISOString(),
    writeDate: payload.writeDate,
    taxType,
    purposeType,
    buyer: payload.buyer,
    items: payload.items,
    supplyAmount,
    vat,
    total,
    memo: payload.memo,
    stateCode: status.stateCode,
    stateLabel: interp.label,
    ntsConfirmNum: status.ntsConfirmNum || null,
    confirmed,
  });

  // 4) 확정 성공 시에만 거래처 자동 저장(국세청까지 정상 전송된 검증된 거래처)
  let savedContact = null;
  if (confirmed) {
    savedContact = await upsertContact(payload.buyer, {
      countUse: true,
      lastItem: payload.items[0]?.name || "",
      lastSupplyAmount: supplyAmount,
    });
  }

  return NextResponse.json({
    ok: confirmed,
    confirmed,
    state: interp,
    invoice,
    savedContact,
    message: confirmed
      ? "세금계산서가 정상적으로 발행되어 국세청에 전송되었습니다."
      : `발행은 되었으나 국세청 전송이 ${interp.label} 상태입니다. 잠시 후 [발행 내역]에서 확인해 주세요.`,
  });
}
