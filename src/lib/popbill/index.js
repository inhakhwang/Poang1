/**
 * 팝빌(Popbill) 전자세금계산서 연동 모듈
 *
 * ▶ 설계 의도: "구조는 실제, 속은 목업"
 *   - 외부에 노출하는 함수(issueInvoice / getInvoiceStatus)의 시그니처와 반환값은
 *     실제 팝빌 연동 시와 동일하게 맞춰져 있다.
 *   - 지금은 PAYBILL_MODE=mock 이므로 가짜 데이터로 동작한다.
 *   - 나중에 .env 에 POPBILL 키를 넣고 PAYBILL_MODE=live 로 바꾸면,
 *     아래 live 분기(현재 TODO)만 실제 SDK 호출로 채우면 된다. 화면/저장 흐름은 그대로.
 *
 * 발행 흐름(실제/목업 동일):
 *   1) issueInvoice(payload) → 발행 요청. 즉시 성공/실패 + 관리번호(mgtKey) 반환
 *   2) getInvoiceStatus(mgtKey) → 국세청 전송 상태 조회.
 *      stateCode=603(전송성공) & ntsConfirmNum(국세청 승인번호) 있으면 "정상 발행 확정"
 */

import { STATE } from "./states";
import { toYmd, digitsOnly } from "../utils/format";

const MODE = process.env.PAYBILL_MODE || "mock";

/* ──────────────────────────────────────────────────────────
   팝빌 Taxinvoice 객체 매핑 (필수 필드 보장)
   - 내부 payload → 팝빌 registIssue 가 요구하는 형태로 변환.
   - 필수값(작성일·과세형태·공급자/공급받는자 사업자번호·상호·대표자명·공급가액)이
     빠지면 throw. 목업 모드에서도 발행 직전에 호출해 "필수값 누락"을 실제로 막는다.
   - live 전환 시 이 결과를 그대로 팝빌 SDK registIssue 에 넘긴다.
   ────────────────────────────────────────────────────────── */
export function mapToPopbill(payload, mgtKey) {
  const s = payload.supplier || {};
  const b = payload.buyer || {};
  const taxType = payload.taxType || "과세"; // 과세 | 영세 | 면세
  const purposeType = payload.purposeType || "청구"; // 영수 | 청구
  const item = (payload.items && payload.items[0]) || {};
  const writeYmd = toYmd(payload.writeDate);

  // ── 필수값 검증 (팝빌 registIssue 기준) ──
  const missing = [];
  if (!writeYmd || writeYmd.length !== 8) missing.push("작성일자");
  if (digitsOnly(s.corpNum).length !== 10) missing.push("공급자 사업자등록번호");
  if (!s.corpName) missing.push("공급자 상호");
  if (!s.ceoName) missing.push("공급자 대표자명");
  if (digitsOnly(b.corpNum).length !== 10) missing.push("공급받는자 사업자등록번호");
  if (!b.corpName) missing.push("공급받는자 상호");
  if (!b.ceoName) missing.push("공급받는자 대표자명");
  if (!(payload.supplyAmount > 0)) missing.push("공급가액");
  if (missing.length) {
    const err = new Error(`세금계산서 필수 항목이 비어 있습니다: ${missing.join(", ")}`);
    err.code = -10001;
    throw err;
  }

  return {
    // 기본 정보 (필수)
    writeDate: writeYmd, // YYYYMMDD
    issueType: "정발행",
    taxType,
    purposeType,
    chargeDirection: "정과금",
    invoicerMgtKey: mgtKey,
    // 공급자
    invoicerCorpNum: digitsOnly(s.corpNum),
    invoicerCorpName: s.corpName,
    invoicerCEOName: s.ceoName,
    invoicerAddr: s.addr || "",
    invoicerBizType: s.bizType || "",
    invoicerBizClass: s.bizClass || "",
    invoicerContactName: s.contactName || s.ceoName,
    invoicerTEL: s.tel || "",
    invoicerEmail: s.email || "",
    // 공급받는자 (개인/외국인 미지원 → 사업자 고정)
    invoiceeType: "사업자",
    invoiceeCorpNum: digitsOnly(b.corpNum),
    invoiceeCorpName: b.corpName,
    invoiceeCEOName: b.ceoName,
    invoiceeAddr: b.addr || "",
    invoiceeBizType: b.bizType || "",
    invoiceeBizClass: b.bizClass || "",
    invoiceeEmail1: b.email || "",
    // 금액 (서버 계산값)
    supplyCostTotal: payload.supplyAmount,
    taxTotal: payload.vat,
    totalAmount: payload.total,
    // 품목 상세 (단일 품목)
    detailList: [
      {
        serialNum: 1,
        purchaseDT: writeYmd,
        itemName: item.name || "",
        spec: "",
        qty: "",
        unitCost: "",
        supplyCost: item.supplyAmount ?? payload.supplyAmount,
        tax: item.vat ?? payload.vat,
        remark: "",
      },
    ],
    remark1: payload.memo || "",
  };
}

/* ──────────────────────────────────────────────────────────
   목업 구현: 발행 건을 프로세스 메모리에 저장하고 상태를 진행시킨다.
   - 발행 직후에는 600(전송중), 잠깐 뒤 조회하면 603(전송성공)으로 바뀌도록
     하여 실제 폴링 흐름을 그대로 체험할 수 있게 한다.
   ────────────────────────────────────────────────────────── */
const mockStore = new Map();

function mockGenerateMgtKey() {
  return `POANG-${Date.now().toString(36).toUpperCase()}`;
}

function mockGenerateNtsConfirmNum(mgtKey) {
  // 국세청 승인번호는 24자리 형태. 데모용으로 결정적 생성.
  const base = Array.from(mgtKey).reduce((a, c) => a + c.charCodeAt(0), 0);
  const ymd = new Date();
  const datePart = `${ymd.getFullYear()}${String(ymd.getMonth() + 1).padStart(2, "0")}${String(
    ymd.getDate()
  ).padStart(2, "0")}`;
  const tail = String(base).padStart(12, "0").slice(0, 12);
  return `${datePart}-${tail.slice(0, 8)}-${tail.slice(8)}`;
}

async function mockIssue(payload) {
  const mgtKey = mockGenerateMgtKey();
  // 팝빌 매핑 + 필수값 검증(누락 시 실패 처리 흐름 그대로 체험).
  let mapped;
  try {
    mapped = mapToPopbill(payload, mgtKey);
  } catch (e) {
    return { success: false, code: e.code || -10001, message: e.message };
  }
  mockStore.set(mgtKey, { issuedAt: Date.now(), payload, mapped, cancelled: false });
  return {
    success: true,
    code: 1,
    message: "발행 요청이 접수되었습니다.",
    mgtKey,
    stateCode: STATE.SENDING, // 전송중으로 시작
  };
}

async function mockGetStatus(mgtKey) {
  const rec = mockStore.get(mgtKey);
  if (!rec) {
    return { success: false, message: "해당 발행 건을 찾을 수 없습니다.", stateCode: null };
  }
  // 발행 1.2초 후부터 전송성공으로 간주(폴링 체감용)
  const elapsed = Date.now() - rec.issuedAt;
  if (elapsed < 1200) {
    return {
      success: true,
      stateCode: STATE.SENDING,
      ntsConfirmNum: null,
      sentAt: null,
    };
  }
  return {
    success: true,
    stateCode: STATE.SENT_OK,
    ntsConfirmNum: mockGenerateNtsConfirmNum(mgtKey),
    sentAt: new Date(rec.issuedAt + 1200).toISOString(),
  };
}

/* ──────────────────────────────────────────────────────────
   공개 API
   ────────────────────────────────────────────────────────── */

/**
 * 세금계산서 발행 요청
 * @param {object} payload  { supplier, buyer, writeDate, items[], supplyAmount, vat, total, memo }
 * @returns {Promise<{success, code, message, mgtKey?, stateCode?}>}
 */
export async function issueInvoice(payload) {
  if (MODE === "live") {
    // TODO(live): 실제 팝빌 SDK 연동
    //   const popbill = require("popbill");
    //   popbill.config({ LinkID: process.env.POPBILL_LINK_ID, SecretKey: ..., IsTest: ... });
    //   const Taxinvoice = popbill.TaxinvoiceService();
    //   return new Promise((resolve, reject) => Taxinvoice.registIssue(corpNum, mapToPopbill(payload), ...));
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다. .env 설정 후 index.js의 live 분기를 채우세요.");
  }
  return mockIssue(payload);
}

/**
 * 발행 건의 국세청 전송 상태 조회
 * @param {string} mgtKey
 * @returns {Promise<{success, stateCode, ntsConfirmNum, sentAt}>}
 */
export async function getInvoiceStatus(mgtKey) {
  if (MODE === "live") {
    // TODO(live): Taxinvoice.getInfo / getDetailInfo 호출 후 stateCode·ntsConfirmNum 매핑
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다.");
  }
  return mockGetStatus(mgtKey);
}

/**
 * 발행 취소 (국세청 전송성공 건만 취소 가능).
 * @param {string} mgtKey
 */
export async function cancelInvoice(mgtKey) {
  if (MODE === "live") {
    // TODO(live): Taxinvoice.cancelIssue(corpNum, mgtKey, memo, userId, ...)
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다.");
  }
  if (!mgtKey) return { success: false, message: "관리번호가 없습니다." };
  const rec = mockStore.get(mgtKey);
  if (rec) rec.cancelled = true;
  return { success: true, message: "발행을 취소했습니다.", stateCode: STATE.CANCELLED };
}

/**
 * 공급받는자 사업자 휴·폐업 상태 조회.
 * @param {string} corpNum
 * @returns {Promise<{success, corpNum, state, checkedAt?, message?}>} state: 정상|휴업|폐업|확인불가
 */
export async function checkCorpState(corpNum) {
  if (MODE === "live") {
    // TODO(live): popbill.CloseDownService().checkCorpNum(myCorpNum, corpNum, ...)
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다.");
  }
  const d = digitsOnly(corpNum);
  if (d.length !== 10) {
    return { success: false, corpNum: d, state: "확인불가", message: "사업자등록번호 10자리를 입력해 주세요." };
  }
  // 목업: 마지막 자리로 결정적 분기(데모용). 0→폐업, 9→휴업, 그 외→정상.
  const last = Number(d[9]);
  const state = last === 0 ? "폐업" : last === 9 ? "휴업" : "정상";
  return { success: true, corpNum: d, state, checkedAt: new Date().toISOString() };
}

/**
 * 발행 사실 메일 재전송.
 * @param {string} mgtKey
 * @param {{email?: string}} opts
 */
export async function resendInvoice(mgtKey, { email } = {}) {
  if (MODE === "live") {
    // TODO(live): Taxinvoice.sendEmail(corpNum, mgtKey, receiver, userId, ...)
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다.");
  }
  if (!email) return { success: false, message: "받는 사람 이메일이 없습니다." };
  return { success: true, message: `${email} 주소로 다시 보냈습니다.` };
}

/**
 * 발행 사실 안내 문자(SMS) 전송.
 * @param {string} mgtKey
 * @param {{sender?: string, receiver?: string}} opts  sender=발신번호(사전등록), receiver=수신 휴대폰
 */
export async function sendSmsInvoice(mgtKey, { sender, receiver } = {}) {
  if (MODE === "live") {
    // TODO(live): Taxinvoice.sendSMS(corpNum, KeyType('SELL'), mgtKey, sender, receiver, contents, userId)
    //   - 발신번호(sender)는 팝빌에 사전등록되어 있어야 함, 내용 90byte 제한, 건당 포인트 차감
    throw new Error("실제 팝빌 연동(live)이 아직 구현되지 않았습니다.");
  }
  if (!receiver) return { success: false, message: "받는 사람 휴대폰번호가 없습니다." };
  return { success: true, message: `${receiver} 번호로 발행 안내 문자를 보냈습니다.` };
}

export function getMode() {
  return MODE;
}
