/**
 * 게스트 ID (tasks.md "웹이 처음 열릴 때 POST /users/guest로 한 번만 받아 저장").
 * 브라우저 저장소에 두고 모든 요청에 X-User-Id로 보낸다. 서버가 모른다고 하면(401) 지우고 다시 받는다.
 */
export const GUEST_KEY = 'whateatoday.guestId';
let pending: Promise<string> | null = null;

/** 저장된 ID를 준다. 없으면 issue()로 받아 저장한다. 동시에 여러 번 불러도 발급 요청은 하나다. */
export function getGuestId(issue: () => Promise<string>): Promise<string> {
  const saved = localStorage.getItem(GUEST_KEY);
  if (saved) return Promise.resolve(saved);
  pending ??= issue()
    .then((id) => {
      localStorage.setItem(GUEST_KEY, id);
      return id;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** 서버가 모르는 ID를 지운다. 그 사이 다른 요청이 새로 받아 둔 ID는 지우지 않는다. */
export function forgetGuestId(id: string): void {
  if (localStorage.getItem(GUEST_KEY) === id) localStorage.removeItem(GUEST_KEY);
}
