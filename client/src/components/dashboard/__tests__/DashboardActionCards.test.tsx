/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardActionCards } from '../DashboardActionCards';

vi.mock('../../../hooks/useDisplayCurrency', () => ({
  useDisplayCurrency: () => ({
    currency: 'USD',
    formatCurrency: (amount: number) =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(amount),
  }),
}));

const renderCards = (props: Partial<React.ComponentProps<typeof DashboardActionCards>> = {}) =>
  render(
    <MemoryRouter>
      <DashboardActionCards
        hasAssets={false}
        activeNisabRecord={null}
        zakatDue={null}
        paid={0}
        {...props}
      />
    </MemoryRouter>
  );

describe('DashboardActionCards', () => {
  it('prompts for a first asset when nothing is recorded', () => {
    renderCards();
    expect(screen.getByText('Add Your First Asset')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add Asset' })).toHaveAttribute('href', '/assets/new');
    expect(screen.getByTestId('action-card-primary')).toBeInTheDocument();
  });

  it('prompts to start a zakat year when assets exist but no record does', () => {
    renderCards({ hasAssets: true });
    expect(screen.getByText('Start Nisab Year Tracking')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create Nisab Record/i })).toHaveAttribute(
      'href',
      '/nisab-records'
    );
    expect(screen.getByTestId('action-card-warning')).toBeInTheDocument();
  });

  it('shows the canonical remaining amount when a payment is due', () => {
    renderCards({
      hasAssets: true,
      activeNisabRecord: { id: 'rec-1' },
      zakatDue: 1000,
      paid: 850,
    });
    expect(screen.getByText('Zakat Payment Due')).toBeInTheDocument();
    expect(screen.getByText(/\$150 remaining/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Make Payment' })).toHaveAttribute('href', '/payments');
    expect(screen.getByTestId('action-card-urgent')).toBeInTheDocument();
  });

  it('acknowledges recorded payments when nothing remains', () => {
    renderCards({
      hasAssets: true,
      activeNisabRecord: { id: 'rec-1' },
      zakatDue: 1000,
      paid: 1000,
    });
    expect(screen.getByText('Payments recorded for this year')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Payment History' })).toHaveAttribute('href', '/payments');
    expect(screen.queryByText('Zakat Payment Due')).not.toBeInTheDocument();
  });

  it('does not call a zero-obligation year "payments recorded"', () => {
    renderCards({
      hasAssets: true,
      activeNisabRecord: { id: 'rec-1' },
      zakatDue: 0,
      paid: 0,
    });
    expect(screen.getByText('No zakat due for this year')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review the year' })).toHaveAttribute('href', '/nisab-records');
    expect(screen.queryByText('Payments recorded for this year')).not.toBeInTheDocument();
  });

  it('offers a retry when nisab prices are unavailable', async () => {
    const onRetry = vi.fn();
    renderCards({ hasAssets: true, nisabUnavailable: true, onRetryNisab: onRetry });
    expect(screen.getByText('Nisab prices unavailable')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('points to the calculator when a record exists but no figure can be computed', () => {
    renderCards({
      hasAssets: true,
      activeNisabRecord: { id: 'rec-1' },
      zakatDue: null,
      paid: 0,
    });
    expect(screen.getByText('Check your zakat')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calculate it now' })).toHaveAttribute('href', '/calculator');
  });
});
