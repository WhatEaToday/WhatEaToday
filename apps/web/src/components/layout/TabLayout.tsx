import { NavLink, Outlet } from 'react-router';
import { TabIcon } from './TabIcon';
import styles from './TabLayout.module.css';

const TABS = [
  { to: '/', label: '홈', icon: 'home' },
  { to: '/fridge', label: '내 냉장고', icon: 'fridge' },
  { to: '/recommend', label: '추천', icon: 'bowl' },
  { to: '/shopping', label: '장보기', icon: 'bag' },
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
            <TabIcon name={tab.icon} className={styles.icon} />
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
