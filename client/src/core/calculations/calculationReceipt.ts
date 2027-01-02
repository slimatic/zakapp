/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

/**
 * Calculation receipt inputs (schema v1).
 *
 * A record's stored figures are only as verifiable as the inputs they were
 * computed from. `calculationDetails` is the encrypted JSON blob already on
 * every record; v1 pins those inputs there so a later reader can re-check a
 * record without re-fetching a metal price or an exchange rate:
 *
 *  - nisab: the per-gram metal price frozen at creation, the gram convention
 *    applied, and whether the price was the bundled fallback;
 *  - fx: the USD-based rate used to normalise wealth into the record currency
 *    and where the rate came from;
 *  - exclusions: asset ids left out of the zakatable base, plus the per-asset
 *    modifiers that were applied.
 *
 * The field is additive. Records written before v1 carry no `schemaVersion`
 * (or another shape entirely); `readCalculationReceipt` returns null for them
 * so callers render "inputs not recorded" instead of failing.
 */

import { activeAssets } from './activeAssets';
import { getNisabStandard } from './nisab';
import { getAssetZakatableValue, isAssetZakatable, type ZakatMethodology } from './zakat';
import type { Asset } from '../../types';

export const CALCULATION_RECEIPT_SCHEMA_VERSION = 1 as const;

export type ReceiptNisabBasis = 'GOLD' | 'SILVER';
export type ReceiptFxSource = 'identity' | 'server' | 'unavailable';

export interface ReceiptAssetMod {
  assetId: string;
  /** Multiplier applied when valuing the asset (0.3 passive, 0 deferred, …). */
  modifier: number;
}

export interface CalculationReceiptV1 {
  schemaVersion: typeof CALCULATION_RECEIPT_SCHEMA_VERSION;
  nisab: {
    basis: ReceiptNisabBasis;
    pricePerGram: number | null;
    /** Gram convention id: 'tola' (87.48/612.36 g) or 'aaoifi' (85/595 g). */
    standard: string;
    /** Grams of the basis metal under that convention. */
    grams: number;
    /** True when the price came from the bundled fallback, not a live rate. */
    isFallback: boolean;
  };
  fx: {
    base: 'USD';
    currency: string;
    /** Units of `currency` per 1 USD; 1 for USD; null when no rate was available. */
    rate: number | null;
    source: ReceiptFxSource;
  };
  exclusions: {
    /** Asset ids that contributed nothing to the zakatable base. */
    assetIds: string[];
    /** Modifiers applied to included assets. */
    mods: ReceiptAssetMod[];
  };
}

/** The asset fields the receipt's exclusion list reads. */
export interface ReceiptAssetLike {
  id: string;
  type?: string;
  value?: number;
  isActive?: boolean;
  zakatEligible?: boolean | null;
  isEligibilityManual?: boolean;
  calculationModifier?: number;
  isPassiveInvestment?: boolean;
}

export interface BuildCalculationReceiptInput {
  basis: ReceiptNisabBasis;
  /** Per-gram price of the basis metal; null when no price was available. */
  pricePerGram?: number | null;
  /** Gram convention id; unknown values fall back to the default convention. */
  standard?: string | null;
  isFallback?: boolean;
  currency: string;
  /** USD-based rates (rates[code] = 1 USD in code) used to normalise wealth. */
  fxRates?: Record<string, number> | null;
  assets?: ReceiptAssetLike[];
  selectedAssetIds?: string[];
  methodology?: string;
}

/**
 * The exchange rate the record currency was normalised with. A USD record
 * converts nothing (identity); any other currency takes the server rate when a
 * usable one exists and reports `unavailable` otherwise — never a fake 1:1.
 */
export function buildFxReceipt(
  currency: string,
  fxRates?: Record<string, number> | null
): CalculationReceiptV1['fx'] {
  const code = (currency || 'USD').trim().toUpperCase() || 'USD';
  if (code === 'USD') {
    return { base: 'USD', currency: 'USD', rate: 1, source: 'identity' };
  }
  const rate = fxRates?.[code];
  if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
    return { base: 'USD', currency: code, rate, source: 'server' };
  }
  return { base: 'USD', currency: code, rate: null, source: 'unavailable' };
}

/**
 * What the calculation left out and what it adjusted, read through the same
 * predicates `calculateWealth` applies: every asset that did not reach the
 * zakatable base is an excluded id; every included asset whose zakatable value
 * differs from its face value is recorded with the effective multiplier the
 * engine applied (passive-investment 30%, deferred 0, a retirement rule, …).
 */
export function collectExclusions(
  assets: ReceiptAssetLike[],
  selectedAssetIds: string[],
  methodology: string
): CalculationReceiptV1['exclusions'] {
  const selected = new Set(selectedAssetIds);
  const included = new Set(
    activeAssets(assets as unknown as Asset[])
      .filter(asset => selected.has(asset.id) && isAssetZakatable(asset, methodology as ZakatMethodology))
      .map(asset => asset.id)
  );

  const assetIds = assets.filter(asset => !included.has(asset.id)).map(asset => asset.id);

  const mods: ReceiptAssetMod[] = [];
  for (const asset of assets) {
    if (!included.has(asset.id)) continue;
    const value = Number(asset.value) || 0;
    if (value === 0) continue;
    const zakatable = getAssetZakatableValue(asset as unknown as Asset, methodology as ZakatMethodology);
    const modifier = zakatable / value;
    if (Math.abs(modifier - 1) > 1e-9) {
      mods.push({ assetId: asset.id, modifier });
    }
  }

  return { assetIds, mods };
}

/** Build the schema-v1 receipt written into the encrypted `calculationDetails`. */
export function buildCalculationReceipt(input: BuildCalculationReceiptInput): CalculationReceiptV1 {
  const standard = getNisabStandard(input.standard ?? null);
  const grams = input.basis === 'GOLD' ? standard.goldGrams : standard.silverGrams;
  const price = input.pricePerGram;

  return {
    schemaVersion: CALCULATION_RECEIPT_SCHEMA_VERSION,
    nisab: {
      basis: input.basis,
      pricePerGram: typeof price === 'number' && Number.isFinite(price) ? price : null,
      standard: standard.id,
      grams,
      isFallback: input.isFallback === true,
    },
    fx: buildFxReceipt(input.currency, input.fxRates),
    exclusions: collectExclusions(
      input.assets ?? [],
      input.selectedAssetIds ?? [],
      input.methodology ?? 'STANDARD'
    ),
  };
}

const FX_SOURCES: ReceiptFxSource[] = ['identity', 'server', 'unavailable'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Read a stored `calculationDetails` value as a v1 receipt. Accepts the JSON
 * string the repository decrypts to (or an already-parsed object). Returns
 * null for anything older, absent or malformed — a v0/legacy blob is "inputs
 * not recorded", never a crash.
 */
export function readCalculationReceipt(raw: unknown): CalculationReceiptV1 | null {
  if (raw === null || raw === undefined) return null;

  let value: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      value = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!isRecord(value)) return null;
  if (value.schemaVersion !== CALCULATION_RECEIPT_SCHEMA_VERSION) return null;

  const nisab = value.nisab;
  const fx = value.fx;
  const exclusions = value.exclusions;
  if (!isRecord(nisab) || !isRecord(fx) || !isRecord(exclusions)) return null;

  const basis = nisab.basis;
  if (basis !== 'GOLD' && basis !== 'SILVER') return null;
  if (nisab.pricePerGram !== null && !isFiniteNumber(nisab.pricePerGram)) return null;
  if (typeof nisab.standard !== 'string' || nisab.standard === '') return null;
  if (!isFiniteNumber(nisab.grams) || nisab.grams <= 0) return null;
  if (typeof nisab.isFallback !== 'boolean') return null;

  if (fx.base !== 'USD') return null;
  if (typeof fx.currency !== 'string' || fx.currency === '') return null;
  if (fx.rate !== null && !isFiniteNumber(fx.rate)) return null;
  if (typeof fx.source !== 'string' || !FX_SOURCES.includes(fx.source as ReceiptFxSource)) return null;

  if (!Array.isArray(exclusions.assetIds) || !exclusions.assetIds.every(id => typeof id === 'string')) {
    return null;
  }
  if (
    !Array.isArray(exclusions.mods) ||
    !exclusions.mods.every(
      mod => isRecord(mod) && typeof mod.assetId === 'string' && isFiniteNumber(mod.modifier)
    )
  ) {
    return null;
  }

  return {
    schemaVersion: CALCULATION_RECEIPT_SCHEMA_VERSION,
    nisab: {
      basis,
      pricePerGram: nisab.pricePerGram as number | null,
      standard: nisab.standard,
      grams: nisab.grams,
      isFallback: nisab.isFallback,
    },
    fx: {
      base: 'USD',
      currency: fx.currency,
      rate: fx.rate as number | null,
      source: fx.source as ReceiptFxSource,
    },
    exclusions: {
      assetIds: exclusions.assetIds as string[],
      mods: exclusions.mods as ReceiptAssetMod[],
    },
  };
}
