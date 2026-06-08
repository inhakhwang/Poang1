"use client";

import Button from "./Button";

/** 중요 액션 전 확인 다이얼로그. */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmText = "예, 진행합니다",
  cancelText = "아니요",
  confirmVariant = "primary",
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog">
        <h2 className="dialog-title">{title}</h2>
        <div className="dialog-body">{children}</div>
        <div className="dialog-actions">
          <Button variant="ghost" onClick={onCancel}>
            {cancelText}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
