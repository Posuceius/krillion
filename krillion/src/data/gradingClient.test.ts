import { afterEach, describe, expect, it, vi } from 'vitest';
import { gradeUnlistedAnswer } from './gradingClient';
import { PROMPT_MANIFEST } from './manifest';

const endpoint = 'https://grader.example/grade';
const signal = () => new AbortController().signal;
afterEach(() => vi.unstubAllGlobals());

describe('optional grading', () => {
  it('does not send when disabled', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect(await gradeUnlistedAnswer(PROMPT_MANIFEST[0].id, 'answer', signal(), '')).toEqual({ status: 'disabled' });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('sends a trimmed answer and maps an accepted tier to local points', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ valid: true, tier: 'deepcut' }) });
    vi.stubGlobal('fetch', fetcher);
    const result = await gradeUnlistedAnswer(PROMPT_MANIFEST[0].id, '  example  ', signal(), endpoint);
    expect(result).toMatchObject({ status: 'accepted', match: { canonical: 'example', tier: 'deepcut', points: 85, depthMeters: 850 } });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ promptId: PROMPT_MANIFEST[0].id, answer: 'example' });
    expect(fetcher.mock.calls[0][1].credentials).toBe('omit');
  });
  it('supports a same-origin path and an HTTP LAN endpoint', async () => {
    vi.stubGlobal('location', { origin: 'http://localhost:8000' });
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ valid: false }) });
    vi.stubGlobal('fetch', fetcher);
    const id = PROMPT_MANIFEST[0].id;
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), '/api/grade')).toEqual({ status: 'miss' });
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), 'http://192.168.1.20:8000/grade')).toEqual({ status: 'miss' });
  });
  it('distinguishes rejection from errors and rejects invalid inputs', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ valid: false }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ valid: true, tier: 'unknown' }) })
      .mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetcher);
    const id = PROMPT_MANIFEST[0].id;
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), endpoint)).toEqual({ status: 'miss' });
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), endpoint)).toEqual({ status: 'error' });
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), endpoint)).toEqual({ status: 'error' });
    expect(await gradeUnlistedAnswer('retired', 'answer', signal(), endpoint)).toEqual({ status: 'error' });
    expect(await gradeUnlistedAnswer(id, 'x'.repeat(201), signal(), endpoint)).toEqual({ status: 'error' });
    expect(await gradeUnlistedAnswer(id, 'answer', signal(), 'javascript:alert(1)')).toEqual({ status: 'error' });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});
