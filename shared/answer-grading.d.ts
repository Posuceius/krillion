export function requestAnswerGrade(
  endpoint: string | undefined,
  promptId: string,
  answer: string,
  signal: AbortSignal,
): Promise<{ status: 'disabled' | 'miss' | 'error' } | { status: 'accepted'; tier: string }>;
