/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Parâmetros legais e constantes do REFIS CE 2026 — Lei nº 19.915/2026.
 */

import { RefisCe2026State, RefisTierDefinition, RefisTierId, RefisTipoDebito } from './types';

export const REFIS_CE_2026_STORAGE_KEY = 'moreira_lima_refis_ce_2026_v1';

export const REFIS_CE_2026_META = {
  programName: 'REFIS CE 2026',
  subtitle: 'Programa REFIS — Lei nº 19.915/2026 (Débitos de ICMS / Multa)',
  lawLabel: 'Lei 19.915/2026',
  lawNumber: '19.915/2026',
  prazoAdesao: '03/11/2026 a 30/12/2026',
  enquadramentoPrefix: 'Enquadramento Legal e Prazo:',
  enquadramentoBodyBeforeDate: 'Parcelamento REFIS Lei 19915/2026 de débitos de ICMS/Multa, com período de adesão vigente de ',
};

export const REFIS_TIER_DEFINITIONS: RefisTierDefinition[] = [
  {
    id: '3x',
    label: '3X',
    totalParcelas: 3,
    parcelasRestantesCount: 2,
    faixaLegal: 'De 02 até 03 parcelas',
    descontoImpostoMulta: 90,
    descontoApenasMulta: 75,
  },
  {
    id: '12x',
    label: '12X',
    totalParcelas: 12,
    parcelasRestantesCount: 11,
    faixaLegal: 'De 04 até 12 parcelas',
    descontoImpostoMulta: 85,
    descontoApenasMulta: 70,
  },
  {
    id: '30x',
    label: '30X',
    totalParcelas: 30,
    parcelasRestantesCount: 29,
    faixaLegal: 'De 13 até 30 parcelas',
    descontoImpostoMulta: 75,
    descontoApenasMulta: 65,
  },
  {
    id: '60x',
    label: '60X',
    totalParcelas: 60,
    parcelasRestantesCount: 59,
    faixaLegal: 'De 31 até 60 parcelas',
    descontoImpostoMulta: 65,
    descontoApenasMulta: 55,
  },
];

export function getTierDiscountPercent(tier: RefisTierDefinition, tipoDebito: RefisTipoDebito): number {
  return tipoDebito === 'APENAS_MULTA' ? tier.descontoApenasMulta : tier.descontoImpostoMulta;
}

export function getTierTotalParcelas(
  tier: { totalParcelas?: number } | undefined,
  def: RefisTierDefinition
): number {
  const val = Number(tier?.totalParcelas);
  return Number.isFinite(val) && val >= 1 ? Math.floor(val) : def.totalParcelas;
}

export function getTierRemainingParcelas(
  tier: { totalParcelas?: number } | undefined,
  def: RefisTierDefinition
): number {
  return Math.max(0, getTierTotalParcelas(tier, def) - 1);
}

export function createInitialRefisCe2026State(): RefisCe2026State {
  const tiers = {} as Record<RefisTierId, { id: RefisTierId; totalParcelas: number; entrada: number; parcelaRestante: number; totalPagar: number; isTotalManual: boolean }>;
  for (const def of REFIS_TIER_DEFINITIONS) {
    tiers[def.id] = {
      id: def.id,
      totalParcelas: def.totalParcelas,
      entrada: 0,
      parcelaRestante: 0,
      totalPagar: 0,
      isTotalManual: false,
    };
  }
  return {
    tipoDebito: 'IMPOSTO_E_MULTA',
    tiers,
  };
}

export function loadStoredRefisCe2026State(): RefisCe2026State {
  try {
    const raw = localStorage.getItem(REFIS_CE_2026_STORAGE_KEY);
    if (!raw) return createInitialRefisCe2026State();
    const parsed = JSON.parse(raw);
    const initial = createInitialRefisCe2026State();
    if (!parsed || typeof parsed !== 'object') return initial;

    const tipoDebito: RefisTipoDebito =
      parsed.tipoDebito === 'APENAS_MULTA' ? 'APENAS_MULTA' : 'IMPOSTO_E_MULTA';

    const mergedTiers = { ...initial.tiers };
    if (parsed.tiers && typeof parsed.tiers === 'object') {
      for (const def of REFIS_TIER_DEFINITIONS) {
        const storedTier = parsed.tiers[def.id];
        if (storedTier && typeof storedTier === 'object') {
          const parsedParcelas = Number(storedTier.totalParcelas);
          mergedTiers[def.id] = {
            id: def.id,
            totalParcelas:
              Number.isFinite(parsedParcelas) && parsedParcelas >= 1
                ? Math.floor(parsedParcelas)
                : def.totalParcelas,
            entrada: Number(storedTier.entrada) || 0,
            parcelaRestante: Number(storedTier.parcelaRestante) || 0,
            totalPagar: Number(storedTier.totalPagar) || 0,
            isTotalManual: Boolean(storedTier.isTotalManual),
          };
        }
      }
    }
    return { tipoDebito, tiers: mergedTiers };
  } catch {
    return createInitialRefisCe2026State();
  }
}

export function saveStoredRefisCe2026State(state: RefisCe2026State): void {
  try {
    localStorage.setItem(REFIS_CE_2026_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredRefisCe2026State(): void {
  try {
    localStorage.removeItem(REFIS_CE_2026_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function hasAnyRefisCe2026Value(state: RefisCe2026State): boolean {
  return REFIS_TIER_DEFINITIONS.some((def) => {
    const t = state.tiers[def.id];
    return t && (t.entrada > 0 || t.parcelaRestante > 0 || t.totalPagar > 0);
  });
}
