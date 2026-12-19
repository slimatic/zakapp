/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

/**
 * Regression tests for issue #310 (v0.15.2 user report): an IDR user saw
 * amounts formatted with a hardcoded `$`. The wealth card now formats every
 * figure through the shared currency formatter.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '../../test-utils';
import '@testing-library/jest-dom';
import React from 'react';

const mockUseMaskedCurrency = vi.fn((s: string) => s);
vi.mock('../../contexts/PrivacyContext', () => ({
  useMaskedCurrency: () => mockUseMaskedCurrency,
}));

import { WealthSummaryCard } from '../../components/dashboard/WealthSummaryCard';

const renderCard = (currency: string, assets: number, debts = 0, net = assets) =>
  render(
    <WealthSummaryCard
      zakatableAssets={assets}
      deductibleDebts={debts}
      netZakatable={net}
      nisabThreshold={230_000_000}
      nisabBasis="GOLD"
      nisabGrams={87.48}
      methodologyLabel="Standard"
      currency={currency}
    />
  );

describe('WealthSummaryCard - issue #310 IDR regression', () => {
  beforeEach(() => {
    mockUseMaskedCurrency.mockClear();
  });

  it('renders IDR assets with the IDR symbol, not a hardcoded $', () => {
    renderCard('IDR', 42_000_000);
    const total = screen.getAllByText(/42\.000\.000/)[0];
    expect(total).toBeTruthy();
    expect(total.textContent).not.toContain('$');
    expect(total.textContent).toMatch(/Rp/);
  });

  it('renders the nisab threshold in the display currency', () => {
    renderCard('IDR', 300_000_000);
    const nisabLine = screen.getByText(/Nisab:/);
    expect(nisabLine.textContent).not.toContain('$');
    expect(nisabLine.textContent).toMatch(/Rp/);
  });

  it('formats USD amounts with $ as before', () => {
    renderCard('USD', 12_500);
    const total = screen.getAllByText(/12,500/)[0];
    expect(total.textContent).toContain('$');
  });

  it('carries no above/below nisab verdict of its own', () => {
    renderCard('USD', 300_000_000);
    expect(screen.queryByText(/above nisab/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/below nisab/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Net zakatable/)).toBeInTheDocument();
  });
});
