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

import React, { useState } from 'react';
import { useLiabilityRepository } from '../hooks/useLiabilityRepository';
import { LiabilityForm } from '../components/liabilities/LiabilityForm';
import { LiabilityList } from '../components/liabilities/LiabilityList';
import { Button } from '../components/ui';
import { Modal } from '../components/ui/Modal';
import { Liability } from '../types';
import { useMaskedCurrency } from '../contexts/PrivacyContext';
import { useFxRates } from '../services/apiHooks';
import { useDisplayCurrency } from '../hooks/useDisplayCurrency';
import { sumLiabilitiesInCurrency, FxRates } from '../utils/currencyNormalization';
import { formatCurrency as formatInCurrency } from '../utils/formatters';
import { WealthTabs } from '../components/common/WealthTabs';

export const LiabilitiesPage: React.FC = () => {
    const { liabilities, isLoading, error } = useLiabilityRepository();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLiability, setEditingLiability] = useState<Liability | undefined>(undefined);
    const maskedCurrency = useMaskedCurrency();
    // Issue #310 round 5: currency resolution + FX rates must run BEFORE any
    // conditional return — hooks called conditionally throw
    // "Rendered more hooks than during the previous render" (the crash behind
    // the user's "Liabilities keeps showing error" report).
    const { currency: userCurrency } = useDisplayCurrency();
    const fxRatesQuery = useFxRates();

    const handleAdd = () => {
        setEditingLiability(undefined);
        setIsModalOpen(true);
    };

    const handleEdit = (liability: Liability) => {
        setEditingLiability(liability);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        setIsModalOpen(false);
        setEditingLiability(undefined);
    };

    // Issue #310 (user report: Liabilities "keeps showing error"): the repo's
    // error channel was never rendered, so a failure looped into a blank /
    // broken page. Show an honest, retryable error state instead.
    if (error) {
        return (
            <div className="space-y-6">
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Wealth</h1>
                <WealthTabs />
                <div className="rounded-lg border border-danger/30 bg-danger-soft p-6 text-center" role="alert">
                    <p className="text-danger font-medium">We couldn't load your liabilities.</p>
                    <p className="text-sm text-danger/90 mt-1">{error.message || 'An unexpected database error occurred.'} Your data stays safely on this device — try reloading the page.</p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    // Calculate totals — #310 round 5: liabilities may be stored in mixed
    // currencies; sum through the shared normalizer (same rule as assets),
    // and show an honest placeholder when FX rates are unavailable instead
    // of a raw apples+oranges total. Previously this page hardcoded USD.
    const fxRates = fxRatesQuery?.data?.data?.rates as FxRates | undefined;
    const liabilityTotal = sumLiabilitiesInCurrency(liabilities, userCurrency, fxRates);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                        Wealth
                    </h1>
                    <p className="mt-1 text-muted-foreground max-w-2xl">
                        Track your short-term and long-term debts. Deductible liabilities will be automatically calculated for Zakat.
                    </p>
                </div>
                <div className="flex-shrink-0">
                    <Button onClick={handleAdd} className="shadow-md">
                        Add Liability
                    </Button>
                </div>
            </div>

            <WealthTabs />

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="bg-card shadow-sm rounded-xl border border-border p-6 transition-all hover:shadow-md">
                    <dt className="text-sm font-medium text-muted-foreground truncate mb-1">Total Liabilities</dt>
                    <dd className="text-4xl font-heading font-bold text-secondary">
                        {liabilityTotal.converted
                            ? maskedCurrency(formatInCurrency(liabilityTotal.total, userCurrency as never))
                            : '—'}
                    </dd>
                    {!liabilityTotal.converted && (
                        <dd className="mt-1 text-xs text-muted-foreground">Updating exchange rates…</dd>
                    )}
                </div>
                {/* We can add more stats here later like "Deductible Amount" */}
            </div>

            <LiabilityList liabilities={liabilities} onEdit={handleEdit} />

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingLiability ? 'Edit Liability' : 'Add Liability'}
                size="lg"
            >
                <div className="mt-2">
                    <LiabilityForm
                        liability={editingLiability}
                        onSuccess={handleSuccess}
                        onCancel={() => setIsModalOpen(false)}
                        defaultCurrency={userCurrency}
                    />
                </div>
            </Modal>
        </div>
    );
};

// Default export for lazy loading
export default LiabilitiesPage;
