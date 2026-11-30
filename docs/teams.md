# Teams 연동

Teams에서 두 가지를 받는다.

| 무엇 | 어떻게 | 채널 |
|---|---|---|
| **매일 스탠드업 글** (평일 오전 9시) | GitHub Actions가 Teams 웹후크로 올림 (`.github/workflows/standup.yml`) | 스탠드업 |
| **PR·이슈 알림** | Teams의 GitHub 앱 | GitHub 알림 |

처음 한 번 아래 설정을 하면 된다. 1~2는 Teams 채널 소유자, 3은 GitHub 저장소 관리자가 한다.

---

## 1. 스탠드업 채널에 웹후크 만들기

1. Teams에서 팀에 **스탠드업** 채널을 만든다.
2. 채널 이름 옆 **···** → **워크플로(Workflows)** 를 누른다.
3. 템플릿 **"웹후크 요청이 수신되면 채널에 게시"** (Post to a channel when a webhook request is received)를 고른다.
4. 이름은 `WhatEatToday 스탠드업`, 게시할 팀과 채널은 방금 만든 스탠드업 채널로 정하고 **워크플로 추가**를 누른다.
5. 마지막 화면에 나오는 **URL을 복사**한다. 이 URL을 아는 사람은 누구나 채널에 글을 올릴 수 있으니 **채팅이나 코드에 붙이지 않는다.**

## 2. GitHub에 웹후크 URL 넣기

1. GitHub 저장소 → **Settings** → **Secrets and variables** → **Actions**
2. **New repository secret**
   - Name: `TEAMS_WEBHOOK_URL`
   - Secret: 1에서 복사한 URL
3. **Add secret**

## 3. 바로 보내 보기

1. 저장소 → **Actions** → 왼쪽 **스탠드업 알림** → **Run workflow** → **Run workflow**
2. 1분쯤 뒤 스탠드업 채널에 글이 올라오면 끝이다.
3. 안 올라오면 실행 기록을 열어 로그를 본다. `TEAMS_WEBHOOK_URL 시크릿이 없어 건너뜁니다`가 보이면 2를 다시 확인한다.

이후로는 **평일 오전 9시**에 자동으로 올라온다(GitHub 사정으로 몇 분 늦을 수 있다).

## 4. PR·이슈 알림 받기 (GitHub 앱)

1. Teams 왼쪽 **앱** → **GitHub** 검색 → **추가** → **GitHub 알림** 채널에 추가
2. 그 채널에서 아래를 차례로 보낸다.
   ```
   @GitHub signin
   @GitHub subscribe WhatEaToday/WhatEaToday
   ```
3. 커밋 알림까지 오면 너무 많으니 끈다.
   ```
   @GitHub unsubscribe WhatEaToday/WhatEaToday commits
   ```

조직 정책 때문에 GitHub 앱을 추가할 수 없으면, Teams 관리자에게 허용을 요청하거나 이 단계는 건너뛰고 GitHub 이메일 알림을 쓴다.

---

## 스탠드업 규칙

매일 오전 9시에 이런 글이 올라온다.

> **📋 2026-12-01 스탠드업**
> 이 글에 댓글로 남겨 주세요 (10시 전까지)
> **어제 한 일** / **오늘 할 일** / **막힌 것**
>
> 어제 머지된 PR · 리뷰 기다리는 PR · 담당자별 열린 이슈 (GitHub에서 자동으로 모음)

- 각자 **10시 전까지 댓글**로 세 줄을 단다.
  ```
  어제 한 일: B4 재료 API 머지 (#12)
  오늘 할 일: B5 레시피 수집 스크립트
  막힌 것: 식품안전나라 API 키 발급 대기
  ```
- 할 일은 이슈 번호나 [tasks.md](tasks.md)의 번호(B4, A2, F1 …)로 쓴다.
- **막힌 것**이 있으면 팀장이 그날 안에 관련된 사람을 붙인다. 하루 넘게 막혀 있으면 안 된다.
- "리뷰 기다리는 PR"에 내 이름이 있으면 그날 오전 안에 리뷰한다.
- 주말·공휴일에는 올라오지 않는다(공휴일은 그냥 무시).

## 바꾸고 싶을 때

| 바꿀 것 | 고칠 곳 |
|---|---|
| 올라오는 시간 | `.github/workflows/standup.yml`의 `cron` (UTC 기준. 한국 9시 = `0 0 * * 1-5`) |
| 글 내용 | `.github/scripts/standup.sh` |
| 올라오는 채널 | Teams에서 웹후크를 새로 만들고 `TEAMS_WEBHOOK_URL` 시크릿 값 교체 |
| 잠시 멈추기 | Actions → 스탠드업 알림 → **···** → **Disable workflow** |
