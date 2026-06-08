"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Banner from "@/components/ui/Banner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Loading from "@/components/ui/Loading";
import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { api } from "@/lib/client";
import {
  formatMoney,
  formatBizNo,
  digitsOnly,
  isValidBizNo,
  isValidEmail,
  calcVat,
  calcTotal,
  toDateString,
} from "@/lib/utils/format";

const emptyBuyer = {
  corpName: "",
  corpNum: "",
  ceoName: "",
  addr: "",
  bizType: "",
  bizClass: "",
  email: "",
  tel: "",
};

export default function IssuePage() {
  const [supplier, setSupplier] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [templates, setTemplates] = useState([]);

  const [buyer, setBuyer] = useState(emptyBuyer);
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [itemName, setItemName] = useState("");
  const [amount, setAmount] = useState(""); // 공급가액(숫자 문자열)
  const [writeDate, setWriteDate] = useState("");
  const [today, setToday] = useState(""); // 미래 날짜 차단용 상한(오늘)
  const [taxType, setTaxType] = useState("과세"); // 과세 | 영세 | 면세
  const [purposeType, setPurposeType] = useState("청구"); // 영수 | 청구
  const [memo, setMemo] = useState("");
  const [corpState, setCorpState] = useState(null); // 사업자 휴폐업 조회 결과
  const [corpChecking, setCorpChecking] = useState(false);

  const [errors, setErrors] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // 발행 결과

  // 초기 로딩
  useEffect(() => {
    const t = toDateString(new Date());
    setWriteDate(t);
    setToday(t);
    Promise.all([
      api.get("/api/supplier"),
      api.get("/api/contacts"),
      api.get("/api/templates"),
    ])
      .then(([s, c, t]) => {
        setSupplier(s);
        setContacts(c);
        setTemplates(t);
      })
      .catch(() => {});
  }, []);

  const supplyAmount = parseInt(amount || "0", 10);
  const vat = calcVat(supplyAmount, taxType);
  const total = calcTotal(supplyAmount, taxType);

  // ── 2겹: 입력 중 거래처 추천 ──
  const suggestions = useMemo(() => {
    if (selectedContactId) return [];
    const q = (buyer.corpName || "").trim();
    const qNum = digitsOnly(buyer.corpNum);
    if (q.length < 1 && qNum.length < 2) return [];
    return contacts
      .filter((c) => {
        const byName = q && (c.corpName || "").includes(q);
        const byNum = qNum.length >= 2 && digitsOnly(c.corpNum).includes(qNum);
        return byName || byNum;
      })
      .slice(0, 5);
  }, [buyer.corpName, buyer.corpNum, contacts, selectedContactId]);

  function pickContact(c) {
    setBuyer({
      corpName: c.corpName || "",
      corpNum: c.corpNum || "",
      ceoName: c.ceoName || "",
      addr: c.addr || "",
      bizType: c.bizType || "",
      bizClass: c.bizClass || "",
      email: c.email || "",
      tel: c.tel || "",
    });
    setSelectedContactId(c.id);
    setCorpState(null);
    // 3겹: 평소 거래(마지막 품목/금액) 자동 제안
    if (c.lastItem && !itemName) setItemName(c.lastItem);
    if (c.lastSupplyAmount && !amount) setAmount(String(c.lastSupplyAmount));
    setErrors({});
  }

  // ── 4겹: 템플릿 불러오기 ──
  function applyTemplate(t) {
    setBuyer({ ...emptyBuyer, ...t.buyer });
    setSelectedContactId(t.buyer?.id || "template");
    setItemName(t.itemName || "");
    setAmount(t.supplyAmount ? String(t.supplyAmount) : "");
    setMemo(t.memo || "");
    setCorpState(null);
    setErrors({});
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateBuyer(field, value) {
    setBuyer((b) => ({ ...b, [field]: value }));
    // 직접 수정하면 추천이 다시 뜨도록 선택 해제
    if (field === "corpName" || field === "corpNum") setSelectedContactId(null);
    // 사업자번호가 바뀌면 휴폐업 조회 결과는 무효화
    if (field === "corpNum") setCorpState(null);
  }

  // 공급받는자 사업자 휴·폐업 상태 조회
  async function checkCorp() {
    const num = digitsOnly(buyer.corpNum);
    if (num.length !== 10) {
      setCorpState({ success: false, state: "확인불가", message: "사업자등록번호 10자리를 먼저 입력해 주세요." });
      return;
    }
    setCorpChecking(true);
    try {
      const res = await api.get(`/api/corp-state?corpNum=${num}`);
      setCorpState(res);
    } catch {
      setCorpState({ success: false, state: "확인불가", message: "조회에 실패했습니다." });
    } finally {
      setCorpChecking(false);
    }
  }

  function resetForm() {
    setBuyer(emptyBuyer);
    setSelectedContactId(null);
    setItemName("");
    setAmount("");
    setMemo("");
    setWriteDate(toDateString(new Date()));
    setTaxType("과세");
    setPurposeType("청구");
    setCorpState(null);
    setErrors({});
    setResult(null);
  }

  function validate() {
    const e = {};
    if (!buyer.corpName.trim()) e.corpName = "공급받는 자의 상호를 입력해 주세요.";
    if (!isValidBizNo(buyer.corpNum))
      e.corpNum = "사업자등록번호 10자리를 정확히 입력해 주세요.";
    if (!buyer.ceoName.trim()) e.ceoName = "공급받는 자의 대표자명을 입력해 주세요.";
    if (!isValidEmail(buyer.email)) e.email = "이메일 형식을 다시 확인해 주세요.";
    if (!itemName.trim()) e.itemName = "품목을 입력해 주세요.";
    if (supplyAmount <= 0) e.amount = "공급가액을 입력해 주세요.";
    if (!writeDate) e.writeDate = "작성일자를 선택해 주세요.";
    else if (today && writeDate > today)
      e.writeDate = "작성일자는 오늘보다 미래일 수 없습니다.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function onClickIssue() {
    if (!supplier?.corpNum) return; // 공급자 정보 없으면 버튼 비활성
    if (validate()) setShowConfirm(true);
    else if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function doIssue() {
    setShowConfirm(false);
    setLoading(true);
    try {
      const res = await api.post("/api/invoices", {
        buyer: { ...buyer, corpNum: digitsOnly(buyer.corpNum) },
        items: [{ name: itemName, supplyAmount, vat }],
        supplyAmount,
        writeDate,
        taxType,
        purposeType,
        memo,
      });
      setResult(res);
      // 거래처 목록 갱신(자동 저장 반영)
      api.get("/api/contacts").then(setContacts).catch(() => {});
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setResult({ ok: false, message: err.message || "발행 중 문제가 발생했습니다." });
    } finally {
      setLoading(false);
    }
  }

  async function saveAsTemplate() {
    if (!buyer.corpName.trim() || supplyAmount <= 0) {
      alert("템플릿으로 저장하려면 거래처와 공급가액이 필요합니다.");
      return;
    }
    const name = `${buyer.corpName} · ${itemName || "품목"}`;
    const saved = await api.post("/api/templates", {
      name,
      buyer: { ...buyer, corpNum: digitsOnly(buyer.corpNum) },
      itemName,
      supplyAmount,
      memo,
    });
    setTemplates((t) => [...t, saved]);
    alert("자주 쓰는 거래로 저장했습니다. 다음부터 위에서 한 번에 불러올 수 있어요.");
  }

  const supplierMissing = supplier && !supplier.corpNum;

  // ── 발행 결과 화면 ──
  if (result) {
    return (
      <div className="page">
        {result.confirmed ? (
          <>
            <Banner type="success">{result.message}</Banner>
            <Card title="발행 완료 내역">
              <div className="summary-row">
                <span className="summary-label">공급받는 자</span>
                <span className="summary-value">
                  {result.invoice.buyer.corpName} ({formatBizNo(result.invoice.buyer.corpNum)})
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">국세청 승인번호</span>
                <span className="summary-value">{result.invoice.ntsConfirmNum}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">공급가액</span>
                <span className="summary-value">{formatMoney(result.invoice.supplyAmount)} 원</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">세액(10%)</span>
                <span className="summary-value">{formatMoney(result.invoice.vat)} 원</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">합계 금액</span>
                <span className="summary-value summary-total">
                  {formatMoney(result.invoice.total)} 원
                </span>
              </div>
            </Card>
            {result.savedContact && (
              <Banner type="success">
                이 거래처가 자동 저장되었습니다. 다음부터는 상호 몇 글자만 입력하면 바로
                불러올 수 있어요.
              </Banner>
            )}
          </>
        ) : (
          <Banner type="error">{result.message}</Banner>
        )}
        <div className="row-gap mt-lg">
          <Button variant="primary" size="xl" onClick={resetForm}>
            새 세금계산서 작성
          </Button>
          <Link href="/history" className="btn btn-ghost btn-xl">
            발행 내역 보기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      {loading && <Loading text="세금계산서를 발행하고 국세청 전송을 확인하는 중입니다..." />}

      <h1 className="page-title">세금계산서 발행</h1>
      <p className="page-subtitle">
        아래로 내려가며 차례대로 확인하시고, 맨 아래 파란 버튼을 누르시면 발행됩니다.
      </p>

      {supplierMissing && (
        <Banner type="warning">
          먼저 공급자(아버지) 사업자 정보를 등록해야 발행할 수 있습니다.{" "}
          <Link href="/settings" style={{ color: "inherit", fontWeight: 700 }}>
            설정에서 입력하기 →
          </Link>
        </Banner>
      )}

      {/* 템플릿 바로가기 (4겹: 반복 거래 한 번에 불러오기) */}
      {templates.length > 0 && (
        <Card title="⭐ 자주 쓰는 거래 (눌러서 한 번에 불러오기)">
          <div className="template-grid">
            {templates.map((t) => (
              <button key={t.id} className="template-btn" onClick={() => applyTemplate(t)}>
                <div className="template-star" aria-hidden="true">⭐</div>
                <div className="template-name">{t.name}</div>
                <div className="template-sub">
                  공급가액 {formatMoney(t.supplyAmount)} 원
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* ① 공급자 (아버지) */}
      <Card step="①" title="공급자 (보내는 사람)">
        {supplier?.corpNum ? (
          <div>
            <div className="summary-row">
              <span className="summary-label">상호 / 대표</span>
              <span className="summary-value">
                {supplier.corpName} / {supplier.ceoName}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-label">사업자등록번호</span>
              <span className="summary-value">{formatBizNo(supplier.corpNum)}</span>
            </div>
            <p className="muted mt-md">
              내 정보 수정은 <Link href="/settings">설정</Link> 에서 할 수 있습니다.
            </p>
          </div>
        ) : (
          <p className="muted">공급자 정보가 아직 없습니다.</p>
        )}
      </Card>

      {/* ② 공급받는 자 (거래처) */}
      <Card step="②" title="공급받는 자 (거래처)">
        <TextInput
          label="상호 (회사 이름)"
          required
          placeholder="예) 대한상사"
          value={buyer.corpName}
          onChange={(e) => updateBuyer("corpName", e.target.value)}
          error={errors.corpName}
          help="이름 몇 글자만 입력하면 아래에 저장된 거래처가 나옵니다."
        />

        {/* 2겹: 큰 추천 카드 */}
        {suggestions.length > 0 && (
          <div className="suggest-wrap">
            <div className="suggest-title">이 거래처인가요? 눌러서 한 번에 채우기</div>
            {suggestions.map((c) => (
              <button key={c.id} className="suggest-item" onClick={() => pickContact(c)}>
                <div className="suggest-name">{c.corpName}</div>
                <div className="suggest-sub">
                  사업자 {formatBizNo(c.corpNum)}
                  {c.ceoName ? ` · 대표 ${c.ceoName}` : ""}
                </div>
              </button>
            ))}
          </div>
        )}

        <TextInput
          label="사업자등록번호"
          required
          inputMode="numeric"
          placeholder="123-45-67890"
          value={formatBizNo(buyer.corpNum)}
          onChange={(e) => updateBuyer("corpNum", digitsOnly(e.target.value).slice(0, 10))}
          error={errors.corpNum}
        />

        {/* 사업자 휴·폐업 상태 확인 */}
        <div className="row-gap" style={{ alignItems: "center", marginBottom: "var(--space-lg)" }}>
          <Button variant="ghost" onClick={checkCorp} disabled={corpChecking}>
            {corpChecking ? "확인 중..." : "🔎 사업자 상태 확인"}
          </Button>
          {corpState && (
            <span
              className={`badge ${
                corpState.state === "정상"
                  ? "badge-success"
                  : corpState.state === "확인불가"
                  ? "badge-pending"
                  : "badge-fail"
              }`}
            >
              {corpState.state === "정상"
                ? "✅ 정상 사업자"
                : corpState.state === "휴업"
                ? "⏸️ 휴업 상태"
                : corpState.state === "폐업"
                ? "⚠️ 폐업 상태"
                : `ℹ️ ${corpState.message || "확인 불가"}`}
            </span>
          )}
        </div>

        <TextInput
          label="대표자명"
          required
          placeholder="예) 홍길동"
          value={buyer.ceoName}
          onChange={(e) => updateBuyer("ceoName", e.target.value)}
          error={errors.ceoName}
        />
        <TextInput
          label="이메일 (발행 사실 통보용, 선택)"
          inputMode="email"
          placeholder="예) buyer@company.com"
          value={buyer.email}
          onChange={(e) => updateBuyer("email", e.target.value)}
          error={errors.email}
        />
        <TextInput
          label="휴대폰번호 (문자 알림용, 선택)"
          inputMode="tel"
          placeholder="예) 010-1234-5678"
          value={buyer.tel}
          onChange={(e) => updateBuyer("tel", e.target.value)}
          help="입력해 두면 발행 후 [발행 내역]에서 문자로 알릴 수 있습니다."
        />
      </Card>

      {/* ③ 품목 / 금액 */}
      <Card step="③" title="품목과 금액">
        <TextInput
          label="작성일자 (공급한 날짜)"
          required
          type="date"
          value={writeDate}
          max={today || undefined}
          onChange={(e) => setWriteDate(e.target.value)}
          error={errors.writeDate}
          help="실제로 물건·서비스를 공급한 날짜입니다. 기본은 오늘이며, 필요하면 지난 날짜로 바꿀 수 있습니다."
        />
        <Select
          label="과세 형태"
          value={taxType}
          onChange={(e) => setTaxType(e.target.value)}
          options={["과세", "영세", "면세"]}
          help="보통은 '과세'입니다. 영세·면세는 세액이 0원으로 계산됩니다."
        />
        <Select
          label="영수 / 청구"
          value={purposeType}
          onChange={(e) => setPurposeType(e.target.value)}
          options={["청구", "영수"]}
          help="대금을 이미 받았으면 '영수', 앞으로 받을 거면 '청구'입니다."
        />
        <TextInput
          label="품목 (무엇을 공급했나요)"
          required
          placeholder="예) 부품 납품"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          error={errors.itemName}
        />
        <TextInput
          label="공급가액 (부가세 제외 금액)"
          required
          inputMode="numeric"
          amount
          placeholder="0"
          value={amount ? formatMoney(amount) : ""}
          onChange={(e) => setAmount(digitsOnly(e.target.value))}
          error={errors.amount}
          help="세액과 합계는 과세 형태에 따라 자동으로 계산됩니다."
        />
        <div className="summary-row">
          <span className="summary-label">
            세액 ({taxType === "과세" ? "10% 자동 계산" : `${taxType} · 0원`})
          </span>
          <span className="summary-value">{formatMoney(vat)} 원</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">합계 금액</span>
          <span className="summary-value summary-total">{formatMoney(total)} 원</span>
        </div>
        <TextArea
          label="비고 (선택)"
          placeholder="필요하면 메모를 남기세요."
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
      </Card>

      {/* ④ 최종 확인 */}
      <Card step="④" title="최종 확인">
        <div className="summary-row">
          <span className="summary-label">작성일</span>
          <span className="summary-value">{writeDate}</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">과세 형태 / 영수·청구</span>
          <span className="summary-value">{taxType} / {purposeType}</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">받는 거래처</span>
          <span className="summary-value">
            {buyer.corpName || "—"}
            {buyer.corpNum ? ` (${formatBizNo(buyer.corpNum)})` : ""}
          </span>
        </div>
        <div className="summary-row">
          <span className="summary-label">품목</span>
          <span className="summary-value">{itemName || "—"}</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">공급가액</span>
          <span className="summary-value">{formatMoney(supplyAmount)} 원</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">세액 ({taxType === "과세" ? "10%" : taxType})</span>
          <span className="summary-value">{formatMoney(vat)} 원</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">합계 금액</span>
          <span className="summary-value summary-total">{formatMoney(total)} 원</span>
        </div>
      </Card>

      <div className="row-gap">
        <Button
          variant="primary"
          size="xl"
          block
          onClick={onClickIssue}
          disabled={supplierMissing}
        >
          세금계산서 발행하기
        </Button>
      </div>
      <div className="row-gap mt-md">
        <Button variant="ghost" onClick={saveAsTemplate}>
          ⭐ 이 내용을 자주 쓰는 거래로 저장
        </Button>
        <Button variant="ghost" onClick={resetForm}>
          입력 내용 지우기
        </Button>
      </div>

      <ConfirmDialog
        open={showConfirm}
        title="정말 발행하시겠습니까?"
        confirmText="예, 발행합니다"
        cancelText="아니요, 더 볼게요"
        onConfirm={doIssue}
        onCancel={() => setShowConfirm(false)}
      >
        <p>
          <b>{buyer.corpName}</b> 에게 합계 <b>{formatMoney(total)} 원</b> 의 세금계산서를
          발행합니다. 발행 후에는 국세청으로 전송됩니다.
        </p>
      </ConfirmDialog>
    </div>
  );
}
