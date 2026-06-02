"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { api } from "@/lib/client";
import { formatBizNo, formatMoney } from "@/lib/utils/format";
import { interpretState as interpState } from "@/lib/popbill/states";

export default function PrintInvoicePage() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [supplier, setSupplier] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/api/invoices/${id}`), api.get("/api/supplier")])
      .then(([inv, sup]) => {
        setInvoice(inv);
        setSupplier(sup);
      })
      .catch(() => setError(true));
  }, [id]);

  if (error) return <div className="page"><p>발행 건을 찾을 수 없습니다.</p><Link href="/history">← 발행 내역으로</Link></div>;
  if (!invoice || !supplier) return <div className="page">불러오는 중...</div>;

  const state = interpState(invoice.stateCode);

  return (
    <div className="page print-page">
      {/* 화면에서만 보이는 조작 줄 (인쇄 시 숨김) */}
      <div className="row-gap no-print" style={{ marginBottom: 24 }}>
        <Button variant="primary" size="xl" onClick={() => window.print()}>
          🖨️ 인쇄하기
        </Button>
        <Link href="/history" className="btn btn-ghost btn-xl">← 발행 내역으로</Link>
      </div>

      <div className="tax-doc">
        <h1 className="tax-doc-title">전자세금계산서</h1>
        <div className="tax-meta">
          <span>국세청 승인번호: <b>{invoice.ntsConfirmNum || "—"}</b></span>
          <span>상태: <b>{invoice.stateLabel || state.label}</b></span>
        </div>

        <div className="tax-grid">
          <div className="tax-box">
            <div className="tax-box-title">공급자</div>
            <TaxField label="등록번호" value={formatBizNo(supplier.corpNum || "")} />
            <TaxField label="상호" value={supplier.corpName} />
            <TaxField label="대표자" value={supplier.ceoName} />
            <TaxField label="사업장 주소" value={supplier.addr} />
            <TaxField label="업태 / 종목" value={[supplier.bizType, supplier.bizClass].filter(Boolean).join(" / ")} />
          </div>
          <div className="tax-box">
            <div className="tax-box-title">공급받는 자</div>
            <TaxField label="등록번호" value={formatBizNo(invoice.buyer?.corpNum || "")} />
            <TaxField label="상호" value={invoice.buyer?.corpName} />
            <TaxField label="대표자" value={invoice.buyer?.ceoName} />
            <TaxField label="사업장 주소" value={invoice.buyer?.addr} />
            <TaxField label="업태 / 종목" value={[invoice.buyer?.bizType, invoice.buyer?.bizClass].filter(Boolean).join(" / ")} />
          </div>
        </div>

        <div className="tax-meta">
          <span>작성일자: <b>{invoice.writeDate}</b></span>
          <span>과세형태: <b>{invoice.taxType || "과세"}</b></span>
          <span>영수/청구: <b>{invoice.purposeType || "청구"}</b></span>
        </div>

        <table className="tax-table">
          <thead>
            <tr>
              <th style={{ textAlign: "left" }}>품목</th>
              <th style={{ textAlign: "right" }}>공급가액</th>
              <th style={{ textAlign: "right" }}>세액</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{invoice.items?.[0]?.name || "—"}</td>
              <td style={{ textAlign: "right" }}>{formatMoney(invoice.supplyAmount)} 원</td>
              <td style={{ textAlign: "right" }}>{formatMoney(invoice.vat)} 원</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td style={{ textAlign: "right", fontWeight: 700 }}>합계 금액</td>
              <td colSpan={2} style={{ textAlign: "right", fontWeight: 700, fontSize: 24 }}>
                {formatMoney(invoice.total)} 원
              </td>
            </tr>
          </tfoot>
        </table>

        {invoice.memo && (
          <div className="tax-memo"><b>비고:</b> {invoice.memo}</div>
        )}
      </div>
    </div>
  );
}

function TaxField({ label, value }) {
  return (
    <div className="tax-row">
      <span className="tax-row-label">{label}</span>
      <span className="tax-row-value">{value || "—"}</span>
    </div>
  );
}
