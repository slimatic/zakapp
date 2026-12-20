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

/**
 * Loaders for the primary destinations (Home, Wealth, Zakat, Payments).
 * App.tsx passes the same functions to `lazy()` and the idle prefetch calls
 * them, so both resolve the same chunk from the module cache.
 */
export const loadDashboard = () => import('../pages/Dashboard').then(m => ({ default: m.Dashboard }));
export const loadAssetList = () => import('../components/assets').then(m => ({ default: m.AssetList }));
export const loadNisabYearRecords = () => import('../pages/NisabYearRecordsPage').then(m => ({ default: m.NisabYearRecordsPage }));
export const loadPayments = () => import('../pages/PaymentsPage').then(m => ({ default: m.PaymentsPage }));

/** Kick off the primary chunks without waiting; a failure simply leaves navigation to load them. */
export function prefetchPrimaryRoutes(): Promise<unknown> {
  return Promise.all([loadDashboard(), loadAssetList(), loadNisabYearRecords(), loadPayments()]).catch(() => undefined);
}
