import { promises as fs } from "fs";
import path from "path";

/**
 * 로컬 JSON 파일 저장소
 * - 아버지 PC 한 대에서만 쓰는 앱이므로 외부 DB 없이 data/ 폴더의 JSON 파일로 저장한다.
 * - 사람이 읽을 수 있어 백업/복원이 단순하다(파일 복사).
 * - 데이터가 커지면 동일 인터페이스로 SQLite 등으로 교체 가능.
 */

const DATA_DIR = path.join(process.cwd(), "data");

// 파일별 기본값(파일이 없을 때 사용)
const DEFAULTS = {
  "supplier.json": {
    corpNum: "", // 사업자등록번호
    corpName: "", // 상호
    ceoName: "", // 대표자명
    addr: "", // 주소
    bizType: "", // 업태
    bizClass: "", // 종목
    contactName: "", // 담당자명
    tel: "", // 전화
    email: "", // 이메일
  },
  "contacts.json": [],
  "templates.json": [],
  "invoices.json": [],
};

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function filePath(name) {
  return path.join(DATA_DIR, name);
}

/** 파일 전체를 읽는다. 없으면 기본값을 반환한다. */
export async function readFile(name) {
  try {
    const raw = await fs.readFile(filePath(name), "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      return structuredClone(DEFAULTS[name]);
    }
    throw err;
  }
}

/** 파일 전체를 쓴다(원자적 쓰기: 임시파일 → 교체). */
export async function writeFile(name, data) {
  await ensureDir();
  const target = filePath(name);
  const tmp = `${target}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmp, target);
  return data;
}

/** 간단한 고유 ID 생성(시간 기반 + 카운터). */
let _counter = 0;
export function newId(prefix = "id") {
  _counter = (_counter + 1) % 100000;
  const t = Date.now().toString(36);
  const c = _counter.toString(36).padStart(3, "0");
  return `${prefix}_${t}${c}`;
}

export { DATA_DIR, DEFAULTS };
