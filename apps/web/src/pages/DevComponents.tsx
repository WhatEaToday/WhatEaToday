import { useState, type ReactNode } from 'react';
import { Page } from '../components/layout/Page';
import { Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, ErrorState, ExpiryBadge, IconButton, Loading, Segmented, StatusIcon, TextField, Toast } from '../components/ui';
import { todayString } from '../lib/expiry';
import styles from './DevComponents.module.css';

/** 오늘 + n일 */
const day = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayString(d);
};

/**
 * 공통 컴포넌트 모아 보기 (개발용). 화면에는 링크가 없고 주소로만 연다: /dev/components
 * 개발 서버(npm run dev:web)에서만 열리고 배포된 웹에는 빠진다 (router.tsx)
 */
export default function DevComponentsPage() {
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(true);
  const [unit, setUnit] = useState('개');
  const [dialog, setDialog] = useState(false);
  const [toast, setToast] = useState(false);

  return (
    <Page title="공통 컴포넌트" back>
      <Section title="Button">
        <Button title="재료 추가하기" icon="＋" block />
        <Button title="부족한 재료 1개 장보기에 담기" icon="🛒" variant="outline" block />
        <Button title="가입하고 시작하기" disabled block />
        <Button title="저장" loading block />
        <div className={styles.row}>
          <Button title="로그인" variant="ghost" size="sm" />
          <Button title="회원가입" size="sm" />
        </div>
      </Section>

      <Section title="Badge / ExpiryBadge">
        <div className={styles.row}>
          <ExpiryBadge expiryDate={day(-2)} />
          <ExpiryBadge expiryDate={day(0)} />
          <ExpiryBadge expiryDate={day(1)} />
          <ExpiryBadge expiryDate={day(3)} />
          <ExpiryBadge expiryDate={day(12)} />
          <ExpiryBadge expiryDate={null} />
        </div>
        <div className={styles.row}>
          <Badge tone="danger">🔥 대파 곧 상해요</Badge>
          <Badge tone="success">✓ 가진 재료 5/5</Badge>
        </div>
      </Section>

      <Section title="IconButton / Checkbox">
        <div className={styles.row}>
          <IconButton label="찾기">🔍</IconButton>
          <Checkbox label="고르기" checked={checked} onChange={setChecked} />
          <Checkbox label="고르기" checked={!checked} onChange={(c) => setChecked(!c)} />
        </div>
      </Section>

      <Section title="Segmented">
        <Segmented label="단위" value={unit} onChange={setUnit} options={['개', 'g', 'ml', '모'].map((u) => ({ value: u, label: u }))} />
      </Section>

      <Section title="ConfirmDialog / Toast">
        <div className={styles.row}>
          <Button title="확인 창" variant="ghost" size="sm" onClick={() => setDialog(true)} />
          <Button title="알림" variant="ghost" size="sm" onClick={() => setToast(true)} />
        </div>
        <ConfirmDialog
          open={dialog}
          title="계란을 지울까요?"
          description="지우면 되돌릴 수 없어요."
          confirmLabel="삭제"
          onConfirm={() => setDialog(false)}
          onClose={() => setDialog(false)}
        />
        {toast ? <Toast message="재료 2개를 삭제했어요" onClose={() => setToast(false)} /> : null}
      </Section>

      <Section title="StatusIcon">
        <div className={styles.row}>
          <StatusIcon status="have" />
          <StatusIcon status="missing" />
        </div>
      </Section>

      <Section title="Card">
        <div className={styles.row}>
          <Card className={styles.ingredientCard}>
            <div className={styles.emoji}>🥬</div>
            <div className={styles.name}>대파</div>
            <div className={styles.meta}>1/2단 · 냉장</div>
            <ExpiryBadge expiryDate={day(1)} />
          </Card>
          <Card className={styles.ingredientCard} onClick={() => {}} label="두부">
            <div className={styles.emoji}>🧈</div>
            <div className={styles.name}>두부</div>
            <div className={styles.meta}>1모 · 냉장</div>
            <ExpiryBadge expiryDate={day(2)} />
          </Card>
        </div>
      </Section>

      <Section title="TextField">
        <TextField label="재료 이름" placeholder="예: 계란" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="이메일" type="email" defaultValue="jeonghyun@example.com" error="이미 가입된 이메일이에요" />
        <TextField
          label="비밀번호"
          type={show ? 'text' : 'password'}
          defaultValue="password"
          hint="8자 이상"
          right={
            <button type="button" className={styles.toggle} onClick={() => setShow((v) => !v)}>
              {show ? '숨기기' : '보기'}
            </button>
          }
        />
      </Section>

      <Section title="EmptyState">
        <EmptyState
          icon="🧊"
          title="냉장고가 비어 있어요"
          description={'가진 재료를 넣으면\n지금 만들 수 있는 요리를 추천해 드려요'}
          action={<Button title="재료 추가하기" icon="＋" block />}
        />
      </Section>

      <Section title="Loading / ErrorState">
        <div className={styles.box}>
          <Loading message="불러오는 중" />
        </div>
        <div className={styles.box}>
          <ErrorState onRetry={() => {}} />
        </div>
        <div className={styles.box}>
          <ErrorState message="레시피를 찾을 수 없어요" description="목록에서 다시 골라 주세요" />
        </div>
      </Section>
    </Page>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}
