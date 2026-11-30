import { PROMPT_META_BY_ID } from './promptRepository';
import { ACCEPTED_TIER_ORDER, TIERS } from '../domain/tiers';
import type { MatchResult } from '../domain/types';
import { requestAnswerGrade } from '../../../shared/answer-grading.js';

type GradeResult = { status: 'disabled' | 'miss' | 'error' } | { status: 'accepted'; match: MatchResult };

export async function gradeUnlistedAnswer(
  promptId: string,
  answer: string,
  signal: AbortSignal,
  endpoint = import.meta.env.VITE_KRILLION_GRADING_URL as string | undefined,
): Promise<GradeResult> {
  if (!endpoint) return { status: 'disabled' };
  const trimmed = answer.trim();
  if (!PROMPT_META_BY_ID[promptId] || !trimmed || trimmed.length > 200) return { status: 'error' };
  const result = await requestAnswerGrade(endpoint, promptId, trimmed, signal);
  if (result.status !== 'accepted') return result;
  const tier = ACCEPTED_TIER_ORDER.find((allowedTier) => allowedTier === result.tier);
  if (!tier) return { status: 'error' };
  return { status: 'accepted', match: { kind: 'exact', rawInput: trimmed, canonical: trimmed, tier, points: TIERS[tier].points, depthMeters: TIERS[tier].depthMeters, needsConfirmation: false } };
}
