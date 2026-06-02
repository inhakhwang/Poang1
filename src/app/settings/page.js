"use client";

import { useEffect, useRef, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Banner from "@/components/ui/Banner";
import { TextInput } from "@/components/ui/Field";
import { api } from "@/lib/client";
import { digitsOnly, formatBizNo, isValidBizNo } from "@/lib/utils/format";

export default function SettingsPage() {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    api.get("/api/supplier").then(setForm).catch(() => setForm({}));
  }, []);

  if (!form) return <div className="page">불러오는 중...</div>;

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  }

  async function save() {
    const e = {};
    if (!form.corpName?.trim()) e.corpName = "상호를 입력해 주세요.";
    if (!isValidBizNo(form.corpNum)) e.corpNum = "사업자등록번호 10자리를 정확히 입력해 주세요.";
    if (!form.ceoName?.trim()) e.ceoName = "대표자명을 입력해 주세요.";
    setErrors(e);
    if (Object.keys(e).length) return;
    await api.put("/api/supplier", { ...form, corpNum: digitsOnly(form.corpNum) });
    setSaved(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 백업 내보내기
  function exportBackup() {
    window.location.href = "/api/backup";
  }

  // 백업 복원
  async function onRestoreFile(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await api.post("/api/backup", data);
      setRestoreMsg({ type: "success", text: res.message || "복원했습니다." });
    } catch (err) {
      setRestoreMsg({ type: "error", text: "복원에 실패했습니다. 올바른 백업 파일인지 확인해 주세요." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">설정</h1>
      <p className="page-subtitle">공급자(아버지) 사업자 정보를 한 번 입력해 두면 매번 자동으로 채워집니다.</p>

      {saved && <Banner type="success">공급자 정보를 저장했습니다.</Banner>}

      <Card title="공급자 (내 사업자) 정보">
        <TextInput
          label="상호 (회사 이름)"
          required
          value={form.corpName || ""}
          onChange={(e) => set("corpName", e.target.value)}
          error={errors.corpName}
        />
        <TextInput
          label="사업자등록번호"
          required
          inputMode="numeric"
          placeholder="123-45-67890"
          value={formatBizNo(form.corpNum || "")}
          onChange={(e) => set("corpNum", digitsOnly(e.target.value).slice(0, 10))}
          error={errors.corpNum}
        />
        <TextInput
          label="대표자명"
          required
          value={form.ceoName || ""}
          onChange={(e) => set("ceoName", e.target.value)}
          error={errors.ceoName}
        />
        <TextInput label="사업장 주소" value={form.addr || ""} onChange={(e) => set("addr", e.target.value)} />
        <TextInput label="업태" value={form.bizType || ""} onChange={(e) => set("bizType", e.target.value)} />
        <TextInput label="종목" value={form.bizClass || ""} onChange={(e) => set("bizClass", e.target.value)} />
        <TextInput
          label="담당자명 (선택)"
          value={form.contactName || ""}
          onChange={(e) => set("contactName", e.target.value)}
          help="세금계산서에 표기할 담당자입니다. 비워두면 대표자명으로 들어갑니다."
        />
        <TextInput label="전화번호" inputMode="tel" value={form.tel || ""} onChange={(e) => set("tel", e.target.value)} />
        <TextInput label="이메일" inputMode="email" value={form.email || ""} onChange={(e) => set("email", e.target.value)} />
        <Button variant="primary" size="xl" block onClick={save} className="mt-md">
          저장하기
        </Button>
      </Card>

      <Card title="데이터 백업 / 복원">
        <p className="muted mt-md">
          거래처·발행내역 등 모든 데이터를 파일로 저장해 두면, 컴퓨터를 바꾸거나 문제가 생겨도
          안전하게 되살릴 수 있습니다.
        </p>
        {restoreMsg && <Banner type={restoreMsg.type}>{restoreMsg.text}</Banner>}
        <div className="row-gap mt-md">
          <Button variant="ghost" onClick={exportBackup}>
            💾 백업 파일 내보내기
          </Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            📂 백업 파일 불러오기
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={onRestoreFile}
            style={{ display: "none" }}
          />
        </div>
      </Card>
    </div>
  );
}
