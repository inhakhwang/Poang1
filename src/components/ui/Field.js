"use client";

import { useId } from "react";

/** 라벨이 필드 위에 오는 입력 컴포넌트. error 가 있으면 빨간 테두리 + 안내문. */
export function Field({ label, required, help, error, children }) {
  return (
    <div className="field">
      <label className="field-label">
        {label}
        {required && <span className="field-required" aria-hidden="true">*</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          <span aria-hidden="true">⚠️</span> {error}
        </p>
      ) : help ? (
        <p className="field-help">{help}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ label, required, help, error, amount, className = "", ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
        {required && <span className="field-required" aria-hidden="true">*</span>}
      </label>
      <input
        id={id}
        className={`input ${amount ? "input-amount" : ""} ${error ? "invalid" : ""} ${className}`}
        aria-invalid={error ? "true" : "false"}
        {...rest}
      />
      {error ? (
        <p className="field-error" role="alert">
          <span aria-hidden="true">⚠️</span> {error}
        </p>
      ) : help ? (
        <p className="field-help">{help}</p>
      ) : null}
    </div>
  );
}

export function TextArea({ label, help, error, className = "", ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={`textarea ${error ? "invalid" : ""} ${className}`}
        {...rest}
      />
      {help && <p className="field-help">{help}</p>}
    </div>
  );
}
