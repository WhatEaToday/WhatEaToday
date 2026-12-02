import { NavLink, Outlet } from 'react-router';
import styles from './TabLayout.module.css';

// ponytail: 아이콘은 A3(탭 아이콘)에서 피그마 아이콘으로 바꾼다.
const TABS = [
  { to: '/', label: '홈', icon: '🏠' },
  { to: '/fridge', label: '내 냉장고', icon: '🧊' },
  { to: '/recommend', label: '추천', icon: '🍳' },
  { to: '/shopping', label: '장보기', icon: '🛒' },
] as const;

/** 하단 탭 4개가 있는 화면들의 틀 */
export function TabLayout() {
  return (
    <>
      <main className={styles.main}>
        <Outlet />
      </main>
      <nav className={styles.tabBar} aria-label="주요 메뉴">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) => [styles.tab, isActive && styles.active].filter(Boolean).join(' ')}
          >
            <span className={styles.icon} aria-hidden>
              {tab.icon}
            </span>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
