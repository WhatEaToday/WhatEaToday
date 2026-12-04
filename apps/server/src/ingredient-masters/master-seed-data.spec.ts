import { MASTER_SEED } from './master-seed-data.js';

// 시드 목록 오타를 DB에 넣기 전에 잡는다 (DB unique 오류는 어느 줄이 틀렸는지 알려 주지 않는다)
describe('마스터 재료 시드 데이터', () => {
  const names = MASTER_SEED.map((m) => m.name);
  const allNames = MASTER_SEED.flatMap((m) => [m.name, ...m.aliases]);

  it('이름·별칭은 앞뒤 공백 없는 1~30자', () => {
    const bad = allNames.filter(
      (n) => n !== n.trim() || n.length === 0 || n.length > 30,
    );
    expect(bad).toEqual([]);
  });

  it('이름과 별칭이 통틀어 겹치지 않는다 (한 이름은 한 재료로만 바뀐다)', () => {
    const dup = allNames.filter((n, i) => allNames.indexOf(n) !== i);
    expect(dup).toEqual([]);
  });

  it('별칭에 자기 이름을 넣지 않는다 (시드가 자동으로 넣는다)', () => {
    const self = MASTER_SEED.filter((m) => m.aliases.includes(m.name));
    expect(self.map((m) => m.name)).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
  });

  it('보관 일수는 null이거나 1~365 정수', () => {
    const bad = MASTER_SEED.filter(
      (m) =>
        m.shelfDays !== null &&
        !(
          Number.isInteger(m.shelfDays) &&
          m.shelfDays >= 1 &&
          m.shelfDays <= 365
        ),
    );
    expect(bad.map((m) => m.name)).toEqual([]);
  });
});
