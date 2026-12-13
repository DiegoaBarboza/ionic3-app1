import { useEffect, useRef, useState } from 'react';
import { SeloEditado } from '../components/Historico.jsx';
import AprovacoesCliente, { useAprovacoes } from '../components/AprovacoesCliente.jsx';
import { aprovacaoValida } from '../lib/aprovacao.js';
import { useProject } from '../context/ProjectContext.jsx';
import { supabase } from '../lib/supabaseClient.js';
import { updateProject } from '../data/projects.js';
import { createHours, deleteHours, updateHours } from '../data/hours.js';
import { Car, ChevronDown, ChevronRight, FileDown, FileSpreadsheet, Pencil, Printer, Trash2, X } from 'lucide-react';
import {
  OPCOES_ALMOCO,
  almocoMinutos,
  calcHoras,
  calcReembolso,
  formatAlmoco,
  formatDate,
  formatDateShort,
  formatHoras,
  formatMoney,
  temDeslocamento,
  todayLocal
} from '../lib/calc.js';
import { correctText } from '../lib/aiText.js';
import { sumHours } from '../lib/aggregate.js';
import { buildActivityReportHtml } from '../lib/report.js';
import { ensureStagesSeeded, stageColor } from '../data/stages.js';
import StatCard from '../components/StatCard.jsx';
import MoneyInput from '../components/MoneyInput.jsx';
import JornadaRapida from '../components/JornadaRapida.jsx';
import { comPrazo, criarOuEnfileirar, descartar, estaOffline, guardarCache, lerCache } from '../lib/offline.js';
import { exportarHoras } from '../lib/exportExcel.js';
import { confirmar } from '../lib/dialogo.js';

const emptyForm = (almocoPadrao = 60) => ({
  date: todayLocal(),
  start_time: '08:00',
  end_time: '17:00',
  almoco_minutos: almocoPadrao,
  description: '',
  km_ida: '',
  km_volta: '',
  valor_km: '',
  pedagio: '',
  stage_id: ''
});

export default function Hours() {
  const { project, hours, setProject, reloadProject } = useProject();
  const isMaquina = project.tipo_projeto === 'maquina';
  const almocoPadrao = project.almoco_padrao_minutos ?? 60;
  const novoForm = () => emptyForm(almocoPadrao);
  const [form, setForm] = useState(novoForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [contract, setContract] = useState({
    hourly_rate: project.hourly_rate ?? 0,
    total_hours_sold: project.total_hours_sold ?? 0
  });
  const [printStart, setPrintStart] = useState('');
  const [printEnd, setPrintEnd] = useState('');
  const [stages, setStages] = useState([]);
  const [phase, setPhase] = useState('idle');
  const [exportando, setExportando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const formRef = useRef(null);
  const [preenchido, setPreenchido] = useState(false);
  const [aviso, setAviso] = useState('');
  const [deslocAberto, setDeslocAberto] = useState(false);
  const [contratoAberto, setContratoAberto] = useState(false);
  const [descAberta, setDescAberta] = useState({});
  const { aprovacoes, recarregar: recarregarAprovacoes } = useAprovacoes(project.id);

  function irParaFormulario() {
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  /** Recebe os campos do cronômetro / "repetir última jornada" e leva o usuário pro formulário. */
  function fillFromShortcut(fields) {
    setEditingId(null);
    setForm({ ...novoForm(), ...fields });
    setPreenchido(true);
    setDeslocAberto(temDeslocamento(fields));
    irParaFormulario();
  }

  useEffect(() => {
    if (!isMaquina) return;
    let active = true;
    const chave = `etapas:${project.id}`;
    const mostrar = (s) => active && setStages(s.map((st) => ({ ...st, color: stageColor(st.stage_key) })));
    // sem internet: usa as etapas guardadas no aparelho pra dar pra lançar mesmo assim
    const guardadas = lerCache(chave)?.dados;
    if (guardadas) mostrar(guardadas);
    if (!estaOffline()) {
      comPrazo(ensureStagesSeeded(project.id))
        .then((s) => {
          guardarCache(chave, s);
          mostrar(s);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [project.id, isMaquina]);

  function stageLabel(stageId) {
    return stages.find((s) => s.id === stageId)?.stage_label || '—';
  }

  const preview = calcHoras(form.start_time, form.end_time, form.almoco_minutos);
  const viraNoite = !!form.start_time && !!form.end_time && form.end_time <= form.start_time;
  const jornadaLonga = preview > 14;
  const reembolsoPreview = calcReembolso(form);
  const consumidas = sumHours(hours);
  const vendidas = Number(project.total_hours_sold) || 0;
  const restantes = Math.max(0, vendidas - consumidas);
  const pctContrato = vendidas > 0 ? Math.round((consumidas / vendidas) * 100) : 0;

  /**
   * Dispara o agente autônomo (Edge Function + Gemini) que analisa as
   * descrições diárias e preenche pendências/sugestões/dificuldades/atraso
   * do relatório de finalização. Roda em segundo plano a cada lançamento de
   * horas; falha silenciosa para nunca travar o registro da jornada.
   */
  function triggerServiceReportAgent() {
    supabase.functions.invoke('analyze-service-report', { body: { project_id: project.id } }).catch((err) => {
      // eslint-disable-next-line no-console
      console.error('Agente de relatório indisponível:', err);
    });
  }

  async function salvarAlmocoPadrao() {
    try {
      const updated = await updateProject(project.id, { almoco_padrao_minutos: Number(form.almoco_minutos) || 0 });
      setProject(updated);
    } catch (err) {
      setError('Não foi possível salvar o padrão: ' + err.message);
    }
  }

  async function saveContract() {
    try {
      const updated = await updateProject(project.id, {
        hourly_rate: Number(contract.hourly_rate) || 0,
        total_hours_sold: Number(contract.total_hours_sold) || 0
      });
      setProject(updated);
    } catch (err) {
      setError('Não foi possível salvar o contrato: ' + err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (jornadaLonga || viraNoite) {
      const motivo = viraNoite
        ? `O fim (${form.end_time}) é antes do início (${form.start_time}), então a jornada foi contada virando a noite: ${preview}h.`
        : `A jornada deu ${preview}h.`;
      const ok = await confirmar({
        titulo: 'Confira o horário',
        mensagem: motivo,
        confirmar: 'Está certo, salvar',
        cancelar: 'Corrigir horário'
      });
      if (!ok) return;
    }
    setSaving(true);
    setError('');
    try {
      let description = form.description?.trim() || null;
      // sem sinal não dá pra revisar o texto: salva como escrito
      if (description && !estaOffline()) {
        setPhase('revisando');
        description = await correctText(description);
      }
      setPhase('salvando');
      const payload = {
        date: form.date,
        start_time: form.start_time,
        end_time: form.end_time,
        lunch: Number(form.almoco_minutos) > 0,
        almoco_minutos: Number(form.almoco_minutos) || 0,
        hours: calcHoras(form.start_time, form.end_time, form.almoco_minutos),
        description,
        km_ida: Number(form.km_ida) || 0,
        km_volta: Number(form.km_volta) || 0,
        valor_km: Number(form.valor_km) || 0,
        pedagio: Number(form.pedagio) || 0,
        stage_id: isMaquina ? form.stage_id || null : null
      };
      let ficouNaFila = false;
      if (editingId) {
        await updateHours(editingId, payload);
      } else {
        const criado = await criarOuEnfileirar('hours', project.id, payload, () => createHours(project.id, payload));
        ficouNaFila = !!criado._pendente;
      }
      const eraEdicao = !!editingId;
      setEditingId(null);
      setForm(novoForm());
      setPreenchido(false);
      setDeslocAberto(false);
      setAviso(
        ficouNaFila
          ? 'Sem internet: a jornada ficou guardada neste aparelho e será enviada sozinha quando o sinal voltar.'
          : eraEdicao
            ? `Alterações da jornada de ${formatDate(payload.date)} salvas.`
            : `Jornada de ${formatDate(payload.date)} registrada (${formatHoras(payload.hours)}).`
      );
      await reloadProject();
      if (!ficouNaFila && project.tipo_projeto === 'servico') triggerServiceReportAgent();
    } catch (err) {
      setError(
        estaOffline() && editingId
          ? 'Sem internet: editar ou excluir uma jornada já enviada só funciona com sinal.'
          : err.message
      );
    } finally {
      setSaving(false);
      setPhase('idle');
    }
  }

  function cancelarEdicao() {
    setEditingId(null);
    setForm(novoForm());
    setDeslocAberto(false);
    setError('');
  }

  function startEdit(h) {
    setEditingId(h.id);
    setAviso('');
    setError('');
    setPreenchido(false);
    setDeslocAberto(temDeslocamento(h));
    irParaFormulario();
    setForm({
      date: h.date,
      start_time: h.start_time,
      end_time: h.end_time,
      almoco_minutos: almocoMinutos(h),
      description: h.description || '',
      km_ida: h.km_ida || '',
      km_volta: h.km_volta || '',
      valor_km: h.valor_km || '',
      pedagio: h.pedagio || '',
      stage_id: h.stage_id || ''
    });
  }

  async function handleDelete(id) {
    if (!(await confirmar({ titulo: 'Excluir esta jornada?', confirmar: 'Excluir', cancelar: 'Manter', perigo: true }))) return;
    try {
      await deleteHours(id);
      await reloadProject();
    } catch (err) {
      setError(estaOffline() ? 'Sem internet: excluir uma jornada já enviada só funciona com sinal.' : err.message);
    }
  }

  async function handlePrint() {
    setGerandoPdf(true);
    setError('');
    try {
      const filtered = hours.filter((h) => (!printStart || h.date >= printStart) && (!printEnd || h.date <= printEnd));
      // o gerador de PDF só é carregado quando precisa (fica guardado no aparelho e funciona sem internet)
      const { entregarRelatorioHorasPdf } = await import('../lib/reportPdf.js');
      await entregarRelatorioHorasPdf({
        project,
        hours: filtered,
        periodStart: printStart || null,
        periodEnd: printEnd || null,
        aprovacao: aprovacaoValida(aprovacoes, hours, printStart || null, printEnd || null)
      });
    } catch (err) {
      setError('Não foi possível gerar o PDF: ' + err.message);
    } finally {
      setGerandoPdf(false);
    }
  }

  async function handleExportExcel() {
    setExportando(true);
    setError('');
    try {
      const n = await exportarHoras(project, hours, { inicio: printStart || null, fim: printEnd || null, stages });
      if (n === 0) setError('Nenhuma jornada no período escolhido — a planilha saiu vazia.');
    } catch (err) {
      setError('Não foi possível gerar a planilha: ' + err.message);
    } finally {
      setExportando(false);
    }
  }

  function handlePrintActivityReport() {
    const html = buildActivityReportHtml({ project, hours });
    const win = window.open('', '_blank');
    if (!win) {
      setError('Não foi possível abrir a janela de impressão. Verifique se o navegador está bloqueando pop-ups.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => win.print();
  }

  async function descartarPendente(h) {
    const ok = await confirmar({
      titulo: 'Descartar esta jornada?',
      mensagem: 'Ela ainda não foi enviada e some deste aparelho.',
      confirmar: 'Descartar',
      cancelar: 'Manter',
      perigo: true
    });
    if (ok) descartar(h.id);
  }

  const ultima = hours.find((h) => !h._pendente) || hours[0];
  const podeCopiarDesloc = !editingId && ultima && temDeslocamento(ultima) && !temDeslocamento(form);
  const editando = editingId ? hours.find((h) => h.id === editingId) : null;
  const pctBarra = Math.min(100, pctContrato);

  return (
    <div>
      <JornadaRapida project={project} hours={hours} setProject={setProject} onFill={fillFromShortcut} />

      <form ref={formRef} className="panel" onSubmit={handleSubmit} style={{ marginBottom: 16, scrollMarginTop: 80 }}>
        {editando ? (
          <div className="callout brand">
            <Pencil size={18} style={{ marginTop: 1 }} />
            <span className="callout-body">
              <strong>Editando a jornada de {formatDate(editando.date)}</strong>
              <br />
              Altere os campos e toque em <strong>Salvar alterações</strong>. Nada muda até você salvar.
            </span>
            <button type="button" className="ghost icon-btn" onClick={cancelarEdicao} aria-label="Cancelar edição">
              <X size={18} />
            </button>
          </div>
        ) : (
          <div className="panel-title">
            <div className="label">Nova jornada</div>
            {preenchido && <span className="badge brand">Preenchida pelo atalho, confira</span>}
          </div>
        )}

        <div className="form-row">
          <div className="field">
            <label htmlFor="h-data">Data</label>
            <input id="h-data" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="h-almoco">Almoço</label>
            <select
              id="h-almoco"
              value={form.almoco_minutos}
              onChange={(e) => setForm({ ...form, almoco_minutos: Number(e.target.value) })}
            >
              {[...new Set([...OPCOES_ALMOCO, Number(form.almoco_minutos) || 0])]
                .sort((a, b) => a - b)
                .map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? 'Sem almoço' : formatAlmoco(m)}
                    {m === almocoPadrao ? ' (padrão)' : ''}
                  </option>
                ))}
            </select>
            {Number(form.almoco_minutos) !== almocoPadrao && (
              <button type="button" className="ghost" style={{ padding: '2px 0', minHeight: 0, fontSize: 12, justifyContent: 'flex-start', color: 'var(--brand)' }} onClick={salvarAlmocoPadrao}>
                Usar {Number(form.almoco_minutos) ? formatAlmoco(form.almoco_minutos) : 'sem almoço'} como padrão
              </button>
            )}
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="h-ini">Início</label>
            <input id="h-ini" type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="h-fim">Fim</label>
            <input id="h-fim" type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="h-desc">Descrição da atividade</label>
          <textarea
            id="h-desc"
            rows={4}
            value={form.description}
            placeholder="O que foi feito hoje, problemas, pendências…"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <span className="muted" style={{ fontSize: 12 }}>
            Escreva do seu jeito: a IA revisa ortografia e concordância ao salvar.
          </span>
        </div>
        {isMaquina && (
          <div className="field">
            <label htmlFor="h-area">Área</label>
            <select id="h-area" value={form.stage_id} onChange={(e) => setForm({ ...form, stage_id: e.target.value })} required>
              <option value="">Selecione a área</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.stage_label}
                </option>
              ))}
            </select>
          </div>
        )}

        <button type="button" className="section-toggle" onClick={() => setDeslocAberto((v) => !v)} aria-expanded={deslocAberto}>
          {deslocAberto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <Car size={16} /> Deslocamento e pedágio
          {!deslocAberto && temDeslocamento(form) && (
            <span className="badge brand" style={{ marginLeft: 'auto' }}>
              {(Number(form.km_ida) || 0) + (Number(form.km_volta) || 0)} km · {formatMoney(reembolsoPreview)}
            </span>
          )}
          {!deslocAberto && !temDeslocamento(form) && (
            <span className="muted" style={{ marginLeft: 'auto', fontWeight: 400 }}>sem deslocamento</span>
          )}
        </button>
        {deslocAberto && (
          <>
            {podeCopiarDesloc && (
              <div className="chip-row">
                <button
                  type="button"
                  className="chip"
                  onClick={() =>
                    setForm({
                      ...form,
                      km_ida: ultima.km_ida || '',
                      km_volta: ultima.km_volta || '',
                      valor_km: ultima.valor_km || '',
                      pedagio: ultima.pedagio || ''
                    })
                  }
                >
                  Igual à última: {Number(ultima.km_ida) || 0} + {Number(ultima.km_volta) || 0} km
                  {Number(ultima.pedagio) > 0 ? ` · pedágio ${formatMoney(ultima.pedagio)}` : ''}
                </button>
              </div>
            )}
            <div className="form-row">
              <div className="field">
                <label htmlFor="h-kmi">KM de ida</label>
                <input id="h-kmi" type="number" inputMode="decimal" step="0.1" min="0" value={form.km_ida} onChange={(e) => setForm({ ...form, km_ida: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="h-kmv">KM de volta</label>
                <input id="h-kmv" type="number" inputMode="decimal" step="0.1" min="0" value={form.km_volta} onChange={(e) => setForm({ ...form, km_volta: e.target.value })} />
              </div>
              <div className="field">
                <label>Valor por KM (R$)</label>
                <MoneyInput value={form.valor_km} onChange={(v) => setForm({ ...form, valor_km: v })} />
              </div>
              <div className="field">
                <label>Pedágio do dia (R$)</label>
                <MoneyInput value={form.pedagio} onChange={(v) => setForm({ ...form, pedagio: v })} />
              </div>
            </div>
          </>
        )}

        <div className="callout" style={{ background: 'var(--panel-alt)', border: '1px solid var(--border)', marginTop: 4 }}>
          <span className="callout-body">
            <strong className="mono" style={{ fontSize: 17, fontFamily: 'var(--font-display)', color: jornadaLonga || viraNoite ? 'var(--negative)' : 'var(--brand-light)' }}>
              {formatHoras(preview)}
            </strong>{' '}
            <span className="muted">
              trabalhadas
              {viraNoite && <span style={{ color: 'var(--negative)' }}> · virando a noite, confira o horário</span>}
              {!viraNoite && jornadaLonga && <span style={{ color: 'var(--negative)' }}> · jornada longa, confira o horário</span>}
              {reembolsoPreview > 0 && <> · reembolso {formatMoney(reembolsoPreview)}</>}
            </span>
          </span>
        </div>

        {error && <p className="error-text">{error}</p>}
        {aviso && <div className="callout brand" role="status"><span className="callout-body">{aviso}</span></div>}
        <div className="btn-row">
          <button type="submit" className="primary" disabled={saving} style={{ flex: '1 1 200px' }}>
            {phase === 'revisando' ? 'Revisando texto…' : saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Registrar jornada'}
          </button>
          {editingId && (
            <button type="button" onClick={cancelarEdicao}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      {isMaquina ? (
        stages.some((s) => Number(s.horas_orcadas) > 0 || hours.some((h) => h.stage_id === s.id)) && (
          <div className="grid cols-4" style={{ marginBottom: 16 }}>
            {stages.map((s) => {
              const apontado = hours.filter((h) => h.stage_id === s.id).reduce((acc, h) => acc + (Number(h.hours) || 0), 0);
              const orcado = Number(s.horas_orcadas) || 0;
              if (orcado === 0 && apontado === 0) return null;
              return (
                <div key={s.id} className="stat-card" style={{ borderLeft: `4px solid ${s.color}` }}>
                  <div className="label">{s.stage_label}</div>
                  <div className="value mono">
                    {formatHoras(apontado)}
                    {orcado > 0 ? ` / ${formatHoras(orcado)}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="panel-title">
            <div className="label">Contrato de horas</div>
            <button type="button" className="ghost" style={{ minHeight: 32, padding: '4px 8px', color: 'var(--brand)' }} onClick={() => setContratoAberto((v) => !v)}>
              {contratoAberto ? 'Fechar' : 'Ajustar'}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
            <span>
              <strong className="mono" style={{ fontSize: 20 }}>{formatHoras(consumidas)}</strong>
              <span className="muted"> de {formatHoras(vendidas)} vendidas</span>
            </span>
            <span className="muted mono">{vendidas > 0 ? `${pctContrato}%` : 'sem teto'}</span>
          </div>
          <div className={'progress' + (pctContrato >= 100 ? ' danger' : pctContrato >= 80 ? ' warn' : '')}>
            <span style={{ width: `${pctBarra}%` }} />
          </div>
          <div className="muted" style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
            <span>Restam <strong>{formatHoras(restantes)}</strong></span>
            <span>Hora a <strong>{formatMoney(project.hourly_rate)}</strong></span>
            <span>Produzido <strong>{formatMoney(consumidas * (Number(project.hourly_rate) || 0))}</strong></span>
          </div>
          {pctContrato >= 80 && (
            <div className={'callout ' + (pctContrato >= 100 ? 'danger' : 'warning')} style={{ marginTop: 12, marginBottom: 0 }}>
              <span className="callout-body">
                {pctContrato >= 100
                  ? `Horas do contrato estouradas: ${formatHoras(consumidas)} de ${formatHoras(vendidas)}. Combine com o cliente antes de seguir lançando.`
                  : `${pctContrato}% das horas vendidas já foram usadas. Restam ${formatHoras(restantes)}.`}
              </span>
            </div>
          )}
          {contratoAberto && (
            <div className="form-row" style={{ marginTop: 14 }}>
              <div className="field">
                <label>Valor da hora (R$)</label>
                <MoneyInput value={contract.hourly_rate} onChange={(v) => setContract({ ...contract, hourly_rate: v })} onBlur={saveContract} />
              </div>
              <div className="field">
                <label htmlFor="h-vend">Total de horas vendidas</label>
                <input
                  id="h-vend"
                  type="number"
                  step="0.5"
                  value={contract.total_hours_sold}
                  onChange={(e) => setContract({ ...contract, total_hours_sold: e.target.value })}
                  onBlur={saveContract}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-title">
          <div className="label">Relatórios e exportação</div>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="h-pi">De</label>
            <input id="h-pi" type="date" value={printStart} onChange={(e) => setPrintStart(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="h-pf">Até</label>
            <input id="h-pf" type="date" value={printEnd} onChange={(e) => setPrintEnd(e.target.value)} />
          </div>
        </div>
        <p className="muted" style={{ margin: '-4px 0 12px' }}>Em branco = todas as jornadas.</p>
        <div className="btn-row">
          <button onClick={handlePrint} disabled={gerandoPdf}>
            <Printer size={16} /> {gerandoPdf ? 'Gerando PDF…' : 'Relatório de horas (PDF)'}
          </button>
          <button onClick={handleExportExcel} disabled={exportando}>
            <FileSpreadsheet size={16} /> {exportando ? 'Gerando planilha…' : 'Excel'}
          </button>
          {project.tipo_projeto === 'servico' && (
            <button onClick={handlePrintActivityReport}>
              <FileDown size={16} /> Relatório de atividades
            </button>
          )}
        </div>
        <AprovacoesCliente
          project={project}
          hours={hours}
          inicio={printStart}
          fim={printEnd}
          aprovacoes={aprovacoes}
          recarregar={recarregarAprovacoes}
        />
      </div>

      <div className="page-head" style={{ marginBottom: 10 }}>
        <div className="label">Jornadas ({hours.length})</div>
        {hours.length > 0 && <span className="muted mono">{formatHoras(consumidas)} no total</span>}
      </div>

      {hours.length === 0 && (
        <div className="panel empty-state">
          <p style={{ margin: 0 }}>Nenhuma jornada registrada ainda.</p>
        </div>
      )}

      {hours.length > 0 && (
        <>
          <div className="hours-cards">
            {hours.map((h) => (
              <div key={h.id} className={'hour-card' + (h.id === editingId ? ' row-editing' : '')} style={h._pendente ? { borderStyle: 'dashed' } : undefined}>
                <div className="hour-card-top">
                  <strong>{formatDateShort(h.date)}</strong>
                  <span className="hour-card-hours">{formatHoras(h.hours)}</span>
                </div>
                <div className="hour-card-meta">
                  <span>
                    {h.start_time?.slice(0, 5)}–{h.end_time?.slice(0, 5)}
                  </span>
                  <span>Almoço {formatAlmoco(almocoMinutos(h)).toLowerCase()}</span>
                  <SeloEditado registroId={h.id} />
                  {isMaquina && <span>{stageLabel(h.stage_id)}</span>}
                  {temDeslocamento(h) && (
                    <span>
                      {(Number(h.km_ida) || 0) + (Number(h.km_volta) || 0)} km
                      {Number(h.pedagio) > 0 ? ` · pedágio ${formatMoney(h.pedagio)}` : ''}
                    </span>
                  )}
                  {h._pendente && (
                    <span style={{ color: h._erro ? 'var(--negative)' : 'var(--brand)', fontWeight: 600 }}>
                      {h._erro ? 'não enviada' : 'aguardando envio'}
                    </span>
                  )}
                </div>
                {h.description && (
                  <div
                    className={'hour-card-desc' + (descAberta[h.id] ? ' open' : '')}
                    onClick={() => setDescAberta((d) => ({ ...d, [h.id]: !d[h.id] }))}
                  >
                    {h.description}
                  </div>
                )}
                <div className="hour-card-actions">
                  {h._pendente ? (
                    <button className="ghost danger" onClick={() => descartarPendente(h)}>
                      Descartar
                    </button>
                  ) : (
                    <>
                      <button className="ghost" onClick={() => startEdit(h)}>
                        <Pencil size={15} /> Editar
                      </button>
                      <button className="ghost danger" onClick={() => handleDelete(h.id)} aria-label="Excluir jornada">
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="panel table-scroll hours-table-wrap" style={{ padding: 8 }}>
            <table className="hours-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Horas</th>
                  <th>Descrição</th>
                  {isMaquina && <th>Área</th>}
                  <th>Horário</th>
                  <th>Almoço</th>
                  <th>KM</th>
                  <th>Pedágio</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {hours.map((h) => (
                  <tr key={h.id} className={h.id === editingId ? 'row-editing' : ''} style={h._pendente ? { background: 'var(--brand-soft)' } : undefined}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDateShort(h.date)}
                      <div><SeloEditado registroId={h.id} /></div>
                      {h._pendente && (
                        <div style={{ fontSize: 11, color: h._erro ? 'var(--negative)' : 'var(--brand)', fontWeight: 600 }}>
                          {h._erro ? 'não enviada' : 'aguardando envio'}
                        </div>
                      )}
                    </td>
                    <td className="mono" style={{ whiteSpace: 'nowrap', fontWeight: 650 }}>
                      {formatHoras(h.hours)}
                    </td>
                    <td className="hours-description">{h.description}</td>
                    {isMaquina && <td style={{ whiteSpace: 'nowrap' }}>{stageLabel(h.stage_id)}</td>}
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {h.start_time?.slice(0, 5)}–{h.end_time?.slice(0, 5)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatAlmoco(almocoMinutos(h))}</td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {temDeslocamento(h) ? `${Number(h.km_ida) || 0} + ${Number(h.km_volta) || 0}` : '—'}
                    </td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {Number(h.pedagio) > 0 ? formatMoney(h.pedagio) : '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {h._pendente ? (
                        <button className="ghost danger" title={h._erro || 'Ainda não foi enviada'} onClick={() => descartarPendente(h)}>
                          Descartar
                        </button>
                      ) : (
                        <>
                          <button className="ghost icon-btn" onClick={() => startEdit(h)} aria-label="Editar jornada" title="Editar">
                            <Pencil size={16} />
                          </button>
                          <button className="ghost danger icon-btn" onClick={() => handleDelete(h.id)} aria-label="Excluir jornada" title="Excluir">
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
