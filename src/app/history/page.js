"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Banner from "@/components/ui/Banner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { api } from "@/lib/client";
import { formatBizNo, formatMoney, formatDateTime } from "@/lib/utils/format";
import { interpretState, STATE } from "@/lib/popbill/states";

function StatusBadge({ stateCode }) {
  const info = interpretState(stateCode);
  const cls =
    info.kind === "success" ? "badge-success" : info.kind === "fail" ? "badge-fail" : "badge-pending";
  const icon = info.kind === "success" ? "✅" : info.kind === "fail" ? "⚠️" : "⏳";
  return (
    <span className={`badge ${cls}`}>
      <span aria-hidden="true">{icon}</span> {info.label}
    </span>
  );
}

export default function HistoryPage() {
  const [invoices, setInvoices] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState(null); // { type, text }
  const [cancelTarget, setCancelTarget] = useState(null); // 취소 확인 대상 발행건
  const [busyId, setBusyId] = useState(null);

  function reload() {
    return api
      .get("/api/invoices")
      .then(setInvoices)
      .catch(() => {})
      .finally(() => setLoaded(true));
  }

  useEffect(() => {
    reload();
  }, []);

  async function doCancel() {
    const inv = cancelTarget;
    setCancelTarget(null);
    if (!inv) return;
    setBusyId(inv.id);
    try {
      const res = await api.post(`/api/invoices/${inv.id}/cancel`, {});
      setMsg({ type: res.ok ? "success" : "error", text: res.message });
      await reload();
    } catch (e) {
      setMsg({ type: "error", text: e.message || "취소 중 문제가 발생했습니다." });
    } finally {
      setBusyId(null);
    }
  }

  async function doResend(inv) {
    setBusyId(inv.id);
    try {
      const res = await api.post(`/api/invoices/${inv.id}/resend`, {});
      setMsg({ type: res.ok ? "success" : "error", text: res.message });
    } catch (e) {
      setMsg({ type: "error", text: e.message || "재전송 중 문제가 발생했습니다." });
    } finally {
      setBusyId(null);
    }
  }

  async function doSendSms(inv) {
    setBusyId(inv.id);
    try {
      const res = await api.post(`/api/invoices/${inv.id}/sms`, {});
      setMsg({ type: res.ok ? "success" : "error", text: res.message });
    } catch (e) {
      setMsg({ type: "error", text: e.message || "문자 전송 중 문제가 발생했습니다." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">발행 내역</h1>
      <p className="page-subtitle">지금까지 발행한 세금계산서와 국세청 전송 상태를 확인할 수 있습니다.</p>

      {msg && <Banner type={msg.type}>{msg.text}</Banner>}

      {loaded && invoices.length === 0 ? (
        <div className="empty">아직 발행한 세금계산서가 없습니다.</div>
      ) : (
        invoices.map((inv) => {
          const canCancel = inv.stateCode === STATE.SENT_OK;
          const canResend = inv.stateCode === STATE.SENT_OK && inv.buyer?.email;
          const canSms = inv.stateCode === STATE.SENT_OK && inv.buyer?.tel;
          const cancelled = inv.stateCode === STATE.CANCELLED;
          return (
            <Card key={inv.id}>
              <div className="card-head" style={{ justifyContent: "space-between" }}>
                <h2 className="card-title">{inv.buyer?.corpName}</h2>
                <StatusBadge stateCode={inv.stateCode} />
              </div>
              <div className="summary-row">
                <span className="summary-label">작성일 / 발행시각</span>
                <span className="summary-value">{inv.writeDate} · {formatDateTime(inv.issuedAt)}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">사업자등록번호</span>
                <span className="summary-value">{formatBizNo(inv.buyer?.corpNum || "")}</span>
              </div>
              {(inv.taxType || inv.purposeType) && (
                <div className="summary-row">
                  <span className="summary-label">과세 형태 / 영수·청구</span>
                  <span className="summary-value">
                    {inv.taxType || "과세"} / {inv.purposeType || "청구"}
                  </span>
                </div>
              )}
              <div className="summary-row">
                <span className="summary-label">품목</span>
                <span className="summary-value">{inv.items?.[0]?.name || "—"}</span>
              </div>
              {inv.ntsConfirmNum && (
                <div className="summary-row">
                  <span className="summary-label">국세청 승인번호</span>
                  <span className="summary-value">{inv.ntsConfirmNum}</span>
                </div>
              )}
              <div className="summary-row">
                <span className="summary-label">합계 금액</span>
                <span className="summary-value summary-total">{formatMoney(inv.total)} 원</span>
              </div>

              {!cancelled && (
                <div className="row-gap mt-md">
                  <Link href={`/print/${inv.id}`} className="btn btn-ghost">
                    🖨️ 인쇄
                  </Link>
                  {canResend && (
                    <Button variant="ghost" onClick={() => doResend(inv)} disabled={busyId === inv.id}>
                      ✉️ 메일 재전송
                    </Button>
                  )}
                  {canSms && (
                    <Button variant="ghost" onClick={() => doSendSms(inv)} disabled={busyId === inv.id}>
                      💬 문자 전송
                    </Button>
                  )}
                  {canCancel && (
                    <Button variant="danger" onClick={() => setCancelTarget(inv)} disabled={busyId === inv.id}>
                      발행 취소
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })
      )}

      <ConfirmDialog
        open={!!cancelTarget}
        title="발행을 취소하시겠습니까?"
        confirmText="예, 발행을 취소합니다"
        cancelText="아니요"
        confirmVariant="danger"
        onConfirm={doCancel}
        onCancel={() => setCancelTarget(null)}
      >
        <p>
          <b>{cancelTarget?.buyer?.corpName}</b> 에게 발행한 세금계산서를 취소합니다. 취소 사실도
          국세청에 전송됩니다.
        </p>
      </ConfirmDialog>
    </div>
  );
}
