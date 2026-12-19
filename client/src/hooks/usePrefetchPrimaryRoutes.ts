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

import { useEffect } from 'react';
import { prefetchPrimaryRoutes } from '../lib/routePrefetch';

const IDLE_TIMEOUT_MS = 3000;
const FALLBACK_DELAY_MS = 300;

/**
 * Prefetch the primary route chunks once the first screen is idle, so the
 * first navigation does not wait on a download. Signed-out visitors skip it.
 */
export function usePrefetchPrimaryRoutes(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => void prefetchPrimaryRoutes(), { timeout: IDLE_TIMEOUT_MS });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => void prefetchPrimaryRoutes(), FALLBACK_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [enabled]);
}
