/* 포맷팅 · 검증 유틸 (공급가액/세액 계산, 사업자번호 등) */

/** 숫자만 남긴다. */
export function digitsOnly(value) {
  return String(value ?? "").replace(/[^0-9]/g, "");
}

/** 1234567 -> "1,234,567" */
export function formatMoney(value) {
  const n = typeof value === "number" ? value : parseInt(digitsOnly(value) || "0", 10);
  return n.toLocaleString("ko-KR");
}

/** 사업자등록번호 하이픈 표기: 1234567890 -> 123-45-67890 */
export function formatBizNo(value) {
  const d = digitsOnly(value).slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}

/**
 * 사업자등록번호 유효성 검사(체크섬).
 * 국세청 검증 규칙(가중치 1,3,7,1,3,7,1,3,5)을 사용한다.
 */
export function isValidBizNo(value) {
  const d = digitsOnly(value);
  if (d.length !== 10) return false;
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(d[i]) * weights[i];
  sum += Math.floor((Number(d[8]) * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return check === Number(d[9]);
}

/**
 * 세액 계산(원 단위 반올림).
 * 과세형태(taxType)에 따라: 과세=10%, 영세·면세=0.
 * @param {number|string} supplyAmount 공급가액
 * @param {string} [taxType="과세"] 과세 | 영세 | 면세
 */
export function calcVat(supplyAmount, taxType = "과세") {
  const n = typeof supplyAmount === "number" ? supplyAmount : parseInt(digitsOnly(supplyAmount) || "0", 10);
  if (taxType === "영세" || taxType === "면세") return 0;
  return Math.round(n / 10);
}

/** 공급가액 + 세액 합계(과세형태 반영). */
export function calcTotal(supplyAmount, taxType = "과세") {
  const n = typeof supplyAmount === "number" ? supplyAmount : parseInt(digitsOnly(supplyAmount) || "0", 10);
  return n + calcVat(n, taxType);
}

/** 이메일 형식(선택 입력이므로 비어있으면 통과). */
export function isValidEmail(value) {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** YYYY-MM-DD (작성연월일). serverNow를 받아 결정적으로 동작. */
export function toDateString(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 팝빌 작성일자 포맷: "2026-05-15" -> "20260515" (YYYYMMDD). */
export function toYmd(dateString) {
  return digitsOnly(dateString).slice(0, 8);
}

/** 화면 표기용 날짜+시각. */
export function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${toDateString(d)} ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}
