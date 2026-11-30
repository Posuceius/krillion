import type { DiveRunRecord } from './types';

export function chapterRecordMatches(record: DiveRunRecord | undefined, promptIds: string[]): boolean {
  return Boolean(record && record.rounds.length === promptIds.length &&
    record.rounds.every((round, index) => round.promptId === promptIds[index]));
}
