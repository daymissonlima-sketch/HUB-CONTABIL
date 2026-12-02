export interface ClientInfo {
  cnpj: string;
  name: string;
}

export interface DebtItem {
  id: string;
  category: string; // e.g. "DAS SIMPLES NACIONAL", "PIS", etc.
  period: string; // e.g. "01/2026" or "02/2026"
  principal: number;
  penalty: number; // multa
  interest: number; // juros
  total: number; // principal + penalty + juros
  status?: string; // e.g. "DEVEDOR", "EM ATRASO", "SUSPENSO"
}

export interface DebtCategory {
  id: string;
  categoryType: 'TRIBUTO' | 'PARCELAMENTO' | 'MULTAS';
  origin: 'FEDERAL' | 'ESTADUAL' | 'MUNICIPAL';
  documentType: 'DARF' | 'DAS' | 'DAE' | 'DAM';
  title: string;
  scope: 'ADMINISTRATIVO' | 'DIVIDA_ATIVA';
  code?: string;
}

export interface Company {
  id: string;
  razaoSocial: string;
  cnpj: string;
  regimeTributario: 'LUCRO_REAL' | 'LUCRO_PRESUMIDO' | 'SIMPLES_NACIONAL' | 'LUCRO_ARBITRADO' | 'ISENTO_IMUNE';
  vendaVistaPercent: number; // e.g. 60
  vendaPrazoPercent: number; // e.g. 40
  endereco?: string;
  cidade?: string;
  cep?: string;
  inscEst?: string;
  pmr?: number; // Prazo Médio de Recebimento
  pr?: 'P' | 'R'; // Previsto / Realizado
  cartoesPercent?: number;
  chequesPercent?: number;
  duplicatasPercent?: number;
  contadorNome?: string;
  contadorCrc?: string;
  quadroSocietario?: string[];
  socioNome?: string;
  socioCpf?: string;
  socioQualificacao?: string;
  municipio?: string;
  estado?: string;
  uf?: string;
  createdAt: string;
  // Endereço granular detalhado (API)
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  // Contato (API)
  email?: string;
  telefone?: string;
  telefoneSecundario?: string;
  // CNAE e Atividades (API)
  cnaePrincipalCodigo?: string;
  cnaePrincipalDescricao?: string;
  cnaesSecundarios?: Array<{ codigo: string; descricao: string }>;
  // Natureza Jurídica e Porte (API)
  naturezaJuridicaCodigo?: string;
  naturezaJuridicaDescricao?: string;
  porte?: string;
  // Situação Cadastral (API)
  situacaoCadastral?: string;
  motivoSituacaoCadastral?: string;
  // Quadro Societário Expandido (API)
  sociosDetalhados?: Array<{ nome: string; documento?: string; qualificacao?: string }>;
  // Opções Tributárias Especiais (API)
  opcaoSimples?: boolean | string;
  dataOpcaoSimples?: string;
  dataExclusaoSimples?: string;
  motivoExclusaoSimples?: string;
  opcaoMei?: boolean | string;
  // Inscrições Estaduais e Municipais (API)
  situacaoInscEst?: string;
  inscMun?: string;
  // Eventos Futuros Reforma Tributária (IBS/CBS 2027)
  eventosFuturosIbsCbs?: Array<{
    regime: string; // Ex: "IBS", "CBS"
    descricao: string; // Ex: "Opção pelo regime regular"
    dataEfeito: string; // Ex: "01/01/2027"
  }>;
  // Digital Certificate integration fields
  certificateFile?: string; // Base64 content of .pfx or .p12
  certificatePassword?: string;
  certificateName?: string;
  certificateValidTo?: string;
  certificateIssuer?: string;
  certificateSerialNumber?: string;
  certificateTitular?: string;
  certificateCnpj?: string;
  ultimoNSU?: string;
  maxNSU?: string;
  autoPollEnabled?: boolean;
  consultaNfeHabilitada?: boolean;
  varredura90DiasConcluida?: boolean;
  lastPolledAt?: string;
  nextAllowedPollAt?: string;
  lastPollStatus?: string;
}

export interface IbsCbsEventoFuturo {
  regime: string;
  descricao: string;
  dataEfeito: string;
}

export interface FaturamentoItem {
  id: string;
  competencia: string; // MM/YYYY
  faturamentoTotal: number;
  vendaVista: number;
  vendaPrazo: number;
  // Estimated taxes
  estimatedTaxes: {
    pis: number;
    cofins: number;
    irpj: number;
    csll: number;
    simplesNacional?: number;
    totalTaxes: number;
  };
}

export interface ParcelamentoInput {
  totalDebt: number;
  downPayment: number;
  isDownPaymentInstallment?: boolean;
  downPaymentInstallmentsCount?: number;
  downPaymentInstallmentValue?: number;
  installmentsCount: number;
  installmentValue?: number;
  interestRate: number; // monthly %
  penaltyRate: number; // penalty %
  firstDueDate: string; // YYYY-MM-DD
  parcelamentoType: string;
}

export interface InstallmentRow {
  number: number;
  dueDate: string;
  previousBalance: number;
  amortization: number;
  interest: number;
  penalty: number;
  total: number;
  currentBalance: number;
}

export interface Accountant {
  id: string;
  nome: string;
  cpf: string;
  crc: string;
}

export interface DebtSimulationLink {
  id: string;
  targetId: string; // debt.id or category title or 'TOTAL_CONSOLIDADO' or custom_group:id
  targetType: 'DEBT_ITEM' | 'CATEGORY_GROUP' | 'TOTAL_CONSOLIDADO';
  debtPeriod?: string;
  debtCategory?: string;
  totalDebt: number;
  downPayment: number;
  isDownPaymentInstallment?: boolean;
  downPaymentInstallmentsCount?: number;
  downPaymentInstallmentValue?: number;
  installmentsCount: number;
  installmentValue?: number;
  interestRate?: number; // % monthly (e.g. 1% or SELIC)
  penaltyRate?: number;
  firstDueDate?: string;
  parcelamentoType: string;
  // Computed values
  totalPaid: number;
  avgInstallment: number;
  totalDown: number;
  financedAmount: number;
  isViable: boolean;
  viabilityReason?: string;
  savedAt: string;
  // Módulo independente (removível ao encerrar o programa): REFIS CE 2026
  refisCe2026?: import('./features/debitos-parcelamento/refis-ce-2026').RefisCe2026State;
}

export interface DebtCustomGroup {
  id: string;
  name: string;
  categories: string[];
  debtIds?: string[];
  origin?: 'FEDERAL' | 'ESTADUAL' | 'MUNICIPAL';
  organId?: string;
  color?: string;
  createdAt: string;
}


