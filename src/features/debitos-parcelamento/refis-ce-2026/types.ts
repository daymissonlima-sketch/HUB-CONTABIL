/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Módulo independente: Simulação REFIS CE 2026 (Lei nº 19.915/2026)
 * Estruturado para fácil remoção após o encerramento do programa.
 */

export type RefisTierId = '3x' | '12x' | '30x' | '60x';

export type RefisTipoDebito = 'IMPOSTO_E_MULTA' | 'APENAS_MULTA';

export interface RefisTierValues {
  id: RefisTierId;
  totalParcelas?: number;
  entrada: number;
  parcelaRestante: number;
  totalPagar: number;
  isTotalManual?: boolean;
}

export interface RefisCe2026State {
  tipoDebito: RefisTipoDebito;
  tiers: Record<RefisTierId, RefisTierValues>;
}

export interface RefisTierDefinition {
  id: RefisTierId;
  label: string;
  totalParcelas: number;
  parcelasRestantesCount: number;
  faixaLegal: string;
  descontoImpostoMulta: number;
  descontoApenasMulta: number;
}
