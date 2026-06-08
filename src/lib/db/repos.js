/* 저장소 접근 계층 — API 라우트와 발행 흐름이 공통으로 사용 */
import { readFile, writeFile, newId } from "./store";
import { digitsOnly } from "../utils/format";

/* ── 공급자(아버지 사업자 정보) ── */
export async function getSupplier() {
  return readFile("supplier.json");
}
export async function saveSupplier(data) {
  const current = await readFile("supplier.json");
  const merged = { ...current, ...data };
  await writeFile("supplier.json", merged);
  return merged;
}

/* ── 거래처 ── */
export async function listContacts() {
  return readFile("contacts.json");
}

/**
 * 거래처 등록/갱신 (사업자등록번호 기준으로 동일 거래처면 갱신).
 * 발행 성공 시 자동 저장에도 사용된다.
 * @param {object} c  거래처 정보
 * @param {object} [opts] { lastItem, lastSupplyAmount } 평소 거래 제안용
 */
export async function upsertContact(c, opts = {}) {
  const list = await readFile("contacts.json");
  const key = digitsOnly(c.corpNum);
  const now = new Date().toISOString();
  const idx = list.findIndex((x) => digitsOnly(x.corpNum) === key && key.length > 0);

  if (idx >= 0) {
    const prev = list[idx];
    list[idx] = {
      ...prev,
      ...c,
      id: prev.id,
      useCount: (prev.useCount || 0) + (opts.countUse ? 1 : 0),
      updatedAt: now,
      lastItem: opts.lastItem ?? prev.lastItem ?? "",
      lastSupplyAmount: opts.lastSupplyAmount ?? prev.lastSupplyAmount ?? 0,
      lastIssuedAt: opts.countUse ? now : prev.lastIssuedAt || null,
    };
    await writeFile("contacts.json", list);
    return list[idx];
  }

  const created = {
    id: newId("c"),
    ...c,
    useCount: opts.countUse ? 1 : 0,
    lastItem: opts.lastItem ?? "",
    lastSupplyAmount: opts.lastSupplyAmount ?? 0,
    lastIssuedAt: opts.countUse ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  list.push(created);
  await writeFile("contacts.json", list);
  return created;
}

export async function updateContact(id, patch) {
  const list = await readFile("contacts.json");
  const idx = list.findIndex((x) => x.id === id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...patch, id, updatedAt: new Date().toISOString() };
  await writeFile("contacts.json", list);
  return list[idx];
}

export async function deleteContact(id) {
  const list = await readFile("contacts.json");
  const next = list.filter((x) => x.id !== id);
  await writeFile("contacts.json", next);
  return next.length !== list.length;
}

/* ── 템플릿(반복 거래 즐겨찾기) ── */
export async function listTemplates() {
  return readFile("templates.json");
}
export async function addTemplate(t) {
  const list = await readFile("templates.json");
  const created = { id: newId("t"), createdAt: new Date().toISOString(), ...t };
  list.push(created);
  await writeFile("templates.json", list);
  return created;
}
export async function deleteTemplate(id) {
  const list = await readFile("templates.json");
  const next = list.filter((x) => x.id !== id);
  await writeFile("templates.json", next);
  return next.length !== list.length;
}

/* ── 발행 이력 ── */
export async function listInvoices() {
  const list = await readFile("invoices.json");
  // 최신순
  return [...list].sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1));
}
export async function getInvoice(id) {
  const list = await readFile("invoices.json");
  return list.find((x) => x.id === id) || null;
}
export async function addInvoice(inv) {
  const list = await readFile("invoices.json");
  const created = { id: newId("inv"), ...inv };
  list.push(created);
  await writeFile("invoices.json", list);
  return created;
}
export async function updateInvoice(id, patch) {
  const list = await readFile("invoices.json");
  const idx = list.findIndex((x) => x.id === id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...patch };
  await writeFile("invoices.json", list);
  return list[idx];
}
