/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Renderizador modular em PDF do bloco REFIS CE 2026 (Lei nº 19.915/2026),
 * integrado ao relatório unificado de Débitos & Parcelamento logo abaixo dos débitos vinculados.
 */

import { jsPDF } from 'jspdf';
import {
  REFIS_CE_2026_META,
  REFIS_TIER_DEFINITIONS,
  getTierTotalParcelas,
  getTierRemainingParcelas,
} from './constants';
import { RefisCe2026State } from './types';

function formatNumber(value: number): string {
  return (value || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatBRL(value: number): string {
  return `R$ ${formatNumber(value)}`;
}

export interface RenderRefisPdfParams {
  doc: jsPDF;
  refis: RefisCe2026State;
  simNumber: number;
  titleContext: string;
  margin: number;
  pageWidth: number;
  pageHeight: number;
  currentY: number;
  includeLegalObservations?: boolean;
}

/**
 * Renderiza o bloco REFIS CE 2026 dentro do PDF unificado de Débitos & Parcelamento,
 * imediatamente abaixo dos débitos vinculados a esta simulação.
 * Retorna o novo valor de currentY após a renderização.
 */
export function renderRefisCe2026SimulationBlock({
  doc,
  refis,
  simNumber,
  titleContext,
  margin,
  pageWidth,
  pageHeight,
  currentY,
  includeLegalObservations = true,
}: RenderRefisPdfParams): number {
  const contentWidth = pageWidth - margin * 2;

  const navy = { r: 4, g: 36, b: 59 }; // #04243b
  const gold = { r: 212, g: 163, b: 78 }; // #d4a34e
  const goldText = { r: 184, g: 134, b: 45 }; // #b8862d
  const slateBg = { r: 248, g: 250, b: 252 }; // #f8fafc
  const amberBg = { r: 255, g: 251, b: 235 }; // #fffbeb
  const amberBorder = { r: 243, g: 224, b: 181 }; // #f3e0b5
  const borderLight = { r: 226, g: 232, b: 240 }; // #e2e8f0
  const textDark = { r: 15, g: 23, b: 42 }; // #0f172a
  const textBody = { r: 51, g: 65, b: 85 }; // #334155
  const textMuted = { r: 100, g: 116, b: 139 }; // #64748b

  let y = currentY + 2;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 20) {
      doc.addPage();
      y = 22;
    }
  };

  // --- BLOCO 1: QUADRO COMPARATIVO REFIS CE 2026 ---
  ensureSpace(64);

  // Linha de destaque em Dourado separando os débitos da simulação REFIS
  doc.setDrawColor(gold.r, gold.g, gold.b);
  doc.setLineWidth(0.9);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // Cabeçalho da Seção Comparativa (fiel ao PDF modelo)
  doc.setFillColor(gold.r, gold.g, gold.b);
  doc.rect(margin, y - 3.3, 1.3, 4.4, 'F');

  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(navy.r, navy.g, navy.b);
  doc.text(
    `SIMULAÇÃO #${simNumber} — REFIS CE 2026 (${REFIS_CE_2026_META.lawLabel})`,
    margin + 3.6,
    y
  );

  // Contexto do débito/prazo à direita ou logo abaixo
  y += 4.6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(textMuted.r, textMuted.g, textMuted.b);
  const subtitleLine = `${REFIS_CE_2026_META.subtitle} • ${titleContext.toUpperCase()} • Prazo de Adesão: ${REFIS_CE_2026_META.prazoAdesao}`;
  const subtitleWrapped = doc.splitTextToSize(subtitleLine, contentWidth);
  doc.text(subtitleWrapped, margin, y);
  y += subtitleWrapped.length * 3.8 + 1.5;

  // Texto introdutório do quadro comparativo (fiel ao PDF modelo)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(textBody.r, textBody.g, textBody.b);
  const introComp = doc.splitTextToSize(
    'Projeção das modalidades disponíveis conforme o número de parcelas, valores de entrada, prestações mensais subsequentes e montante consolidado com os benefícios da Lei nº 19.915/2026:',
    contentWidth
  );
  doc.text(introComp, margin, y);
  y += introComp.length * 3.9 + 2.5;

  // Tabela: Quadro Comparativo de Opções de Parcelamento (sem coluna Redução Multa/Juros)
  const q1 = Math.round(contentWidth * 0.16); // Modalidade
  const q2 = Math.round(contentWidth * 0.27); // Entrada (1ª Parc.)
  const q3 = Math.round(contentWidth * 0.30); // Parcelas Restantes
  const q4 = contentWidth - q1 - q2 - q3; // Total a Pagar (R$)

  const qx1 = margin;
  const qx2 = qx1 + q1;
  const qx3 = qx2 + q2;
  const qx4 = qx3 + q3;

  const qHeaderH = 8.2;
  doc.setFillColor(navy.r, navy.g, navy.b);
  doc.rect(margin, y, contentWidth, qHeaderH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  const qHdrY = y + 5.2;
  doc.text('Modalidade', qx1 + q1 / 2, qHdrY, { align: 'center' });
  doc.text('Entrada (1ª Parc.)', qx2 + q2 - 2.8, qHdrY, { align: 'right' });
  doc.text('Parcelas Restantes', qx3 + q3 - 2.8, qHdrY, { align: 'right' });
  doc.text('Total a Pagar (R$)', qx4 + q4 - 2.8, qHdrY, { align: 'right' });
  y += qHeaderH;

  const qRowH = 8.0;
  REFIS_TIER_DEFINITIONS.forEach((def, idx) => {
    const tier = refis.tiers[def.id];
    const totalParcelas = getTierTotalParcelas(tier, def);
    const remainingParcelas = getTierRemainingParcelas(tier, def);

    if (idx % 2 === 1) {
      doc.setFillColor(slateBg.r, slateBg.g, slateBg.b);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.rect(margin, y, contentWidth, qRowH, 'F');

    doc.setDrawColor(borderLight.r, borderLight.g, borderLight.b);
    doc.setLineWidth(0.25);
    doc.rect(margin, y, contentWidth, qRowH, 'S');
    doc.line(qx2, y, qx2, y + qRowH);
    doc.line(qx3, y, qx3, y + qRowH);
    doc.line(qx4, y, qx4, y + qRowH);

    const textY = y + 5.2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(navy.r, navy.g, navy.b);
    doc.text(`${totalParcelas}X`, qx1 + q1 / 2, textY, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textDark.r, textDark.g, textDark.b);
    doc.text(formatBRL(tier?.entrada || 0), qx2 + q2 - 2.8, textY, { align: 'right' });

    doc.text(
      `${remainingParcelas}x de ${formatBRL(tier?.parcelaRestante || 0)}`,
      qx3 + q3 - 2.8,
      textY,
      { align: 'right' }
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(navy.r, navy.g, navy.b);
    doc.text(formatBRL(tier?.totalPagar || 0), qx4 + q4 - 2.8, textY, { align: 'right' });

    y += qRowH;
  });

  // --- BLOCO 2: OBSERVAÇÕES GERAIS SOBRE O REFIS (LEI 19.915/2026) ---
  if (includeLegalObservations) {
    y += 7;
    ensureSpace(64);

    // Título da subseção
    doc.setFillColor(gold.r, gold.g, gold.b);
    doc.rect(margin, y - 3.3, 1.3, 4.4, 'F');

    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(navy.r, navy.g, navy.b);
    doc.text(`Observações Gerais sobre o REFIS (${REFIS_CE_2026_META.lawLabel})`, margin + 3.6, y);
    y += 5;

    // Caixa de Enquadramento Legal e Prazo (texto justificado com quebra automática)
    const calloutPadLeft = 4.8;
    const calloutPadRight = 4.2;
    const calloutX = margin + calloutPadLeft;
    const calloutInnerW = contentWidth - calloutPadLeft - calloutPadRight;

    doc.setFontSize(8.2);

    interface StyledWord {
      text: string;
      bold: boolean;
      width: number;
    }

    const segments: Array<{ text: string; bold: boolean }> = [
      { text: `${REFIS_CE_2026_META.enquadramentoPrefix}`, bold: true },
      {
        text: 'Parcelamento REFIS Lei 19915/2026 de débitos de ICMS/Multa, com período de adesão vigente de',
        bold: false,
      },
      { text: `${REFIS_CE_2026_META.prazoAdesao}.`, bold: true },
    ];

    const words: StyledWord[] = [];
    segments.forEach((seg) => {
      doc.setFont('helvetica', seg.bold ? 'bold' : 'normal');
      seg.text.split(/\s+/).filter(Boolean).forEach((w) => {
        words.push({ text: w, bold: seg.bold, width: doc.getTextWidth(w) });
      });
    });

    doc.setFont('helvetica', 'normal');
    const baseSpaceW = doc.getTextWidth(' ');

    const wrappedLines: StyledWord[][] = [];
    let currentLine: StyledWord[] = [];
    let currentLineWordsW = 0;

    words.forEach((word) => {
      const neededSpace = currentLine.length > 0 ? baseSpaceW : 0;
      if (currentLine.length > 0 && currentLineWordsW + neededSpace + word.width > calloutInnerW) {
        wrappedLines.push(currentLine);
        currentLine = [word];
        currentLineWordsW = word.width;
      } else {
        currentLine.push(word);
        currentLineWordsW += neededSpace + word.width;
      }
    });
    if (currentLine.length > 0) {
      wrappedLines.push(currentLine);
    }

    const lineHeight = 4.8;
    const calloutH = Math.max(13.5, wrappedLines.length * lineHeight + 5.2);

    doc.setFillColor(amberBg.r, amberBg.g, amberBg.b);
    doc.setDrawColor(amberBorder.r, amberBorder.g, amberBorder.b);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, contentWidth, calloutH, 'FD');

    doc.setFillColor(gold.r, gold.g, gold.b);
    doc.rect(margin, y, 1.4, calloutH, 'F');

    wrappedLines.forEach((lineWords, lineIdx) => {
      const lineY = y + 5.4 + lineIdx * lineHeight;
      const isLastLine = lineIdx === wrappedLines.length - 1;
      const totalWordsW = lineWords.reduce((sum, w) => sum + w.width, 0);
      const gaps = lineWords.length - 1;
      const spaceW = !isLastLine && gaps > 0 ? (calloutInnerW - totalWordsW) / gaps : baseSpaceW;

      let cursorX = calloutX;
      lineWords.forEach((w, wIdx) => {
        doc.setFont('helvetica', w.bold ? 'bold' : 'normal');
        if (w.bold) {
          doc.setTextColor(navy.r, navy.g, navy.b);
        } else {
          doc.setTextColor(textDark.r, textDark.g, textDark.b);
        }
        doc.text(w.text, cursorX, lineY);
        if (wIdx < gaps) {
          cursorX += w.width + spaceW;
        }
      });
    });

    y += calloutH + 4.5;

    // Tabela de Faixas de Parcelamento e Descontos (Lei 19.915/2026)
    const o1 = Math.round(contentWidth * 0.32);
    const o2 = Math.round(contentWidth * 0.34);
    const o3 = contentWidth - o1 - o2;

    const ox1 = margin;
    const ox2 = ox1 + o1;
    const ox3 = ox2 + o2;

    const oHeaderH = 8.2;
    doc.setFillColor(navy.r, navy.g, navy.b);
    doc.rect(margin, y, contentWidth, oHeaderH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    const oHdrY = y + 5.2;
    doc.text('Faixa de Parcelamento', ox1 + 3, oHdrY);
    doc.text('Imposto e Multa (Desc. Multa/Juros)', ox2 + o2 / 2, oHdrY, { align: 'center' });
    doc.text('Apenas Multa (Desc. Multa/Juros)', ox3 + o3 / 2, oHdrY, { align: 'center' });
    y += oHeaderH;

    const oRowH = 7.8;
    REFIS_TIER_DEFINITIONS.forEach((def, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(slateBg.r, slateBg.g, slateBg.b);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.rect(margin, y, contentWidth, oRowH, 'F');

      doc.setDrawColor(borderLight.r, borderLight.g, borderLight.b);
      doc.setLineWidth(0.25);
      doc.rect(margin, y, contentWidth, oRowH, 'S');
      doc.line(ox2, y, ox2, y + oRowH);
      doc.line(ox3, y, ox3, y + oRowH);

      const textY = y + 5.0;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(navy.r, navy.g, navy.b);
      doc.text(def.faixaLegal, ox1 + 3, textY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(goldText.r, goldText.g, goldText.b);
      doc.text(`${def.descontoImpostoMulta}% de desconto`, ox2 + o2 / 2, textY, { align: 'center' });
      doc.text(`${def.descontoApenasMulta}% de desconto`, ox3 + o3 / 2, textY, { align: 'center' });

      y += oRowH;
    });
  }

  return y + 7;
}
