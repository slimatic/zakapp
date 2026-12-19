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

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Wallet, CalendarRange, HandCoins, CheckCircle2, RefreshCcw } from 'lucide-react';
import { useDisplayCurrency } from '../../hooks/useDisplayCurrency';

/**
 * The single next-step card on the dashboard.
 *
 * It no longer calculates anything: the dashboard passes the canonical
 * obligation state (zakat due, paid, remaining) so this card cannot disagree
 * with the hero figure or the hawl chip.
 */
export interface DashboardActionCardsProps {
  hasAssets: boolean;
  activeNisabRecord: { id?: string; hijriYear?: string | number | null; [key: string]: unknown } | null;
  /** Canonical zakat due for the active year, or null when not determinable. */
  zakatDue: number | null;
  /** Payments recorded against the active year. */
  paid: number;
  nisabUnavailable?: boolean;
  onRetryNisab?: () => void;
}

export const DashboardActionCards: React.FC<DashboardActionCardsProps> = ({
  hasAssets,
  activeNisabRecord,
  zakatDue,
  paid,
  nisabUnavailable = false,
  onRetryNisab,
}) => {
  const { t } = useTranslation('dashboard');
  const { formatCurrency } = useDisplayCurrency();
  const remaining = zakatDue !== null ? Math.max(0, zakatDue - paid) : null;

  if (nisabUnavailable) {
    return (
      <ActionCard
        variant="warning"
        icon={<RefreshCcw className="h-5 w-5" />}
        title={t('actions.nisabUnavailableTitle')}
        description={t('actions.nisabUnavailableBody')}
        label={t('actions.retry')}
        onAction={onRetryNisab}
      />
    );
  }

  if (!hasAssets && !activeNisabRecord) {
    return (
      <ActionCard
        variant="primary"
        icon={<Wallet className="h-5 w-5" />}
        title={t('actions.addFirstAssetTitle')}
        description={t('actions.addFirstAssetBody')}
        label={t('actions.addAssetLabel')}
        href="/assets/new"
      />
    );
  }

  if (!activeNisabRecord) {
    return (
      <ActionCard
        variant="warning"
        icon={<CalendarRange className="h-5 w-5" />}
        title={t('actions.startTrackingTitle')}
        description={t('actions.startTrackingBody')}
        label={t('actions.createRecordLabel')}
        href="/nisab-records"
      />
    );
  }

  if (zakatDue === null || remaining === null) {
    return (
      <ActionCard
        variant="warning"
        icon={<CalendarRange className="h-5 w-5" />}
        title={t('actions.checkZakatTitle')}
        description={t('actions.checkZakatBody')}
        label={t('hero.calculateNow')}
        href="/calculator"
      />
    );
  }

  if (remaining > 0) {
    return (
      <ActionCard
        variant="urgent"
        icon={<HandCoins className="h-5 w-5" />}
        title={t('actions.paymentDueTitle')}
        description={t('actions.paymentDueBody', { amount: formatCurrency(remaining) })}
        label={t('actions.makePaymentLabel')}
        href="/payments"
      />
    );
  }

  if (zakatDue === 0 && paid === 0) {
    return (
      <ActionCard
        variant="success"
        icon={<CheckCircle2 className="h-5 w-5" />}
        title={t('actions.noZakatDueTitle')}
        description={t('actions.noZakatDueBody')}
        label={t('actions.reviewYearLabel')}
        href="/nisab-records"
      />
    );
  }

  return (
    <ActionCard
      variant="success"
      icon={<CheckCircle2 className="h-5 w-5" />}
      title={t('actions.paymentsRecordedTitle')}
      description={t('actions.paymentsRecordedBody', { amount: formatCurrency(paid) })}
      label={t('actions.paymentHistory')}
      href="/payments"
    />
  );
};

interface ActionCardProps {
  variant: 'primary' | 'warning' | 'urgent' | 'success';
  title: string;
  description: string;
  icon: React.ReactNode;
  label: string;
  href?: string;
  onAction?: () => void;
}

const ICON_TONES = {
  primary: 'bg-accent text-secondary',
  warning: 'bg-warn-soft text-warn-strong',
  urgent: 'bg-danger-soft text-danger',
  success: 'bg-success-soft text-success',
} as const;

const ActionCard: React.FC<ActionCardProps> = ({
  variant,
  title,
  description,
  icon,
  label,
  href,
  onAction,
}) => {
  const ctaClass =
    variant === 'success'
      ? 'inline-flex min-h-[44px] items-center text-sm font-medium text-secondary underline-offset-2 hover:underline'
      : 'inline-flex min-h-[44px] items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

  return (
    <div
      className="rounded-lg border border-border bg-card p-4 shadow-elev-1 sm:p-5"
      data-testid="dashboard-action-cards"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${ICON_TONES[variant]}`}
          aria-hidden="true"
        >
          {icon}
        </div>

        <div className="flex-1">
          <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>

          <div className="mt-3">
            {href ? (
              <Link to={href} className={ctaClass} data-testid={`action-card-${variant}`}>
                {label}
              </Link>
            ) : (
              <button type="button" onClick={onAction} className={ctaClass} data-testid={`action-card-${variant}`}>
                {label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
