export async function requestAnswerGrade(endpoint, promptId, answer, signal) {
  if (!endpoint) return { status: 'disabled' };
  try {
    const url = new URL(endpoint, globalThis.location?.origin);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      return { status: 'error' };
    }
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify({ promptId, answer }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    });
    if (!response.ok) return { status: 'error' };
    const result = await response.json();
    if (result?.valid === false) return { status: 'miss' };
    if (result?.valid === true && typeof result.tier === 'string') {
      return { status: 'accepted', tier: result.tier };
    }
    return { status: 'error' };
  } catch {
    return { status: 'error' };
  }
}
