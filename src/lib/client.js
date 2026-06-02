/* 클라이언트에서 API 라우트를 호출하는 작은 헬퍼 */

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok && data.ok === undefined) {
    throw new Error(data.message || data.error || "요청을 처리하지 못했습니다.");
  }
  return data;
}

export const api = {
  get: (url) => fetch(url, { cache: "no-store" }).then(handle),
  post: (url, body) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(handle),
  put: (url, body) =>
    fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(handle),
  del: (url) => fetch(url, { method: "DELETE" }).then(handle),
};
