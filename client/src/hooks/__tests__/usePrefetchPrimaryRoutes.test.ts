/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const prefetch = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('../../lib/routePrefetch', () => ({
  prefetchPrimaryRoutes: prefetch,
}));

import { usePrefetchPrimaryRoutes } from '../usePrefetchPrimaryRoutes';

describe('usePrefetchPrimaryRoutes', () => {
  beforeEach(() => {
    prefetch.mockClear();
    vi.useFakeTimers();
    (window as Partial<Window>).requestIdleCallback = undefined;
    (window as Partial<Window>).cancelIdleCallback = undefined;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does nothing while signed out', () => {
    renderHook(() => usePrefetchPrimaryRoutes(false));
    vi.advanceTimersByTime(10_000);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('prefetches once after the fallback delay when idle callbacks are unavailable', () => {
    renderHook(() => usePrefetchPrimaryRoutes(true));
    vi.advanceTimersByTime(299);
    expect(prefetch).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(prefetch).toHaveBeenCalledTimes(1);
  });

  it('cancels the scheduled prefetch on unmount', () => {
    const { unmount } = renderHook(() => usePrefetchPrimaryRoutes(true));
    unmount();
    vi.advanceTimersByTime(10_000);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('uses requestIdleCallback with a timeout when available', () => {
    const idle = vi.fn((cb: () => void) => {
      cb();
      return 7;
    });
    const cancel = vi.fn();
    window.requestIdleCallback = idle as unknown as typeof window.requestIdleCallback;
    window.cancelIdleCallback = cancel as unknown as typeof window.cancelIdleCallback;

    renderHook(() => usePrefetchPrimaryRoutes(true));
    expect(idle).toHaveBeenCalledWith(expect.any(Function), { timeout: 3000 });
    expect(prefetch).toHaveBeenCalledTimes(1);
  });
});
