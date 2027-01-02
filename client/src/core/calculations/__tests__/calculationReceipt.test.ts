/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import { describe, it, expect } from 'vitest';
import {
    CALCULATION_RECEIPT_SCHEMA_VERSION,
    buildCalculationReceipt,
    readCalculationReceipt,
} from '../calculationReceipt';

// Synthetic fixtures only — ids and prices invented for the test.

describe('calculation receipt — writer pins schema v1 inputs', () => {
    it('records nisab price + gram convention, fx rate + source, and exclusions as applied', () => {
        const receipt = buildCalculationReceipt({
            basis: 'SILVER',
            pricePerGram: 0.95,
            standard: 'tola',
            isFallback: false,
            currency: 'IDR',
            fxRates: { USD: 1, IDR: 16000 },
            assets: [
                { id: 'asset-cash', type: 'CASH', value: 1000, isActive: true },
                { id: 'asset-house', type: 'REAL_ESTATE', value: 500, isActive: true },
                { id: 'asset-passive', type: 'INVESTMENT_ACCOUNT', value: 400, isActive: true, isPassiveInvestment: true },
                { id: 'asset-closed', type: 'CASH', value: 50, isActive: false },
                { id: 'asset-unselected', type: 'CASH', value: 75, isActive: true },
                { id: 'asset-deferred-account', type: 'INVESTMENT_ACCOUNT', value: 300, isActive: true, calculationModifier: 0 },
            ],
            selectedAssetIds: ['asset-cash', 'asset-house', 'asset-passive', 'asset-closed', 'asset-deferred-account'],
            methodology: 'HANAFI',
        });

        expect(receipt.schemaVersion).toBe(CALCULATION_RECEIPT_SCHEMA_VERSION);
        expect(receipt.nisab).toEqual({
            basis: 'SILVER',
            pricePerGram: 0.95,
            standard: 'tola',
            grams: 612.36,
            isFallback: false,
        });
        expect(receipt.fx).toEqual({
            base: 'USD',
            currency: 'IDR',
            rate: 16000,
            source: 'server',
        });
        // Left out: not selected, closed, or not zakatable under the school.
        expect(receipt.exclusions.assetIds).toEqual([
            'asset-house',
            'asset-closed',
            'asset-unselected',
        ]);
        expect(receipt.exclusions.mods).toEqual([
            { assetId: 'asset-passive', modifier: 0.3 },
            { assetId: 'asset-deferred-account', modifier: 0 },
        ]);
    });

    it('uses the aaoifi gram weights when that convention was chosen', () => {
        const receipt = buildCalculationReceipt({
            basis: 'GOLD',
            pricePerGram: 120,
            standard: 'aaoifi',
            currency: 'USD',
            selectedAssetIds: [],
            assets: [],
        });

        expect(receipt.nisab.standard).toBe('aaoifi');
        expect(receipt.nisab.grams).toBe(85);
        expect(receipt.fx).toEqual({ base: 'USD', currency: 'USD', rate: 1, source: 'identity' });
    });

    it('records an unavailable fx rate instead of assuming parity for a non-USD currency', () => {
        const receipt = buildCalculationReceipt({
            basis: 'GOLD',
            pricePerGram: null,
            standard: 'tola',
            currency: 'EGP',
            assets: [],
            selectedAssetIds: [],
        });

        expect(receipt.nisab.pricePerGram).toBeNull();
        expect(receipt.fx).toEqual({ base: 'USD', currency: 'EGP', rate: null, source: 'unavailable' });
    });
});

describe('calculation receipt — reader tolerates absent and pre-v1 records', () => {
    it('returns the receipt for a v1 JSON string', () => {
        const built = buildCalculationReceipt({
            basis: 'GOLD',
            pricePerGram: 100,
            standard: 'tola',
            currency: 'USD',
            assets: [{ id: 'a1', type: 'CASH', value: 100, isActive: true }],
            selectedAssetIds: ['a1'],
        });

        expect(readCalculationReceipt(JSON.stringify(built))).toEqual(built);
        expect(readCalculationReceipt(built)).toEqual(built);
    });

    it.each([
        ['absent', undefined],
        ['null', null],
        ['empty string', ''],
        ['empty object', '{}'],
        ['seeded legacy row', JSON.stringify({ method: 'standard', notes: 'seeded' })],
        ['onboarding legacy row', JSON.stringify({ method: 'onboarding_wizard_v2', prices: { gold: 65, silver: 0.8 } })],
        ['migration review row', JSON.stringify({ needsReview: ['hawlStartDate'] })],
        ['explicit v0', JSON.stringify({ schemaVersion: 0 })],
        ['malformed json', '{not json'],
        ['unknown future version', JSON.stringify({ schemaVersion: 999 })],
    ])('returns null for %s', (_label, raw) => {
        expect(readCalculationReceipt(raw)).toBeNull();
    });

    it('returns null for a v1 blob missing its sections', () => {
        expect(readCalculationReceipt(JSON.stringify({ schemaVersion: 1 }))).toBeNull();
    });
});
