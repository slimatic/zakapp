/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { CalculationReceiptCard } from '../CalculationReceiptCard';
import { buildCalculationReceipt } from '../../../core/calculations/calculationReceipt';

// Synthetic fixture — prices, ids and rates are invented.

const formatCurrency = (amount: number, currency = 'USD') => `${currency} ${amount}`;

afterEach(cleanup);

const renderCard = (calculationDetails: unknown) =>
    render(
        <CalculationReceiptCard
            record={{ calculationDetails, currency: 'IDR' }}
            formatCurrency={formatCurrency}
        />
    );

describe('CalculationReceiptCard', () => {
    it('renders the v1 inputs recorded on the record', () => {
        const receipt = buildCalculationReceipt({
            basis: 'SILVER',
            pricePerGram: 0.95,
            standard: 'tola',
            currency: 'IDR',
            fxRates: { USD: 1, IDR: 16000 },
            assets: [
                { id: 'a1', type: 'CASH', value: 1000, isActive: true },
                { id: 'a2', type: 'REAL_ESTATE', value: 500, isActive: true },
            ],
            selectedAssetIds: ['a1', 'a2'],
            methodology: 'HANAFI',
        });

        renderCard(JSON.stringify(receipt));

        expect(screen.getByRole('heading', { name: 'Calculation Inputs' })).toBeInTheDocument();
        expect(screen.getByText(/IDR 0.95 \/ g silver/)).toBeInTheDocument();
        expect(screen.getByText(/\(tola, 612.36 g\)/)).toBeInTheDocument();
        expect(screen.getByText(/1 USD = 16000 IDR \(server\)/)).toBeInTheDocument();
        expect(screen.getByText('Excluded assets')).toBeInTheDocument();
    });

    it('renders old records without a receipt as inputs not recorded', () => {
        renderCard(JSON.stringify({ method: 'standard', notes: 'seeded' }));
        expect(screen.getByText('Inputs not recorded for this record.')).toBeInTheDocument();
    });

    it('renders an absent calculationDetails blob the same way', () => {
        renderCard(undefined);
        expect(screen.getByText('Inputs not recorded for this record.')).toBeInTheDocument();
    });
});
