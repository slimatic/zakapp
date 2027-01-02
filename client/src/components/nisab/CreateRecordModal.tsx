/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';
import { AssetSelectionTable } from '../tracking/AssetSelectionTable';
import { LiabilitySelectionTable } from '../tracking/LiabilitySelectionTable';
import { Modal } from '../ui/Modal';
import { DualCalendarDatePicker } from '../common/DualCalendarDatePicker';
import { calculateWealth } from '../../core/calculations/wealthCalculator';
import { useNisabThreshold } from '../../hooks/useNisabThreshold';
import { getNisabSource } from '../../core/calculations/nisab';
import { parseDecimalNumber } from '../../utils/parseDecimal';
import { formatCurrency } from '../../utils/formatters';
import { getNisabStandard } from '../../core/calculations/nisab';
import { useDisplayCurrency } from '../../hooks/useDisplayCurrency';

export interface CreateRecordModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    assetIds: string[];
    liabilityIds: string[];
    basis: 'GOLD' | 'SILVER';
    date: Date;
    nisabAmount: number;
    /** Gram convention the threshold was frozen under. */
    nisabStandard?: string;
    /** Per-gram price of the basis metal behind `nisabAmount`. */
    nisabPricePerGram?: number | null;
    /** True when that price was the bundled fallback, not a live rate. */
    nisabPriceIsFallback?: boolean;
  }) => Promise<void>;
  allAssets: any[];
  allLiabilities: any[];
  /** The user's preferred methodology, which decides the basis. */
  methodology?: string;
  userCurrency: string;
}

export const CreateRecordModal: React.FC<CreateRecordModalProps> = ({
  open,
  onClose,
  onSubmit,
  allAssets,
  allLiabilities,
  methodology,
  userCurrency,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [selectedLiabilityIds, setSelectedLiabilityIds] = useState<string[]>([]);

  /**
   * The nisab basis follows the chosen school, which is the recorded decision
   * on #521: Hanafi uses the silver threshold, the other three use gold.
   *
   * The modal used to offer a Gold/Silver radio that the calculator IGNORED —
   * `calculateNisabThreshold` derives the basis from the methodology
   * (`getNisabSource`), so a user picking Silver under a school that uses gold
   * saw one threshold on this screen and a different one was applied. The two
   * now read from the same place, so they cannot disagree.
   */
  const [nisabBasis, setNisabBasis] = useState<'GOLD' | 'SILVER'>(
    () => getNisabSource(methodology ?? 'standard')
  );
  const [creationDate, setCreationDate] = useState<Date>(new Date());
  const nisabStandard = getNisabStandard(useDisplayCurrency().nisabStandard).id;

  const { nisabAmount, nisabStandard: activeStandard, goldPrice, silverPrice, isFallback } =
    useNisabThreshold(userCurrency, nisabBasis, nisabStandard);

  // Default selection on open
  useEffect(() => {
    if (open) {
      setStep(1);
      // Follow the school, not a separate preference — see the note above.
      setNisabBasis(getNisabSource(methodology ?? 'standard'));
      setCreationDate(new Date());
      if (allAssets.length > 0) {
        const potentialZakatableTypes = ['CASH', 'GOLD', 'SILVER', 'CRYPTOCURRENCY', 'BUSINESS_ASSETS', 'INVESTMENT_ACCOUNT', 'STOCKS'];
        setSelectedAssetIds(
          allAssets
            .filter(a => potentialZakatableTypes.includes(a.type) || a.zakatEligible)
            .map(a => a.id)
        );
      } else {
        setSelectedAssetIds([]);
      }
      if (allLiabilities.length > 0) {
        const hawlDurationMs = 355 * 24 * 60 * 60 * 1000;
        const cutoffDate = new Date(Date.now() + hawlDurationMs);
        setSelectedLiabilityIds(
          allLiabilities
            .filter(l => {
              const d = new Date(l.dueDate);
              return !isNaN(d.getTime()) && d <= cutoffDate && l.isActive;
            })
            .map(l => l.id)
        );
      } else {
        setSelectedLiabilityIds([]);
      }
    }
    // `methodology` decides the basis and is read above, so it belongs here;
    // it was missing while the unused `defaultNisabBasis` sat in its place.
  }, [open, allAssets, allLiabilities, methodology]);

  const preview = React.useMemo(() => {
    const assets = allAssets.filter(a => selectedAssetIds.includes(a.id));
    const liabilities = allLiabilities.filter(l => selectedLiabilityIds.includes(l.id));
    // The preview must be the record: the user's methodology and the hawl
    // year the user picked — the same inputs the create path stores — so the
    // number approved on this screen is the number the record carries.
    return calculateWealth(assets, liabilities, creationDate, methodology as never);
  }, [selectedAssetIds, selectedLiabilityIds, allAssets, allLiabilities, creationDate, methodology]);

  const threshold = nisabAmount || 0;
  const { netZakatableWealth } = preview;
  // An absent threshold is unknown, not zero. With `>= 0` the review screen
  // showed a charge for a portfolio that may be below nisab; the create path
  // now refuses rather than storing that figure.
  const zakatAmount = threshold > 0 && netZakatableWealth >= threshold
    ? parseDecimalNumber((netZakatableWealth * 0.025).toString())
    : 0;

  const handleNext = () => {
    if (step === 1 && selectedAssetIds.length === 0) {
      toast.error('Please select at least one asset');
      return;
    }
    if (step < 3) setStep(s => ((s + 1) as 1 | 2 | 3));
  };
  const handleBack = () => setStep(s => Math.max(1, s - 1) as 1 | 2 | 3);

  const handleSubmit = async () => {
    if (selectedAssetIds.length === 0) {
      toast.error('Please select at least one asset');
      return;
    }
    await onSubmit({
      assetIds: selectedAssetIds,
      liabilityIds: selectedLiabilityIds,
      basis: nisabBasis,
      date: creationDate,
      nisabAmount: threshold,
      // Freeze which price and gram convention produced the threshold, so the
      // record's receipt states its inputs instead of only the total.
      nisabStandard: activeStandard,
      nisabPricePerGram: (nisabBasis === 'GOLD' ? goldPrice : silverPrice) ?? null,
      nisabPriceIsFallback: isFallback === true,
    });
    setStep(1);
  };

  return (
    <Modal isOpen={open} onClose={onClose} title={`Create Nisab Record - Step ${step} of 3`} size="lg">
      {/* Step Indicator */}
      <div className="mb-4">
        <div className="text-sm text-muted-foreground mb-2">
          {step === 1 && "Confirm the assets to include in this Zakat year calculation."}
          {step === 2 && "Deduct valid liabilities to determine your net Zakatable wealth."}
          {step === 3 && "Review your configuration and set the Nisab Standard."}
        </div>
        <div className="w-full bg-muted rounded-full h-2">
          <div className="bg-secondary h-2 rounded-full transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }}></div>
        </div>
      </div>

      <div className="space-y-6 pt-2 h-[60vh] overflow-y-auto">
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-medium text-card-foreground">Inclusive Assets</h3>
              <span className="text-xs text-muted-foreground">{selectedAssetIds.length} selected</span>
            </div>
            <AssetSelectionTable
              assets={allAssets}
              initialSelection={selectedAssetIds}
              onSelectionChange={setSelectedAssetIds}
              currency={userCurrency}
            />
            <div className="bg-accent p-3 rounded text-xs text-secondary">
              💰 Estimated Wealth: {formatCurrency(
                allAssets.filter(a => selectedAssetIds.includes(a.id)).reduce((sum, a) => sum + (Number(a.value) || 0), 0),
                userCurrency
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-medium text-card-foreground">Deductible Liabilities</h3>
              <span className="text-xs text-muted-foreground">{selectedLiabilityIds.length} selected</span>
            </div>
            <LiabilitySelectionTable
              liabilities={allLiabilities}
              selectedLiabilityIds={selectedLiabilityIds}
              onSelectionChange={setSelectedLiabilityIds}
            />
            <div className="bg-warn-soft p-3 rounded text-xs text-warn-strong flex items-center gap-2">
              <span className="text-xl">📉</span>
              <div>
                <strong>Deductible Liabilities:</strong> {formatCurrency(
                  allLiabilities.filter(l => selectedLiabilityIds.includes(l.id)).reduce((sum, l) => sum + (Number(l.amount) || 0), 0),
                  userCurrency
                )}
                <br />
                <span className="opacity-75">Only debts due within the coming lunar year are deducted.</span>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted p-4 rounded text-center">
                <span className="block text-xs text-muted-foreground uppercase">Total Assets</span>
                <span className="block text-xl font-bold text-card-foreground">{formatCurrency(preview.totalWealth, userCurrency)}</span>
              </div>
              <div className="bg-muted p-4 rounded text-center border border-success/20 bg-success-soft">
                <span className="block text-xs text-success uppercase font-medium">Net Zakatable</span>
                <span className="block text-xl font-bold text-success">{formatCurrency(preview.netZakatableWealth, userCurrency)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <DualCalendarDatePicker
                label="Hawl Start Date"
                value={creationDate}
                onChange={setCreationDate}
                className="border-border bg-accent/50"
              />
            </div>

            <div className="space-y-2">
              {/*
                Shown, not chosen. The basis comes from the selected school
                (Hanafi silver, the others gold) and the calculation reads the
                same source, so a radio here would offer a choice that does not
                change the number. Previously it did exactly that: picking Silver
                under a gold-based school displayed one threshold and applied
                another. See #521.
              */}
              <label className="block text-sm font-medium text-card-foreground">Nisab Standard</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`flex items-center justify-between p-4 rounded border ${nisabBasis === 'GOLD' ? 'border-primary bg-accent ring-1 ring-ring' : 'border-border opacity-60'}`}>
                  <div className="flex items-center">
                    <div className="me-3">
                      {nisabBasis === 'GOLD'
                        ? <span aria-hidden="true" className="block h-4 w-4 rounded-full border-4 border-secondary bg-card" />
                        : <span aria-hidden="true" className="block h-4 w-4 rounded-full border border-border" />}
                    </div>
                    <div>
                      <span className="block font-medium text-card-foreground">Gold Standard</span>
                      <span className="text-xs text-muted-foreground">Used by Shafi'i, Maliki and Hanbali</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono bg-warn-soft text-warn-strong px-2 py-1 rounded">87.48g</span>
                </div>
                <div className={`flex items-center justify-between p-4 rounded border ${nisabBasis === 'SILVER' ? 'border-primary bg-accent ring-1 ring-ring' : 'border-border opacity-60'}`}>
                  <div className="flex items-center">
                    <div className="me-3">
                      {nisabBasis === 'SILVER'
                        ? <span aria-hidden="true" className="block h-4 w-4 rounded-full border-4 border-secondary bg-card" />
                        : <span aria-hidden="true" className="block h-4 w-4 rounded-full border border-border" />}
                    </div>
                    <div>
                      <span className="block font-medium text-card-foreground">Silver Standard</span>
                      <span className="text-xs text-muted-foreground">Used by Hanafi</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono bg-muted text-muted-foreground px-2 py-1 rounded">612.36g</span>
                </div>
              </div>
            </div>

            <div className="bg-muted p-4 rounded text-center border border-border bg-accent">
              <span className="block text-xs text-secondary uppercase font-medium">Zakat Amount ({nisabBasis === 'GOLD' ? 'Gold' : 'Silver'})</span>
              <span className="block text-xl font-bold text-secondary">
                {formatCurrency(zakatAmount, userCurrency)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-between w-full pt-4 border-t border-border">
        {step > 1 ? (
          <Button variant="outline" onClick={handleBack}>
            ← Back
          </Button>
        ) : (<div />)}

        {step < 3 ? (
          <Button onClick={handleNext}>
            Next Step →
          </Button>
        ) : (
          <Button onClick={handleSubmit} className="bg-success hover:bg-success/90 text-success-foreground">
            Start Hawl Tracking
          </Button>
        )}
      </div>
    </Modal>
  );
};
