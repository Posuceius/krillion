import {
  DAILY_PROMPT_COUNT,
  getPromptsForDiveNumber,
} from '../domain/dailySchedule';
import { PROMPT_MANIFEST } from './manifest';

export const DAILY_ROTATION_DAYS = Math.floor(PROMPT_MANIFEST.length / DAILY_PROMPT_COUNT);

export function getDailyDivePrompts(diveNumber: number) {
  return getPromptsForDiveNumber(PROMPT_MANIFEST, diveNumber);
}
