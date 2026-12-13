import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { almocoMinutos, calcReembolso, formatAlmoco, formatDate, formatHoras, formatMoney } from './calc.js';
import { LOGO_DATA_URI } from './logo.js';

/**
 * Relatório de horas em PDF de verdade, gerado no próprio app.
 *
 * Antes o relatório era uma página impressa pelo navegador, e o Android
 * ignora o "A4 deitado" da página: saía em pé, miúdo e sem as cores. Gerando
 * o arquivo aqui, sai igual em qualquer aparelho: A4 paisagem, logo da
 * Zênite (quem emite é a empresa), KM ida / KM volta / Pedágio em colunas
 * separadas e sem caixa de total de reembolso.
 */

const COR = {
  texto: [26, 31, 39],
  titulo: [16, 20, 26],
  suave: [107, 114, 128],
  rotulo: [139, 150, 165],
  azul: [31, 138, 166],
  borda: [227, 231, 236],
  cabecalho: [16, 20, 26],
  cabecalhoTexto: [232, 236, 241],
  zebra: [247, 249, 251],
  pilula: [232, 248, 251],
  pilulaBorda: [199, 238, 245]
};

const PAGINA = { largura: 297, altura: 210, margem: 10 };

function textoKm(v) {
  return Number(v) > 0 ? `${Number(v)} km` : '—';
}

/** Linhas da tabela (mesma regra do relatório antigo): ordem por data, deslocamento só se houver. */
export function linhasRelatorioHoras(hours) {
  const temDeslocamento = hours.some((h) => calcReembolso(h) > 0);
  const linhas = hours
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((h) => {
      const base = [
        formatDate(h.date),
        h.start_time || '—',
        h.end_time || '—',
        formatAlmoco(almocoMinutos(h)),
        formatHoras(h.hours),
        h.description || ''
      ];
      return temDeslocamento
        ? [...base, textoKm(h.km_ida), textoKm(h.km_volta), Number(h.pedagio) > 0 ? formatMoney(Number(h.pedagio)) : '—']
        : base;
    });
  const colunas = ['Data', 'Início', 'Fim', 'Almoço', 'Horas', 'Descrição', ...(temDeslocamento ? ['KM ida', 'KM volta', 'Pedágio'] : [])];
  return { colunas, linhas, temDeslocamento };
}

function faixaTopo(doc) {
  // degradê azul → verde da faixa do topo
  const de = [47, 184, 220];
  const ate = [47, 212, 169];
  const passos = 40;
  const w = PAGINA.largura / passos;
  for (let i = 0; i < passos; i++) {
    const t = i / (passos - 1);
    doc.setFillColor(...de.map((c, k) => Math.round(c + (ate[k] - c) * t)));
    doc.rect(i * w, 0, w + 0.2, 2.2, 'F');
  }
}

function rotuloValor(doc, x, y, rotulo, valor) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COR.rotulo);
  doc.text(rotulo.toUpperCase(), x, y);
  doc.setFontSize(9.5);
  doc.setTextColor(...COR.texto);
  doc.text(valor || '—', x, y + 4.6);
}

/** Monta o documento (jsPDF). Funciona no navegador e no Node (testes e manual). */
export function montarRelatorioHorasPdf({ project, hours, periodStart, periodEnd, aprovacao = null, compactar = true }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: compactar });
  const { margem: M, largura: W, altura: H } = PAGINA;
  const util = W - 2 * M;
  doc.setProperties({ title: `Relatório de Horas — ${project.name}`, author: 'Zênite Robótica', creator: 'Zentro Projects' });

  // cabeçalho: logo + "Relatório de horas" + nome do projeto
  doc.addImage(LOGO_DATA_URI, 'PNG', M, 9, 13, 13);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COR.azul);
  doc.text('RELATÓRIO DE HORAS', M + 17, 13.5, { charSpace: 0.3 });
  doc.setFontSize(16);
  doc.setTextColor(...COR.titulo);
  doc.text(doc.splitTextToSize(project.name || '', util - 17)[0], M + 17, 20.5);

  const periodo = periodStart && periodEnd ? `${formatDate(periodStart)} a ${formatDate(periodEnd)}` : 'Todo o período';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COR.suave);
  doc.text(`Período: ${periodo}`, M, 29);

  // quadro com cliente, local, contato e valor da hora
  const yQuadro = 32;
  doc.setDrawColor(...COR.borda);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(M, yQuadro, util, 22, 3, 3, 'FD');
  const col2 = M + util / 2 + 4;
  rotuloValor(doc, M + 5, yQuadro + 6, 'Cliente', project.client_name);
  rotuloValor(doc, col2, yQuadro + 6, 'Local', project.location);
  rotuloValor(doc, M + 5, yQuadro + 15.5, 'Contato do cliente', project.client_contact);
  rotuloValor(doc, col2, yQuadro + 15.5, 'Valor da hora', formatMoney(project.hourly_rate));

  // tabela de jornadas
  const { colunas, linhas, temDeslocamento } = linhasRelatorioHoras(hours);
  const estreita = { halign: 'left', cellWidth: 'wrap' };
  const estilosColuna = { 0: estreita, 1: estreita, 2: estreita, 3: estreita, 4: { ...estreita, fontStyle: 'bold' }, 5: { cellWidth: 'auto' } };
  if (temDeslocamento) Object.assign(estilosColuna, { 6: { cellWidth: 18 }, 7: { cellWidth: 21 }, 8: { cellWidth: 21 } });
  autoTable(doc, {
    startY: yQuadro + 27,
    head: [colunas],
    body: linhas.length ? linhas : [[{ content: 'Sem jornadas neste período.', colSpan: colunas.length }]],
    margin: { left: M, right: M, top: 14, bottom: 14 },
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 8.5, textColor: COR.texto, cellPadding: { top: 2.4, bottom: 2.4, left: 2.6, right: 2.6 }, valign: 'top', overflow: 'linebreak', lineColor: [237, 240, 243], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: COR.cabecalho, textColor: COR.cabecalhoTexto, fontSize: 7.5, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: COR.zebra },
    columnStyles: estilosColuna,
    rowPageBreak: 'avoid',
    didParseCell: (d) => {
      if (d.section === 'head') d.cell.text = d.cell.text.map((t) => t.toUpperCase());
    }
  });

  // total de horas, aprovação e assinaturas
  let y = doc.lastAutoTable.finalY + 7;
  const precisa = 12 + (aprovacao ? 7 : 0) + 30;
  if (y + precisa > H - M) {
    doc.addPage();
    y = 16;
  }
  const totalHoras = hours.reduce((acc, h) => acc + (Number(h.hours) || 0), 0);
  const total = `Total de horas: ${formatHoras(totalHoras)}`;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  const largPilula = doc.getTextWidth(total) + 12;
  doc.setFillColor(...COR.pilula);
  doc.setDrawColor(...COR.pilulaBorda);
  doc.roundedRect(M, y, largPilula, 8, 4, 4, 'FD');
  doc.setTextColor(...COR.azul);
  doc.text(total, M + 6, y + 5.4);
  y += 8;

  if (aprovacao) {
    const quando = new Date(aprovacao.respondido_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COR.suave);
    doc.text(`Aprovado pelo cliente por ${aprovacao.respondido_por} em ${quando}, via link de aprovação do Zentro Projects.`, M, y);
  }

  const yAss = Math.min(y + 24, H - M - 6);
  doc.setDrawColor(199, 204, 212);
  doc.setLineWidth(0.3);
  const largAss = util / 2 - 15;
  [M, M + util / 2 + 15].forEach((x, i) => {
    doc.line(x, yAss, x + largAss, yAss);
    doc.setFontSize(8.5);
    doc.setTextColor(...COR.suave);
    doc.text(i === 0 ? 'Responsável técnico' : 'Cliente', x + largAss / 2, yAss + 4.5, { align: 'center' });
  });

  // rodapé com página x de y
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    faixaTopo(doc);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COR.rotulo);
    doc.text(`${project.name} · ${periodo}`, M, H - 5);
    doc.text(`Página ${p} de ${paginas}`, W - M, H - 5, { align: 'right' });
  }
  return doc;
}

function nomeArquivo(project, periodStart, periodEnd) {
  const limpo = (t) =>
    String(t || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w]+/g, '-')
      .replace(/^-|-$/g, '');
  const periodo = periodStart && periodEnd ? `_${periodStart}_a_${periodEnd}` : '';
  return `Relatorio-de-horas_${limpo(project.name).slice(0, 60)}${periodo}.pdf`;
}

/**
 * Gera e entrega o PDF: no celular abre o "Compartilhar" (WhatsApp, Drive,
 * e-mail, salvar em arquivos); no computador baixa o arquivo.
 */
export async function entregarRelatorioHorasPdf(dados) {
  const doc = montarRelatorioHorasPdf(dados);
  const nome = nomeArquivo(dados.project, dados.periodStart, dados.periodEnd);
  const blob = doc.output('blob');
  const arquivo = typeof File === 'function' ? new File([blob], nome, { type: 'application/pdf' }) : null;
  const toque = globalThis.matchMedia?.('(pointer: coarse)').matches;
  if (toque && arquivo && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: `Relatório de horas — ${dados.project.name}` });
      return 'compartilhado';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelado';
      // compartilhar falhou (ex.: demorou para gerar): baixa o arquivo
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'baixado';
}
