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

import { vi } from 'vitest';
import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '../../../test-utils';
import { WealthSummaryCard } from '../../../components/dashboard/WealthSummaryCard';
import { OnboardingGuide } from '../../../components/dashboard/OnboardingGuide';

// Mock Hooks
vi.mock('../../../contexts/PrivacyContext', () => ({
  usePrivacy: () => ({ privacyMode: false }),
  useMaskedCurrency: () => (val: any) => val,
}));

vi.mock('../../../hooks/useNisabThreshold', () => ({
  useNisabThreshold: () => ({ nisabAmount: 5000, isLoading: false, error: null }),
}));

vi.mock('../../../hooks/usePaymentRepository', () => ({
  usePaymentRepository: () => ({ payments: [], isLoading: false, error: null }),
}));

// Money is rendered through the canonical useDisplayCurrency hook (#310 /
// #341); mock it to the real contract (Intl formatting in the display
// currency) so no provider plumbing is needed here.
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

// Mock DB just in case
vi.mock('../../../db', () => ({
  useDb: () => null,
  getDb: vi.fn(),
  resetDb: vi.fn(),
}));


describe('Dashboard widgets', () => {
  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('WealthSummaryCard', () => {
    it('indicates whether wealth is above or below Nisab', () => {
      const { rerender } = render(
        <WealthSummaryCard totalWealth={12000} nisabThreshold={5000} />
      );

      expect(screen.getByText(/above nisab/i)).toBeInTheDocument();

      rerender(<WealthSummaryCard totalWealth={2000} nisabThreshold={5000} />);
      expect(screen.getByText(/below nisab/i)).toBeInTheDocument();
    });
  });

  describe('OnboardingGuide', () => {
    it('highlights the current step and shows progress', () => {
      render(
        <OnboardingGuide currentStep={2} completedSteps={[1]} />
      );

      expect(screen.getByRole('button', { name: /collapse guide/i })).toBeInTheDocument();
      // Use getAllByText as "Create Nisab Record" might appear in stepper AND instructions
      const stepTitle = screen.getAllByText(/create nisab record/i)[0];
      expect(stepTitle).toBeInTheDocument();
      // The action is implemented as a link; assert link is present and accessible
      expect(screen.getAllByRole('link', { name: /create nisab record/i })[0]).toBeInTheDocument();
      expect(screen.getByText(/1 of 3 completed/i)).toBeInTheDocument();
      expect(screen.getByText(/✓ Completed/)).toBeInTheDocument();
    });
  });
});
