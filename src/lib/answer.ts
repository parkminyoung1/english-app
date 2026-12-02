import { GRADE } from './sm2';
import type { Grade } from './sm2';

/** 띄어쓰기·대소문자·괄호 안 설명을 무시하고 비교하기 위한 정리 */
function normalize(text: string): string {
  return text
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

/**
 * 입력한 뜻이 정답과 같은지. 정답에 뜻이 여러 개(쉼표·빗금으로 구분)면 하나만 맞아도 된다.
 * 띄어쓰기 차이는 봐준다.
 */
export function isMeaningMatch(input: string, meaning: string): boolean {
  const answer = normalize(input);
  if (answer === '') return false;
  return meaning
    .split(/[,/·;]/)
    .map(normalize)
    .some((candidate) => candidate !== '' && candidate === answer);
}

/**
 * 입력한 뜻으로 평가를 미리 골라 준다. 맞으면 '알아요', 틀리면 '몰라요'.
 * 아무것도 쓰지 않았으면 고르지 않는다(null). 저장은 사용자가 버튼을 눌러야 한다.
 */
export function suggestGrade(input: string, meaning: string): Grade | null {
  if (input.trim() === '') return null;
  return isMeaningMatch(input, meaning) ? GRADE.GOOD : GRADE.AGAIN;
}
