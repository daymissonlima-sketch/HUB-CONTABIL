/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Ponto de entrada público do módulo independente REFIS CE 2026.
 * Para remover futuramente: excluir esta pasta e os vínculos mínimos em
 * DebtList.tsx, pdfExporter.ts e types_debits.ts.
 */

export * from './types';
export * from './constants';
export { RefisCe2026Panel } from './RefisCe2026Panel';
export { RefisCe2026ProposalCard } from './RefisCe2026ProposalCard';
export { renderRefisCe2026SimulationBlock } from './pdfExporter';
