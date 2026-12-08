// 하단 탭 아이콘 (피그마 Components > TabBar). 색은 글자색(currentColor)을 따른다.
// 아이콘 안쪽(data-fill)은 CSS에서 글자색으로 채운다.
const PATHS = {
  home: {
    fill: 'M4 10.2L12 4L20 10.2V19a2 2 0 0 1-2 2h-3.5v-5.5h-5V21H6a2 2 0 0 1-2-2V10.2Z',
    line: '',
  },
  fridge: {
    fill: 'M8 3h8a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 16 21H8a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 8 3Z',
    line: 'M5.5 10h13M9 6.2v1.6M9 13v3',
  },
  bowl: {
    fill: 'M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z',
    line: 'M9 8c0-1.4 1.2-1.6 1.2-3.2M13.5 8c0-1.4 1.2-1.6 1.2-3.2',
  },
  bag: {
    fill: 'M5 8h14l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5L5 8Z',
    line: 'M9 8V6.5a3 3 0 0 1 6 0V8',
  },
} as const;

export type TabIconName = keyof typeof PATHS;

export function TabIcon({ name, className }: { name: TabIconName; className?: string }) {
  const p = PATHS[name];
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path data-fill d={p.fill} />
      {p.line && <path d={p.line} data-inner={name === 'fridge' || undefined} />}
    </svg>
  );
}
