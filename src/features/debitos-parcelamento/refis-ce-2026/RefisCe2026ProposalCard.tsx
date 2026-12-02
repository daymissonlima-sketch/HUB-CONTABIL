/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card visual da simulação REFIS CE 2026 vinculada a uma categoria ou grupo de débitos.
 */

import React from 'react';
import { Calculator, Edit2, Trash2 } from 'lucide-react';
import {
  REFIS_CE_2026_META,
  REFIS_TIER_DEFINITIONS,
  getTierTotalParcelas,
  getTierRemainingParcelas,
} from './constants';
import { RefisCe2026State } from './types';

interface RefisCe2026ProposalCardProps {
  title: string;
  refis: RefisCe2026State;
  onEdit: () => void;
  onDelete: () => void;
  hideTopHeader?: boolean;
}

function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

export const RefisCe2026ProposalCard: React.FC<RefisCe2026ProposalCardProps> = ({
  title,
  refis,
  onEdit,
  onDelete,
  hideTopHeader = false,
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col border-l-4 border-l-[#e4b35e]">
      {!hideTopHeader && (
        <div className="px-3.5 py-2.5 sm:px-4 flex items-center justify-between gap-2 bg-slate-50/90 border-b border-slate-200 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1 bg-[#04243b] text-[#e4b35e] rounded-md shrink-0">
              <Calculator className="h-3.5 w-3.5" />
            </div>
            <h5 className="text-xs font-black text-[#04243b] uppercase tracking-wide truncate">
              {title}
            </h5>
            <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#04243b] text-[#e4b35e] shrink-0">
              {REFIS_CE_2026_META.programName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="text-[10px] font-black text-[#001D3B] bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 uppercase shadow-2xs"
              title="Ajustar simulação REFIS"
            >
              <Edit2 className="h-3 w-3 text-slate-500" />
              <span>Ajustar Simulação</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 uppercase"
              title="Excluir simulação REFIS"
            >
              <Trash2 className="h-3 w-3" />
              <span>Excluir</span>
            </button>
          </div>
        </div>
      )}

      <div className="p-3 sm:p-4 bg-white">
        <div className="rounded-lg border border-slate-200 overflow-x-auto shadow-2xs">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#04243b] text-white text-[10px] uppercase font-bold tracking-wider">
                <th className="py-2 px-3 text-center">Modalidade</th>
                <th className="py-2 px-3 text-right">Entrada (1ª Parc.)</th>
                <th className="py-2 px-3 text-right">Parcelas Restantes</th>
                <th className="py-2 px-3 text-right">Total a Pagar (R$)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white font-medium">
              {REFIS_TIER_DEFINITIONS.map((def, idx) => {
                const tier = refis.tiers[def.id];
                const totalParcelas = getTierTotalParcelas(tier, def);
                const remainingParcelas = getTierRemainingParcelas(tier, def);
                return (
                  <tr key={def.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                    <td className="py-2 px-3 text-center font-black text-[#04243b] whitespace-nowrap">
                      {totalParcelas}X
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                      {formatBRL(tier?.entrada || 0)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                      {remainingParcelas}x de {formatBRL(tier?.parcelaRestante || 0)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-black text-[#04243b] whitespace-nowrap">
                      {formatBRL(tier?.totalPagar || 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
