import { BadRequestException, type PipeTransform } from '@nestjs/common';

const MAX_INT = 2_147_483_647; // Postgres integer 최댓값. 넘으면 DB가 500을 내므로 여기서 400

/** 주소의 순번 id ("12")를 숫자로. 0·음수·소수·지수 표기·범위 밖은 400 */
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^[1-9]\d{0,9}$/.test(value) ? Number(value) : NaN;
    if (!(id <= MAX_INT)) {
      throw new BadRequestException('id는 1 이상의 정수로 보내 주세요');
    }
    return id;
  }
}
