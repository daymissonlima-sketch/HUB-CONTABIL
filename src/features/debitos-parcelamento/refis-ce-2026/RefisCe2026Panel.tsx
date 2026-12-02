/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Painel modular e minimalista para simulação REFIS CE 2026 (Lei nº 19.915/2026).
 */

import React, { useState } from 'react';
import {
  REFIS_CE_2026_META,
  REFIS_TIER_DEFINITIONS,
  getTierTotalParcelas,
  getTierRemainingParcelas,
} from './constants';
import { RefisCe2026State, RefisTierId } from './types';

interface RefisCe2026PanelProps {
  value: RefisCe2026State;
  onChange: (next: RefisCe2026State) => void;
  embedded?: boolean;
}

function parseBrCurrency(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) return 0;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  } else if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = cleaned;
    } else {
      normalized = cleaned.replace(/\./g, '');
    }
  }
  const num = parseFloat(normalized);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

function formatBrNumber(value: number): string {
  return (value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const RefisCe2026Panel: React.FC<RefisCe2026PanelProps> = ({ value, onChange, embedded = false }) => {
  const [rawInputs, setRawInputs] = useState<Record<string, string>>({});

  const getFieldKey = (tierId: RefisTierId, field: 'parcelas' | 'entrada' | 'parcelaRestante' | 'totalPagar') =>
    `${tierId}_${field}`;

  const handleParcelasChange = (tierId: RefisTierId, rawVal: string) => {
    const key = getFieldKey(tierId, 'parcelas');
    const digitsOnly = rawVal.replace(/\D/g, '');
    setRawInputs((prev) => ({ ...prev, [key]: digitsOnly }));

    if (!digitsOnly) return;

    const def = REFIS_TIER_DEFINITIONS.find((d) => d.id === tierId);
    if (!def) return;

    const parsedCount = Math.min(240, Math.max(1, parseInt(digitsOnly, 10)));
    const remainingCount = Math.max(0, parsedCount - 1);
    const currentTier = value.tiers[tierId];
    const shouldRecalcTotal = !currentTier.isTotalManual || currentTier.parcelaRestante > 0;
    const nextTotal = shouldRecalcTotal
      ? Math.round((currentTier.entrada + remainingCount * currentTier.parcelaRestante) * 100) / 100
      : currentTier.totalPagar;

    onChange({
      ...value,
      tiers: {
        ...value.tiers,
        [tierId]: {
          ...currentTier,
          totalParcelas: parsedCount,
          totalPagar: nextTotal,
        },
      },
    });
  };

  const handleParcelasBlur = (tierId: RefisTierId) => {
    const key = getFieldKey(tierId, 'parcelas');
    const raw = rawInputs[key];
    const def = REFIS_TIER_DEFINITIONS.find((d) => d.id === tierId);

    setRawInputs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    if (def && raw !== undefined && (!raw.trim() || parseInt(raw, 10) < 1)) {
      const currentTier = value.tiers[tierId];
      const fallbackCount = def.totalParcelas;
      const remainingCount = Math.max(0, fallbackCount - 1);
      const shouldRecalcTotal = !currentTier.isTotalManual || currentTier.parcelaRestante > 0;
      const nextTotal = shouldRecalcTotal
        ? Math.round((currentTier.entrada + remainingCount * currentTier.parcelaRestante) * 100) / 100
        : currentTier.totalPagar;

      onChange({
        ...value,
        tiers: {
          ...value.tiers,
          [tierId]: {
            ...currentTier,
            totalParcelas: fallbackCount,
            totalPagar: nextTotal,
          },
        },
      });
    }
  };

  const handleFieldChange = (
    tierId: RefisTierId,
    field: 'entrada' | 'parcelaRestante' | 'totalPagar',
    rawVal: string
  ) => {
    const key = getFieldKey(tierId, field);
    setRawInputs((prev) => ({ ...prev, [key]: rawVal }));

    const numeric = parseBrCurrency(rawVal);
    const def = REFIS_TIER_DEFINITIONS.find((d) => d.id === tierId);
    if (!def) return;

    const currentTier = value.tiers[tierId];
    const remainingCount = getTierRemainingParcelas(currentTier, def);
    let nextEntrada = currentTier.entrada;
    let nextParcela = currentTier.parcelaRestante;
    let nextTotal = currentTier.totalPagar;
    let isTotalManual = currentTier.isTotalManual;

    if (field === 'entrada') {
      nextEntrada = numeric;
      nextTotal = Math.round((nextEntrada + remainingCount * nextParcela) * 100) / 100;
      isTotalManual = false;
    } else if (field === 'parcelaRestante') {
      nextParcela = numeric;
      nextTotal = Math.round((nextEntrada + remainingCount * nextParcela) * 100) / 100;
      isTotalManual = false;
    } else {
      nextTotal = numeric;
      isTotalManual = true;
    }

    onChange({
      ...value,
      tiers: {
        ...value.tiers,
        [tierId]: {
          ...currentTier,
          entrada: nextEntrada,
          parcelaRestante: nextParcela,
          totalPagar: nextTotal,
          isTotalManual,
        },
      },
    });
  };

  const handleFocus = (
    tierId: RefisTierId,
    field: 'entrada' | 'parcelaRestante' | 'totalPagar',
    currentNumeric: number,
    e: React.FocusEvent<HTMLInputElement>
  ) => {
    const key = getFieldKey(tierId, field);
    if (currentNumeric === 0) {
      setRawInputs((prev) => ({ ...prev, [key]: '' }));
    } else {
      e.currentTarget.select();
    }
  };

  const handleBlur = (tierId: RefisTierId, field: 'entrada' | 'parcelaRestante' | 'totalPagar') => {
    const key = getFieldKey(tierId, field);
    setRawInputs((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <div className={embedded ? 'bg-white rounded-xl border border-slate-200 overflow-hidden' : 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden'}>
      {/* Header compacto */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center gap-2.5">
          <span className="w-1 h-4 rounded-full bg-[#e4b35e] shrink-0" />
          <h3 className="text-xs sm:text-sm font-black text-[#04243b] uppercase tracking-wider">
            {REFIS_CE_2026_META.programName}
          </h3>
          <span className="text-[10px] font-semibold text-slate-400">
            {REFIS_CE_2026_META.lawLabel}
          </span>
        </div>
      </div>

      {/* Tabela reproduzindo a disposição do quadro comparativo do PDF */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#04243b] text-white text-[10px] font-bold uppercase tracking-wider">
              <th className="py-2.5 px-4 text-center w-28">Modalidade</th>
              <th className="py-2.5 px-4 text-right">Entrada (1ª Parc.)</th>
              <th className="py-2.5 px-4 text-right">Parcelas Restantes</th>
              <th className="py-2.5 px-4 text-right">Total a Pagar (R$)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {REFIS_TIER_DEFINITIONS.map((def, idx) => {
              const tier = value.tiers[def.id];
              const totalParcelas = getTierTotalParcelas(tier, def);
              const remainingParcelas = getTierRemainingParcelas(tier, def);

              const parcelasKey = getFieldKey(def.id, 'parcelas');
              const entradaKey = getFieldKey(def.id, 'entrada');
              const parcelaKey = getFieldKey(def.id, 'parcelaRestante');
              const totalKey = getFieldKey(def.id, 'totalPagar');

              const parcelasVal =
                rawInputs[parcelasKey] !== undefined
                  ? rawInputs[parcelasKey]
                  : String(totalParcelas);
              const entradaVal =
                rawInputs[entradaKey] !== undefined
                  ? rawInputs[entradaKey]
                  : formatBrNumber(tier.entrada);
              const parcelaVal =
                rawInputs[parcelaKey] !== undefined
                  ? rawInputs[parcelaKey]
                  : formatBrNumber(tier.parcelaRestante);
              const totalVal =
                rawInputs[totalKey] !== undefined
                  ? rawInputs[totalKey]
                  : formatBrNumber(tier.totalPagar);

              return (
                <tr
                  key={def.id}
                  className={`${idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'} hover:bg-[#e4b35e]/5 transition-colors`}
                >
                  <td className="py-2.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1 bg-white border border-slate-200 hover:border-slate-300 focus-within:border-[#04243b] focus-within:ring-1 focus-within:ring-[#04243b]/20 rounded-lg px-2 py-1.5 transition-all">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={parcelasVal}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => handleParcelasChange(def.id, e.target.value)}
                        onBlur={() => handleParcelasBlur(def.id)}
                        maxLength={3}
                        title="Alterar quantidade de parcelas desta faixa"
                        className="w-9 text-center font-mono text-xs font-black text-[#04243b] bg-transparent focus:outline-none"
                      />
                      <span className="text-[11px] font-black text-[#04243b]">X</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 focus-within:border-[#04243b] focus-within:ring-1 focus-within:ring-[#04243b]/20 rounded-lg px-2.5 py-1.5 transition-all">
                      <span className="text-[10px] font-bold text-slate-400">R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={entradaVal}
                        onFocus={(e) => handleFocus(def.id, 'entrada', tier.entrada, e)}
                        onChange={(e) => handleFieldChange(def.id, 'entrada', e.target.value)}
                        onBlur={() => handleBlur(def.id, 'entrada')}
                        placeholder="0,00"
                        className="w-28 text-right font-mono text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
                      />
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        {remainingParcelas}x de
                      </span>
                      <div className={`inline-flex items-center gap-1.5 border rounded-lg px-2.5 py-1.5 transition-all ${
                        remainingParcelas === 0
                          ? 'bg-slate-100 border-slate-200 opacity-60'
                          : 'bg-white border-slate-200 hover:border-slate-300 focus-within:border-[#04243b] focus-within:ring-1 focus-within:ring-[#04243b]/20'
                      }`}>
                        <span className="text-[10px] font-bold text-slate-400">R$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={remainingParcelas === 0}
                          value={remainingParcelas === 0 ? '0,00' : parcelaVal}
                          onFocus={(e) => handleFocus(def.id, 'parcelaRestante', tier.parcelaRestante, e)}
                          onChange={(e) => handleFieldChange(def.id, 'parcelaRestante', e.target.value)}
                          onBlur={() => handleBlur(def.id, 'parcelaRestante')}
                          placeholder="0,00"
                          className="w-28 text-right font-mono text-xs font-semibold text-slate-800 bg-transparent focus:outline-none disabled:cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 focus-within:border-[#04243b] focus-within:ring-1 focus-within:ring-[#04243b]/20 rounded-lg px-2.5 py-1.5 transition-all">
                      <span className="text-[10px] font-bold text-slate-400">R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={totalVal}
                        onFocus={(e) => handleFocus(def.id, 'totalPagar', tier.totalPagar, e)}
                        onChange={(e) => handleFieldChange(def.id, 'totalPagar', e.target.value)}
                        onBlur={() => handleBlur(def.id, 'totalPagar')}
                        placeholder="0,00"
                        className="w-28 text-right font-mono text-xs font-black text-[#04243b] bg-transparent focus:outline-none"
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
