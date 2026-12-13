/** 식품안전나라 COOKRCP01 원문을 레시피 재료·조리 순서로 바꾸는 순수 함수들 (backend.md 식품안전나라 원문 모양) */

export interface ParsedPart {
  /** 손질법·설명을 뗀 이름. 표준 이름으로 바꾸기(정규화)는 저장할 때 한다 */
  name: string;
  amount: string;
  /** 원문 조각 그대로. 규칙을 고친 뒤 다시 정규화할 때 쓴다 */
  raw: string;
}

const FRACTION = '½⅓⅔¼¾⅛';
const WORD_AMOUNT = '약간|조금|적당량|적량|소량|한\\s?줌|한\\s?꼬집';
const AMOUNT = `(?:\\d|[${FRACTION}]|${WORD_AMOUNT})`;
// "다진 마늘 2g(1/3작은술)" → 이름 "다진 마늘", 분량 "2g(1/3작은술)".
// 이름에는 닫힌 괄호만 허용한다: "물(250g)"의 괄호 안 숫자를 분량 시작으로 잡지 않게
const NAME_THEN_AMOUNT = new RegExp(
  // 이름 끝은 숫자·점이 아니어야 한다: "황태(채) 15g"을 "황태(채) 1" + "5g"로 자르지 않게
  `^((?:[^()]|\\([^()]*\\))*?(?:[^\\s()\\d.]|\\([^()]*\\)))\\s*(${AMOUNT}.*)$`,
);
// "표고버섯(3g)" → 이름 "표고버섯", 분량 "3g"
const NAME_PAREN_AMOUNT = new RegExp(`^(.+?)\\(\\s*(${AMOUNT}[^()]*)\\)?$`);
// 줄 앞의 소제목: "재료 다진 돼지고기(50g)", "고기 밑간 다진 파(5g)"
const HEADER =
  /^(?:주재료|부재료|필수\s?재료|재료|고기\s?밑간|밑간|양념장|양념|소스|고명|육수|드레싱|반죽|토핑)\s+/;
const PREP =
  /^(?:곱게\s)?(?:다진|채\s?썬|송송\s?썬|썬|손질한|손질된|데친|삶은|불린|으깬|볶은|간)\s+/;

// 다진마늘은 마늘과 다른 재료라(병·냉동으로 따로 산다) "다진"을 떼지 않는다 (2026-12-13)
const MINCED_GARLIC = /^(?:곱게\s)?다진\s*마늘$/;

function cleanName(name: string): string {
  let s = name.replace(/\([^()]*\)/g, '').trim();
  if (MINCED_GARLIC.test(s)) return '다진마늘';
  while (PREP.test(s)) s = s.replace(PREP, '').trim();
  return s;
}

const MAX_NAME = 20;
const HEADER_ONLY =
  /^(?:주재료|부재료|필수\s?재료|재료|고기\s?밑간|밑간|양념장|양념|소스|고명|육수|드레싱|반죽|토핑)$/;

/** 분량이 없으면 빈 글자("고수", "김가루"). 이름이 비거나 너무 길면(설명 문장) null */
export function parsePiece(piece: string): ParsedPart | null {
  const m = NAME_THEN_AMOUNT.exec(piece) ?? NAME_PAREN_AMOUNT.exec(piece);
  // 분량을 못 찾았는데 숫자로 시작하면 이름이 없는 조각("12g", "2인분 기준")
  if (!m && /^\d/.test(piece)) return null;
  const name = cleanName(m ? m[1] : piece);
  if (!name || name.length > MAX_NAME) return null;
  return { name, amount: m ? m[2].trim() : '', raw: piece };
}

/** 괄호 밖의 쉼표로만 나눈다: "양념(간장 1큰술, 설탕 1작은술)"은 한 조각 */
function splitTopLevel(line: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of line) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  // 괄호가 안 닫힌 오타("후춧가루(0.5g, 파프리카 15g")면 괄호를 무시하고 쉼표로만 나눈다
  const parts = depth > 0 ? line.split(',') : out;
  return parts.map((p) => p.trim()).filter(Boolean);
}

const squash = (s: string) => s.replace(/\s/g, '');

/**
 * RCP_PARTS_DTLS를 재료 목록으로. 이름을 못 뽑은 조각은 failed로 모은다.
 * 소제목만 있는 줄("고명", "양념장")과 레시피 이름 줄은 버린다.
 */
export function parseParts(
  text: string,
  title = '',
): { items: ParsedPart[]; failed: string[] } {
  const items: ParsedPart[] = [];
  const failed: string[] = [];
  // "<br>"과 "[추가 재료]" 같은 대괄호 소제목은 줄바꿈으로 본다 (줄 중간에도 나온다)
  const lines = text.replace(/<br\s*\/?>|\[[^\]]*\]/gi, '\n').split(/\r?\n/);
  for (let line of lines) {
    line = line.trim().replace(/^[•·\-*▶◆■●○]\s*/, '');
    // 소제목 콜론("양념장 :", "재료 : 고기 밑간 :")은 첫 쉼표·괄호 앞에만 있다. 뒤쪽 "(비율 1:1)"은 남긴다
    line = line.replace(/^[^,(]*:/, '').trim();
    if (!line || HEADER_ONLY.test(line)) continue;
    if (title && squash(line) === squash(title)) continue;

    const pieces = splitTopLevel(line);
    if (pieces.length === 0) continue; // ", ," 처럼 쉼표만 있는 줄
    pieces[0] = pieces[0].replace(HEADER, '') || pieces[0];
    for (const piece of pieces) {
      const p = parsePiece(piece);
      if (p) items.push(p);
      else failed.push(piece);
    }
  }
  return { items, failed };
}

/** MANUAL01~20을 순서대로. 앞 번호("1. ")와 끝의 사진 표시 글자("…건진다.a")를 지운다 */
export function parseSteps(row: Record<string, string | undefined>): string[] {
  return Array.from(
    { length: 20 },
    (_, i) => row[`MANUAL${String(i + 1).padStart(2, '0')}`],
  )
    .map((s) =>
      (s ?? '')
        .trim()
        .replace(/^\d+\.\s*/, '')
        .replace(/[a-z]$/, '')
        .trim(),
    )
    .filter(Boolean);
}

/** 이미지 주소를 https로: 모바일 웹이 https면 http 이미지는 막힌다(mixed content). 같은 주소가 https로도 열린다(2026-12-02 확인) */
export const toHttps = (url: string | undefined): string | null =>
  url?.trim() ? url.trim().replace(/^http:\/\//, 'https://') : null;
