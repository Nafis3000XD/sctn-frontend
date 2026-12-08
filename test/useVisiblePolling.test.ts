import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useVisiblePolling } from '../src/lib/useVisiblePolling';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('visible polling', () => {
  it('waits for the active request before scheduling the next refresh', async () => {
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    let finish!: () => void;
    const refresh = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const { unmount } = renderHook(() => useVisiblePolling(refresh, 1000));

    await vi.advanceTimersByTimeAsync(3000);
    expect(refresh).toHaveBeenCalledTimes(1);
    finish();
    await vi.advanceTimersByTimeAsync(1000);
    expect(refresh).toHaveBeenCalledTimes(2);
    unmount();
  });

  it('aborts on hide and starts a fresh request when shown again', async () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const refresh = vi.fn((signal: AbortSignal) =>
      new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true })));
    const { unmount } = renderHook(() => useVisiblePolling(refresh, 1000));

    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(refresh.mock.calls[0][0].aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(refresh).toHaveBeenCalledTimes(1);

    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(refresh.mock.calls[1][0].aborted).toBe(false);
    unmount();
    expect(refresh.mock.calls[1][0].aborted).toBe(true);
  });
});
