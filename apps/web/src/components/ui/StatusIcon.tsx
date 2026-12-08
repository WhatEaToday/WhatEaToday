import styles from './StatusIcon.module.css';

/**
 * 재료가 있는지 보여 주는 동그라미 (피그마 StatusIcon).
 * have: 초록 ✓ (있음·기본 재료), missing: 빨강 ✗ (없음)
 * 글자가 없어서 화면 읽기 앱용 이름(label)을 붙인다.
 * 예: <StatusIcon status={owned ? 'have' : 'missing'} />
 */
export function StatusIcon({ status, label }: { status: 'have' | 'missing'; label?: string }) {
  const have = status === 'have';
  return (
    <span className={`${styles.icon} ${have ? styles.have : styles.missing}`} role="img" aria-label={label ?? (have ? '있음' : '없음')}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={have ? 'M1 6.3 4.5 9.8 11 2.2' : 'M2 2l8 8M10 2l-8 8'} />
      </svg>
    </span>
  );
}
