import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import styles from './Page.module.css';

type Props = {
  title: string;
  /** 제목 오른쪽 (예: 홈의 로그인·회원가입 버튼, 검색 버튼) */
  right?: ReactNode;
  /** 뒤로 가기 버튼 표시 (레시피 상세, 로그인처럼 탭이 없는 화면) */
  back?: boolean;
  /** 작은 제목을 가운데에 (피그마 상단 바: 재료 추가·수정처럼 탭 위로 열리는 화면) */
  small?: boolean;
  children: ReactNode;
};

/** 화면 하나의 기본 틀: 제목 줄 + 내용 (좌우 여백 16) */
export function Page({ title, right, back, small, children }: Props) {
  const navigate = useNavigate();
  const backButton = back ? (
    <button type="button" className={styles.back} onClick={() => navigate(-1)} aria-label="뒤로 가기">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M18.5 5 9.5 14l9 9" />
      </svg>
    </button>
  ) : null;
  if (small) {
    return (
      <div className={styles.page}>
        <header className={styles.smallHeader}>
          <span>{backButton}</span>
          <h1 className={styles.smallTitle}>{title}</h1>
          <span className={styles.right}>{right}</span>
        </header>
        {children}
      </div>
    );
  }
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          {backButton}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {right}
      </header>
      {children}
    </div>
  );
}
