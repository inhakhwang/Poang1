import { NextResponse } from "next/server";
import { readFile, writeFile } from "@/lib/db/store";

export const dynamic = "force-dynamic";

const FILES = ["supplier.json", "contacts.json", "templates.json", "invoices.json"];

// 전체 데이터 내보내기(백업) — 브라우저에서 파일로 저장
export async function GET() {
  const out = { _app: "Poang1", _version: 1, exportedAt: new Date().toISOString() };
  for (const f of FILES) {
    out[f.replace(".json", "")] = await readFile(f);
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="poang1-backup.json"',
    },
  });
}

// 백업 파일 가져오기(복원)
export async function POST(req) {
  const body = await req.json();
  if (body._app !== "Poang1") {
    return NextResponse.json(
      { ok: false, message: "올바른 Poang1 백업 파일이 아닙니다." },
      { status: 400 }
    );
  }
  for (const f of FILES) {
    const key = f.replace(".json", "");
    if (body[key] !== undefined) {
      await writeFile(f, body[key]);
    }
  }
  return NextResponse.json({ ok: true, message: "백업을 복원했습니다." });
}
