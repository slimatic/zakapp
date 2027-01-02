/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

/**
 * CalculationReceiptCard — the inputs a record's figures were computed from,
 * read out of the encrypted `calculationDetails` receipt (schema v1).
 * Records written before the receipt existed show "inputs not recorded"
 * rather than an empty card.
 */

import React from 'react';
import { readCalculationReceipt } from '../../core/calculations/calculationReceipt';

export interface CalculationReceiptCardProps {
  record: { calculationDetails?: unknown; currency?: string; [key: string]: unknown };
  formatCurrency: (amount: number, currency?: string) => string;
  className?: string;
}

export const CalculationReceiptCard: React.FC<CalculationReceiptCardProps> = ({
  record,
  formatCurrency,
  className = '',
}) => {
  const receipt = readCalculationReceipt(record.calculationDetails);
  const currency = record.currency || 'USD';

  return (
    <section
      aria-label="Calculation inputs"
      className={`rounded-lg border border-border bg-card p-4 ${className}`}
    >
      <h3 className="font-semibold text-foreground mb-2">Calculation Inputs</h3>
      {!receipt ? (
        <p className="text-sm text-muted-foreground">Inputs not recorded for this record.</p>
      ) : (
        <dl className="text-xs text-muted-foreground space-y-1">
          <div className="flex justify-between gap-2">
            <dt>Nisab price</dt>
            <dd className="text-right font-medium text-foreground">
              {receipt.nisab.pricePerGram === null
                ? 'Not recorded'
                : `${formatCurrency(receipt.nisab.pricePerGram, currency)} / g ${
                    receipt.nisab.basis === 'GOLD' ? 'gold' : 'silver'
                  }`}{' '}
              ({receipt.nisab.standard}, {receipt.nisab.grams} g)
              {receipt.nisab.isFallback ? ' — fallback price' : ''}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Exchange rate</dt>
            <dd className="text-right font-medium text-foreground">
              {receipt.fx.source === 'identity'
                ? `No conversion (${receipt.fx.currency})`
                : receipt.fx.rate === null
                  ? 'Not available'
                  : `1 USD = ${receipt.fx.rate} ${receipt.fx.currency} (${receipt.fx.source})`}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Excluded assets</dt>
            <dd className="font-medium text-foreground">{receipt.exclusions.assetIds.length}</dd>
          </div>
          {receipt.exclusions.mods.length > 0 && (
            <div className="flex justify-between gap-2">
              <dt>Modified assets</dt>
              <dd className="font-medium text-foreground">{receipt.exclusions.mods.length}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
};
