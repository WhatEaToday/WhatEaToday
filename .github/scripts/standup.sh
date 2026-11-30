#!/usr/bin/env bash
# 평일 아침 Teams 채널에 스탠드업 글을 올린다.
# - 어제 머지된 PR, 리뷰 기다리는 PR, 담당자별 열린 이슈를 GitHub에서 모아 붙인다
# - 팀원은 이 글에 "어제 한 일 / 오늘 할 일 / 막힌 것"을 댓글로 단다
# 필요한 환경변수: TEAMS_WEBHOOK_URL, GH_TOKEN, REPO (owner/name)
set -euo pipefail

if [ -z "${TEAMS_WEBHOOK_URL:-}" ]; then
  echo "TEAMS_WEBHOOK_URL 시크릿이 없어 건너뜁니다. docs/teams.md를 보고 설정하세요."
  exit 0
fi

TODAY=$(TZ=Asia/Seoul date +%F)
# 월요일이면 금요일 이후, 아니면 어제 이후
if [ "$(TZ=Asia/Seoul date +%u)" = "1" ]; then
  SINCE=$(TZ=Asia/Seoul date -d '3 days ago' +%F)
else
  SINCE=$(TZ=Asia/Seoul date -d 'yesterday' +%F)
fi

merged=$(gh api -X GET search/issues \
  -f q="repo:$REPO is:pr is:merged merged:>=$SINCE" -f per_page=30 \
  --jq '[.items[] | "- #\(.number) \(.title) (@\(.user.login))"] | join("\n")')
review=$(gh api -X GET "repos/$REPO/pulls" -f state=open -f per_page=30 \
  --jq '[.[] | select(.draft | not) | "- #\(.number) \(.title) (@\(.user.login))"] | join("\n")')
issues=$(gh api -X GET "repos/$REPO/issues" -f state=open -f per_page=100 \
  --jq '[.[] | select(.pull_request | not)
         | {who: (.assignees | map("@" + .login) | join(", ")), t: "#\(.number) \(.title)"}
         | if .who == "" then .who = "담당자 없음" else . end]
        | group_by(.who) | map("- **\(.[0].who)**: " + (map(.t) | join(", "))) | join("\n")')

[ -n "$merged" ] || merged="- 없음"
[ -n "$review" ] || review="- 없음"
[ -n "$issues" ] || issues="- 없음"

body=$(jq -n \
  --arg title "📋 $TODAY 스탠드업" \
  --arg guide $'이 글에 **댓글**로 남겨 주세요 (10시 전까지)\n\n**어제 한 일**\n- \n\n**오늘 할 일**\n- \n\n**막힌 것**\n- 없음' \
  --arg merged "$merged" --arg review "$review" --arg issues "$issues" \
  --arg url "https://github.com/$REPO" '
{
  type: "message",
  attachments: [{
    contentType: "application/vnd.microsoft.card.adaptive",
    content: {
      "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
      type: "AdaptiveCard",
      version: "1.4",
      body: [
        {type: "TextBlock", text: $title, weight: "Bolder", size: "Large"},
        {type: "TextBlock", text: $guide, wrap: true},
        {type: "TextBlock", text: "어제 머지된 PR", weight: "Bolder", spacing: "Large"},
        {type: "TextBlock", text: $merged, wrap: true},
        {type: "TextBlock", text: "리뷰 기다리는 PR", weight: "Bolder"},
        {type: "TextBlock", text: $review, wrap: true},
        {type: "TextBlock", text: "담당자별 열린 이슈", weight: "Bolder"},
        {type: "TextBlock", text: $issues, wrap: true}
      ],
      actions: [{type: "Action.OpenUrl", title: "GitHub 열기", url: $url}]
    }
  }]
}')

curl -fsS -X POST -H 'Content-Type: application/json' -d "$body" "$TEAMS_WEBHOOK_URL" >/dev/null
echo "Teams에 스탠드업 글을 올렸습니다."
