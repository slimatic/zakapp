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

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { syncService } from '../services/SyncService';
import { CheckCircle, RefreshCcw, AlertCircle } from 'lucide-react';

/**
 * Quiet, honest sync state: nothing until sync has started, "Saving" while it
 * runs, "Saved" when it settles, and a link to Diagnostics on error. No
 * internal collection names and no server-version probe in the header.
 */
export const SyncIndicator: React.FC = () => {
  const { t } = useTranslation('common');
  const [status, setStatus] = useState<{ active: boolean; errors: unknown[]; userId: string | null }>({
    active: false,
    errors: [],
    userId: null
  });

  useEffect(() => {
    const sub = syncService.syncStatus$.subscribe(setStatus);
    return () => sub.unsubscribe();
  }, []);

  // Before a user's sync has ever started there is nothing truthful to say.
  if (!status.userId) return null;

  if (status.errors.length > 0) {
    return (
      <Link
        to="/diagnostics"
        role="status"
        aria-live="polite"
        title={t('sync.issueHint')}
        className="flex items-center gap-2 rounded-full bg-danger-soft px-3 py-1 text-sm text-danger"
      >
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('sync.issue')}</span>
        <span className="sr-only">{t('sync.issueHint')}</span>
      </Link>
    );
  }

  if (status.active) {
    return (
      <span
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm text-secondary"
      >
        <RefreshCcw className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span className="hidden sm:inline">{t('sync.saving')}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-sm text-success"
    >
      <CheckCircle className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">{t('sync.synced')}</span>
    </span>
  );
};
