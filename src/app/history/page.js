"use client";

import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { api } from "@/lib/client";
import { formatBizNo, formatMoney, formatDateTime } from "@/lib/utils/format";
import { interpretState } from "@/lib/popbill/states";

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

  useEffect(() => {
    api
      .get("/api/invoices")
      .then(setInvoices)
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  return (
    <div className="page">
      <h1 className="page-title">발행 내역</h1>
      <p className="page-subtitle">지금까지 발행한 세금계산서와 국세청 전송 상태를 확인할 수 있습니다.</p>

      {loaded && invoices.length === 0 ? (
        <div className="empty">아직 발행한 세금계산서가 없습니다.</div>
      ) : (
        invoices.map((inv) => (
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
          </Card>
        ))
      )}
    </div>
  );
}
