/**
 * 팝빌 전자세금계산서 상태코드 해석
 * 실제 팝빌의 stateCode 체계를 그대로 따른다.
 *  - 300 발행완료(아직 국세청 전송 전)
 *  - 600 국세청 전송대기/전송중
 *  - 603 국세청 전송성공 (← 이때 국세청 승인번호(ntsConfirmNum)가 부여됨)
 *  - 605 국세청 전송실패
 *  - 304/305 발행취소
 */
export const STATE = {
  ISSUED: 300,
  SENDING: 600,
  SENT_OK: 603,
  SENT_FAIL: 605,
  CANCELLED: 304,
};

/** 상태코드 → 사람이 읽을 한국어 라벨/분류 */
export function interpretState(stateCode) {
  switch (stateCode) {
    case STATE.SENT_OK:
      return { label: "국세청 전송 성공", kind: "success", final: true, ok: true };
    case STATE.ISSUED:
      return { label: "발행 완료 (국세청 전송 대기)", kind: "pending", final: false, ok: false };
    case STATE.SENDING:
      return { label: "국세청 전송 중", kind: "pending", final: false, ok: false };
    case STATE.SENT_FAIL:
      return { label: "국세청 전송 실패", kind: "fail", final: true, ok: false };
    case STATE.CANCELLED:
      return { label: "발행 취소됨", kind: "fail", final: true, ok: false };
    default:
      return { label: `알 수 없는 상태(${stateCode})`, kind: "pending", final: false, ok: false };
  }
}

/** 거래처 자동저장 가능 여부 = 국세청 전송 성공 + 승인번호 존재 */
export function isConfirmedSuccess(statusResult) {
  return (
    statusResult &&
    statusResult.stateCode === STATE.SENT_OK &&
    !!statusResult.ntsConfirmNum
  );
}
