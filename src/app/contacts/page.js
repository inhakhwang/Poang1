"use client";

import { useEffect, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Banner from "@/components/ui/Banner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { TextInput } from "@/components/ui/Field";
import { api } from "@/lib/client";
import { digitsOnly, formatBizNo, formatMoney, isValidBizNo } from "@/lib/utils/format";

const emptyForm = { corpName: "", corpNum: "", ceoName: "", email: "", tel: "", addr: "" };

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // 거래처 id 또는 "new"
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [toDelete, setToDelete] = useState(null);
  const [msg, setMsg] = useState(null);

  function reload() {
    api.get("/api/contacts").then(setContacts).catch(() => {});
  }
  useEffect(reload, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    const qn = digitsOnly(query);
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        (c.corpName || "").includes(q) ||
        (qn.length >= 2 && digitsOnly(c.corpNum).includes(qn))
    );
  }, [contacts, query]);

  function startNew() {
    setForm(emptyForm);
    setErrors({});
    setEditing("new");
  }
  function startEdit(c) {
    setForm({
      corpName: c.corpName || "",
      corpNum: c.corpNum || "",
      ceoName: c.ceoName || "",
      email: c.email || "",
      tel: c.tel || "",
      addr: c.addr || "",
    });
    setErrors({});
    setEditing(c.id);
  }
  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function save() {
    const e = {};
    if (!form.corpName.trim()) e.corpName = "상호를 입력해 주세요.";
    if (!isValidBizNo(form.corpNum)) e.corpNum = "사업자등록번호 10자리를 정확히 입력해 주세요.";
    setErrors(e);
    if (Object.keys(e).length) return;

    const payload = { ...form, corpNum: digitsOnly(form.corpNum) };
    if (editing === "new") {
      await api.post("/api/contacts", payload);
      setMsg("거래처를 추가했습니다.");
    } else {
      await api.put(`/api/contacts/${editing}`, payload);
      setMsg("거래처 정보를 수정했습니다.");
    }
    setEditing(null);
    reload();
  }

  async function confirmDelete() {
    await api.del(`/api/contacts/${toDelete.id}`);
    setToDelete(null);
    setMsg("거래처를 삭제했습니다.");
    reload();
  }

  return (
    <div className="page">
      <h1 className="page-title">거래처</h1>
      <p className="page-subtitle">자주 거래하는 업체를 저장해 두면 발행할 때 한 번에 불러올 수 있습니다.</p>

      {msg && <Banner type="success">{msg}</Banner>}

      <div className="row-gap mt-md" style={{ marginBottom: "var(--space-lg)" }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <input
            className="input"
            placeholder="🔍 상호 또는 사업자번호로 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="거래처 검색"
          />
        </div>
        <Button variant="primary" onClick={startNew}>
          + 새 거래처 추가
        </Button>
      </div>

      {editing && (
        <Card title={editing === "new" ? "새 거래처 추가" : "거래처 수정"}>
          <TextInput label="상호" required value={form.corpName} onChange={(e) => set("corpName", e.target.value)} error={errors.corpName} />
          <TextInput
            label="사업자등록번호"
            required
            inputMode="numeric"
            placeholder="123-45-67890"
            value={formatBizNo(form.corpNum)}
            onChange={(e) => set("corpNum", digitsOnly(e.target.value).slice(0, 10))}
            error={errors.corpNum}
          />
          <TextInput label="대표자명" value={form.ceoName} onChange={(e) => set("ceoName", e.target.value)} />
          <TextInput label="이메일" inputMode="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          <TextInput
            label="휴대폰번호 (문자 알림용)"
            inputMode="tel"
            placeholder="예) 010-1234-5678"
            value={form.tel}
            onChange={(e) => set("tel", e.target.value)}
            help="저장해 두면 발행할 때 자동으로 채워지고, 발행 후 문자 알림을 보낼 수 있습니다."
          />
          <TextInput label="주소" value={form.addr} onChange={(e) => set("addr", e.target.value)} />
          <div className="row-gap mt-md">
            <Button variant="primary" onClick={save}>저장</Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>취소</Button>
          </div>
        </Card>
      )}

      {filtered.length === 0 ? (
        <div className="empty">저장된 거래처가 없습니다. 세금계산서를 발행하면 자동으로 추가됩니다.</div>
      ) : (
        filtered.map((c) => (
          <div key={c.id} className="list-item">
            <div className="list-item-main">
              <div className="list-item-name">{c.corpName}</div>
              <div className="list-item-sub">
                사업자 {formatBizNo(c.corpNum)}
                {c.ceoName ? ` · 대표 ${c.ceoName}` : ""}
                {c.tel ? ` · 📱 ${c.tel}` : ""}
                {c.useCount ? ` · 발행 ${c.useCount}회` : ""}
                {c.lastSupplyAmount ? ` · 최근 ${formatMoney(c.lastSupplyAmount)}원` : ""}
              </div>
            </div>
            <div className="list-actions">
              <Button variant="ghost" onClick={() => startEdit(c)}>수정</Button>
              <Button variant="danger" onClick={() => setToDelete(c)}>삭제</Button>
            </div>
          </div>
        ))
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="거래처를 삭제할까요?"
        confirmText="예, 삭제합니다"
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p><b>{toDelete?.corpName}</b> 거래처를 목록에서 삭제합니다. 발행 내역은 그대로 남습니다.</p>
      </ConfirmDialog>
    </div>
  );
}
