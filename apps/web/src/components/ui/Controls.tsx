import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Button } from './Button';
import styles from './Controls.module.css';

/**
 * 동그란 아이콘 버튼 44 · 회색 바탕 (피그마 IconButton). 내 냉장고 검색·휴지통, 장보기 공유
 * 예: <IconButton label="공유하기" onClick={share}><svg .../></IconButton>
 */
export function IconButton({ label, children, ...rest }: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={styles.iconButton} aria-label={label} {...rest}>
      {children}
    </button>
  );
}

/**
 * 체크 칸 24 · 모서리 7 (피그마 Checkbox). 켜지면 초록 + 흰 체크
 * 진짜 <input type="checkbox">라서 키보드·화면 읽기가 그대로 된다
 */
export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <input
      type="checkbox"
      className={styles.checkbox}
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
    />
  );
}

/**
 * 묶음 버튼 48 · 모서리 12 (피그마 Segmented). 하나만 고르는 칸들
 * 예: <Segmented label="단위" options={[{ value: '개', label: '개' }]} value={unit} onChange={setUnit} />
 * value가 어느 칸과도 같지 않으면 아무 칸도 고른 모양이 아니다 (날짜를 직접 고른 유통기한)
 */
export function Segmented<T extends string | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={styles.seg} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * 아래 알림 48 · 모서리 14 (피그마 Toast). 4초 뒤 onClose. 되돌리기는 필요할 때만
 * 왼쪽 동그라미: icon이 없으면 초록 체크
 */
export function Toast({
  message,
  icon,
  action,
  onClose,
}: {
  message: string;
  icon?: ReactNode;
  action?: { label: string; onClick: () => void };
  onClose: () => void;
}) {
  // onClose가 렌더마다 새 함수여도 타이머가 다시 시작되지 않게 (부르는 쪽에서 key로 새 알림을 구분한다)
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const t = setTimeout(() => close.current(), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={styles.toast} role="status">
      <span className={styles.toastIcon} aria-hidden>
        {icon ?? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 8.3 3 3 6-6.6" />
          </svg>
        )}
      </span>
      <span className={styles.toastText}>{message}</span>
      {action ? (
        <button
          type="button"
          className={styles.toastAction}
          onClick={() => {
            action.onClick();
            onClose();
          }}
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

/**
 * 가운데 확인 창 (피그마 삭제 확인). 기본 <dialog>라 Esc로 닫히고 포커스가 안으로 들어간다.
 * 열리면 '취소'에 포커스: Enter 한 번에 지워지지 않게. 바깥(어두운 곳)을 눌러도 닫힌다
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  loading,
  error,
  confirmDisabled,
  children,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  loading?: boolean;
  error?: string;
  confirmDisabled?: boolean;
  /** 설명 아래에 넣을 내용 (레시피 상세 "만들었어요"의 다 쓴 재료 고르기) */
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // 처리 중(loading)에는 닫지 않는다: 닫았다 다시 열면 앞 요청 결과가 새 창을 건드린다
  const close = () => {
    if (!loading) onClose();
  };
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      // 브라우저가 창을 이미 닫았으면(onCancel을 넘는 경우) 화면 상태도 닫아 어긋나지 않게 한다
      onClose={onClose}
      onCancel={(e) => {
        if (loading) e.preventDefault(); // Esc
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={styles.dialogBody}>
        <h2 id={titleId} className={styles.dialogTitle}>
          {title}
        </h2>
        <p className={styles.dialogText}>{description}</p>
        {children}
        {error ? (
          <p className={styles.dialogError} role="alert">
            {error}
          </p>
        ) : null}
        <div className={styles.dialogActions}>
          <Button title={confirmLabel} variant="danger" block loading={loading} disabled={confirmDisabled} onClick={onConfirm} />
          <Button title="취소" variant="ghost" block data-cancel disabled={loading} onClick={close} />
        </div>
      </div>
    </dialog>
  );
}
