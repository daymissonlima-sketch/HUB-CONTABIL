/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * InstallmentService.ts
 * Serviço e persistência 100% Client-Side das simulações de parcelamento.
 * Mantém a matemática e as informações exatamente como eram anteriormente no simulador original:
 * - Tributo / Modalidade do Parcelamento
 * - Valor Total Atualizado
 * - Forma de Pagamento da Entrada (À Vista ou Parcelada com Qtd e Valor)
 * - Parcelamento do Saldo / Básica (Qtd de Parcelas e Valor da Parcela)
 * - Projeção Total (Entrada Total + Parcelas Básicas)
 * Sem Selic, sem cronograma mensal e sem prazos fixos restritivos.
 */

import { DebtSimulationLink } from '../types_debits';
import { saveToIDB, getFromIDB } from '../utils/idbStorage';
import { normalizeDebtCategoryTitle } from '../utils/debtParser';

export const DEBT_SIMULATION_UPDATED_EVENT = 'moreira_lima_debt_simulations_updated';

export interface SimulationCalculationInput {
  totalDebt: number;
  downPayment?: number;
  isDownPaymentInstallment?: boolean;
  downPaymentInstallmentsCount?: number;
  downPaymentInstallmentValue?: number;
  installmentsCount: number;
  installmentValue?: number;
  parcelamentoType?: string;
}

export interface SimulationCalculationResult {
  totalDebt: number;
  totalDown: number;
  financedAmount: number;
  installmentsCount: number;
  avgInstallment: number;
  totalPaid: number;
  entradaQtd: number;
  entradaVal: number;
  isParcelada: boolean;
  parcelamentoType?: string;
}

/**
 * Executa o cálculo idêntico ao que existia anteriormente na função de simulação de parcelamento
 */
export function getSimulationResults(sim: SimulationCalculationInput): SimulationCalculationResult {
  const totalDebt = Math.max(0, sim.totalDebt || 0);
  const isParcelada = !!sim.isDownPaymentInstallment;
  const entradaQtd = isParcelada ? Math.max(1, sim.downPaymentInstallmentsCount || 12) : 1;
  
  const entradaVal = isParcelada
    ? (sim.downPaymentInstallmentValue || (sim.downPayment ? sim.downPayment / entradaQtd : 0))
    : (sim.downPayment || 0);
    
  const totalDown = isParcelada ? (entradaVal * entradaQtd) : (sim.downPayment || 0);

  const principalToFinance = Math.max(0, totalDebt - totalDown);
  const pmt = sim.installmentValue && sim.installmentValue > 0
    ? sim.installmentValue
    : (sim.installmentsCount > 0 ? principalToFinance / sim.installmentsCount : 0);

  const totalPaid = totalDown + ((sim.installmentsCount || 0) * pmt);

  return {
    totalDebt,
    totalDown,
    financedAmount: principalToFinance,
    installmentsCount: sim.installmentsCount || 0,
    avgInstallment: pmt,
    totalPaid,
    entradaQtd,
    entradaVal,
    isParcelada,
    parcelamentoType: sim.parcelamentoType
  };
}

/**
 * Formata moeda BRL
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

// --------------------------------------------------------------------------
// PERSISTÊNCIA 100% CLIENT-SIDE (LocalStorage síncrono + IndexedDB durável)
// --------------------------------------------------------------------------

function getStorageKey(companyIdOrCnpj?: string): string {
  const clean = (companyIdOrCnpj || 'global').replace(/\D/g, '') || 'global';
  return `ml_debt_simulations_${clean}`;
}

function migrateSimulationsRecord(
  rawMap: Record<string, DebtSimulationLink>
): { map: Record<string, DebtSimulationLink>; changed: boolean } {
  const next: Record<string, DebtSimulationLink> = {};
  let changed = false;

  for (const [k, sim] of Object.entries(rawMap || {})) {
    let nextKey = k;
    let nextSim = sim;

    if (k.startsWith('group:')) {
      const catPart = k.slice('group:'.length);
      const normalizedCat = normalizeDebtCategoryTitle(catPart);
      if (normalizedCat !== catPart) {
        nextKey = `group:${normalizedCat}`;
        nextSim = {
          ...sim,
          targetId: nextKey,
          debtCategory: normalizedCat,
        };
        changed = true;
      }
    } else if (sim?.debtCategory) {
      const normalizedCat = normalizeDebtCategoryTitle(sim.debtCategory);
      if (normalizedCat !== sim.debtCategory) {
        nextSim = {
          ...sim,
          debtCategory: normalizedCat,
        };
        changed = true;
      }
    }

    if (!next[nextKey] || nextKey === k) {
      next[nextKey] = nextSim;
    }
  }

  return { map: next, changed };
}

/**
 * Lê todas as simulações vinculadas a débitos/categorias de forma síncrona
 */
export function getAllLinkedSimulationsSync(
  companyIdOrCnpj?: string
): Record<string, DebtSimulationLink> {
  if (typeof window === 'undefined') return {};
  const key = getStorageKey(companyIdOrCnpj);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const { map, changed } = migrateSimulationsRecord(parsed);
    if (changed) {
      localStorage.setItem(key, JSON.stringify(map));
    }
    return map;
  } catch (e) {
    console.error('Erro ao ler simulações vinculadas do localStorage:', e);
    return {};
  }
}

/**
 * Retorna uma simulação vinculada a um débito ou categoria específica
 */
export function getLinkedSimulationSync(
  targetId: string,
  companyIdOrCnpj?: string
): DebtSimulationLink | null {
  const all = getAllLinkedSimulationsSync(companyIdOrCnpj);
  return all[targetId] || null;
}

/**
 * Salva uma simulação vinculada ao ID do débito ou ao grupo de competências
 */
export async function saveLinkedSimulation(
  sim: DebtSimulationLink,
  companyIdOrCnpj?: string
): Promise<void> {
  const key = getStorageKey(companyIdOrCnpj);
  const all = getAllLinkedSimulationsSync(companyIdOrCnpj);
  
  all[sim.targetId] = {
    ...sim,
    savedAt: new Date().toISOString()
  };

  const serialized = JSON.stringify(all);

  // 1. Atualização síncrona no LocalStorage (feedback instantâneo)
  try {
    localStorage.setItem(key, serialized);
  } catch (e) {
    console.warn('Aviso: falha ao gravar simulação no localStorage:', e);
  }

  // 2. Backup assíncrono garantido no IndexedDB
  try {
    await saveToIDB(key, serialized);
  } catch (e) {
    console.warn('Aviso: falha ao gravar simulação no IndexedDB:', e);
  }

  // 3. Notifica listeners de UI
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEBT_SIMULATION_UPDATED_EVENT, { detail: { targetId: sim.targetId } }));
  }
}

/**
 * Remove o vínculo de simulação de um débito
 */
export async function removeLinkedSimulation(
  targetId: string,
  companyIdOrCnpj?: string
): Promise<void> {
  const key = getStorageKey(companyIdOrCnpj);
  const all = getAllLinkedSimulationsSync(companyIdOrCnpj);

  if (all[targetId]) {
    delete all[targetId];
    const serialized = JSON.stringify(all);

    try {
      localStorage.setItem(key, serialized);
    } catch (e) {}

    try {
      await saveToIDB(key, serialized);
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DEBT_SIMULATION_UPDATED_EVENT, { detail: { targetId } }));
    }
  }
}

/**
 * Remove todas as simulações vinculadas de um CNPJ/empresa (e do escopo global)
 */
export async function clearAllLinkedSimulations(companyIdOrCnpj?: string): Promise<void> {
  const keys = Array.from(new Set<string>([getStorageKey(companyIdOrCnpj), getStorageKey('global')]));

  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn('Aviso: falha ao limpar simulações do localStorage:', e);
    }

    try {
      await saveToIDB(key, JSON.stringify({}));
    } catch (e) {
      console.warn('Aviso: falha ao limpar simulações no IndexedDB:', e);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEBT_SIMULATION_UPDATED_EVENT, { detail: { cleared: true } }));
  }
}

/**
 * Sincroniza do IndexedDB para o LocalStorage na inicialização
 */
export async function syncSimulationsFromIDB(companyIdOrCnpj?: string): Promise<Record<string, DebtSimulationLink>> {
  const key = getStorageKey(companyIdOrCnpj);
  try {
    const idbData = await getFromIDB(key);
    if (idbData) {
      const parsed = JSON.parse(idbData);
      const { map, changed } = migrateSimulationsRecord(parsed);
      const serialized = JSON.stringify(map);
      localStorage.setItem(key, serialized);
      if (changed) {
        await saveToIDB(key, serialized);
      }
      return map;
    }
  } catch (e) {
    console.error('Erro ao sincronizar simulações do IndexedDB:', e);
  }
  return getAllLinkedSimulationsSync(companyIdOrCnpj);
}
