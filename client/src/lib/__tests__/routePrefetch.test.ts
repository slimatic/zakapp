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

import { describe, it, expect, vi } from 'vitest';

const pages = vi.hoisted(() => ({
  dashboard: vi.fn(),
  payments: vi.fn(),
}));

vi.mock('../../pages/Dashboard', () => ({ Dashboard: pages.dashboard }));
vi.mock('../../components/assets', () => ({ AssetList: {} }));
vi.mock('../../pages/NisabYearRecordsPage', () => ({ NisabYearRecordsPage: {} }));
vi.mock('../../pages/PaymentsPage', () => ({ PaymentsPage: pages.payments }));

import {
  loadDashboard,
  loadAssetList,
  loadNisabYearRecords,
  loadPayments,
  prefetchPrimaryRoutes,
} from '../routePrefetch';

describe('routePrefetch', () => {
  it('exposes the primary route loaders with the named export as default', async () => {
    expect((await loadDashboard()).default).toBe(pages.dashboard);
    expect((await loadAssetList()).default).toEqual({});
    expect((await loadNisabYearRecords()).default).toEqual({});
    expect((await loadPayments()).default).toBe(pages.payments);
  });

  it('prefetches all four primary routes', async () => {
    const result = await prefetchPrimaryRoutes();
    expect(result).toHaveLength(4);
  });

  it('does not reject when a chunk fails to load', async () => {
    vi.resetModules();
    vi.doMock('../../pages/PaymentsPage', () => {
      throw new Error('chunk unavailable');
    });
    const fresh = await import('../routePrefetch');
    await expect(fresh.prefetchPrimaryRoutes()).resolves.toBeUndefined();
  });
});
