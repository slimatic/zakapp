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
import { useMaskedCurrency } from '../../contexts/PrivacyContext';
import { formatCurrency, type CurrencyCode } from '../../utils/formatters';

interface WealthSummaryCardProps {
  /** Sum of assets that count toward zakat under the chosen method. */
  zakatableAssets: number;
  /** Liabilities the method deducts (not every recorded liability). */
  deductibleDebts: number;
  /** zakatableAssets minus deductibleDebts, as the engine computed it. */
  netZakatable: number;
  /** Nisab threshold in `currency`, or null while unknown. */
  nisabThreshold: number | null;
  nisabBasis: 'GOLD' | 'SILVER';
  nisabGrams: number;
  methodologyLabel: string;
  currency?: string;
}

/**
 * A factual wealth summary. It deliberately carries no above/below nisab
 * verdict, because that verdict lives on the hero and hawl chip and is derived
 * from the same engine; a second source of truth disagreed with it before.
 */
export const WealthSummaryCard: React.FC<WealthSummaryCardProps> = ({
  zakatableAssets,
  deductibleDebts,
  netZakatable,
  nisabThreshold,
  nisabBasis,
  nisabGrams,
  methodologyLabel,
  currency = 'USD',
}) => {
  const { t } = useTranslation('dashboard');
  const maskedCurrency = useMaskedCurrency();
  const fmt = (amount: number) => maskedCurrency(formatCurrency(amount, currency as CurrencyCode));

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-elev-1 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-heading text-base font-semibold text-secondary sm:text-lg">
          {t('widget.wealthSummary')}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">{currency}</span>
      </div>

      <dl className="mt-4 divide-y divide-border text-sm">
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-muted-foreground">{t('widget.zakatableAssets')}</dt>
          <dd className="font-medium tabular-nums text-foreground">{fmt(zakatableAssets)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-muted-foreground">{t('widget.deductibleDebts')}</dt>
          <dd className="font-medium tabular-nums text-foreground">{fmt(deductibleDebts)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="font-medium text-foreground">{t('widget.netZakatable')}</dt>
          <dd className="font-semibold tabular-nums text-foreground">{fmt(netZakatable)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-xs text-muted-foreground">
        {nisabThreshold !== null
          ? t('widget.nisabLine', {
              amount: fmt(nisabThreshold),
              basis: t(nisabBasis === 'GOLD' ? 'widget.metalGold' : 'widget.metalSilver'),
              grams: nisabGrams,
            })
          : t('widget.nisabUnavailable')}
        {' · '}
        {t('widget.methodologyLine', { method: methodologyLabel })}
      </p>
    </div>
  );
};
