import { useEffect, useRef, useState } from 'react';
import { useProject } from '../context/ProjectContext.jsx';
import {
  ensureStagesSeeded,
  recalcAndSaveSchedule,
  stageColor,
  stageStatusInfo,
  sumHoursByStage,
  updateStage,
  STAGE_STATUS
} from '../data/stages.js';
import { listStageTeam, listPessoas, assignPessoaToStage, removePessoaFromStage } from '../data/pessoas.js';
import { listFornecedores, createFornecedor } from '../data/fornecedores.js';
import {
  ENCOMENDA_STATUS_INFO,
  TIPO_ENCOMENDA,
  createEncomenda,
  deleteEncomenda,
  encomendaStatus,
  listEncomendas,
  updateEncomenda
} from '../data/encomendas.js';
import { PECA_STATUS, createPeca, custoPeca, deletePeca, listPecas, pecaStatusInfo, resumoBom, updatePeca } from '../data/pecas.js';
import MoneyInput from '../components/MoneyInput.jsx';
import { formatDate, formatHoras, formatMoney, todayLocal } from '../lib/calc.js';
import { confirmar } from '../lib/dialogo.js';

const emptyEncomenda = {
  descricao: '',
  fornecedor_id: '',
  tipo: 'peca_comprada',
  data_pedido: '',
  prazo_combinado: '',
  data_entrega: '',
  observacoes: ''
};

const emptyPeca = {
  item: '',
  quantidade: 1,
  unidade: 'un',
  status: 'a_comprar',
  encomenda_id: '',
  preco_unitario: '',
  fornecedor_id: '',
  observacoes: ''
};

function isStageAtrasada(stage) {
  const today = todayLocal();
  return stage.status !== 'concluida' && stage.planned_end && stage.planned_end < today;
}

function StatusChip({ status }) {
  const info = stageStatusInfo(status);
  return (
    <span
      className="badge"
      style={{ background: `${info.color}22`, borderColor: `${info.color}55`, color: `color-mix(in srgb, ${info.color} 72%, var(--text))`, fontWeight: 600 }}
    >
      {info.label}
    </span>
  );
}

function TeamPicker({ stage, team, pessoas, onAdd, onRemove }) {
  const [pessoaId, setPessoaId] = useState('');
  const stageTeam = team.filter((t) => t.stage_id === stage.id);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {stageTeam.length === 0 && <span className="muted">Sem responsável definido.</span>}
        {stageTeam.map((t) => (
          <span key={t.id} className="badge">
            {t.pessoas?.nome}
            {t.papel ? ` · ${t.papel}` : ''}{' '}
            <button
              className="ghost"
              style={{ padding: '0 2px', marginLeft: 4, fontSize: 11 }}
              onClick={() => onRemove(t.id)}
              title="Remover"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <select value={pessoaId} onChange={(e) => setPessoaId(e.target.value)} style={{ flex: 1 }}>
          <option value="">+ adicionar pessoa…</option>
          {pessoas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} {p.especialidade ? `(${p.especialidade})` : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            if (!pessoaId) return;
            onAdd(stage, pessoaId);
            setPessoaId('');
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function Gantt({ stages }) {
  const withDates = stages.filter((s) => s.planned_start && s.planned_end);
  if (withDates.length === 0) {
    return <p className="muted">Preencha as datas previstas das etapas para ver o cronograma visual.</p>;
  }
  const toTime = (d) => new Date(d + 'T00:00:00').getTime();
  const allDates = stages.flatMap((s) => [s.planned_start, s.planned_end, s.actual_start, s.actual_end]).filter(Boolean);
  const min = Math.min(...allDates.map(toTime));
  const max = Math.max(...allDates.map(toTime));
  const span = Math.max(max - min, 86400000);
  const todayPct = Math.min(100, Math.max(0, ((Date.now() - min) / span) * 100));
  const ticks = buildGanttTicks(min, max);

  const LABEL_W = 190;
  const HEADER_H = 26;
  const ROW_H = 34;
  const chartHeight = HEADER_H + ROW_H * stages.length;

  return (
    <div style={{ minWidth: 680 }}>
      <div style={{ display: 'flex' }}>
        <div style={{ width: LABEL_W, flexShrink: 0 }}>
          <div style={{ height: HEADER_H }} />
          {stages.map((s) => (
            <div key={s.id} style={{ height: ROW_H, display: 'flex', alignItems: 'center', fontSize: 13 }}>
              {s.stage_label}
            </div>
          ))}
        </div>

        <div style={{ flex: 1, position: 'relative', height: chartHeight }}>
          {ticks.map((t, i) => {
            const pct = ((t.getTime() - min) / span) * 100;
            return (
              <div key={i} style={{ position: 'absolute', left: `${pct}%`, top: 0, bottom: 0 }}>
                <div style={{ position: 'absolute', top: 0, bottom: 0, width: 1, background: 'var(--border)' }} />
                <div
                  className="muted"
                  style={{ position: 'absolute', top: 0, left: 4, fontSize: 11, whiteSpace: 'nowrap' }}
                >
                  {ganttTickLabel(t)}
                </div>
              </div>
            );
          })}
          <div
            style={{ position: 'absolute', left: `${todayPct}%`, top: 0, bottom: 0, width: 2, background: 'var(--negative)', opacity: 0.6 }}
          />

          {stages.map((s, i) => {
            const hasPlanned = s.planned_start && s.planned_end;
            const hasActual = s.actual_start;
            const pStart = hasPlanned ? ((toTime(s.planned_start) - min) / span) * 100 : 0;
            const pWidth = hasPlanned ? Math.max(1, ((toTime(s.planned_end) - toTime(s.planned_start)) / span) * 100) : 0;
            const aEnd = s.actual_end || todayLocal();
            const aStart = hasActual ? ((toTime(s.actual_start) - min) / span) * 100 : 0;
            const aWidth = hasActual ? Math.max(1, ((toTime(aEnd) - toTime(s.actual_start)) / span) * 100) : 0;
            const rowTop = HEADER_H + i * ROW_H;
            return (
              <div key={s.id}>
                {hasPlanned && (
                  <div
                    title={`Previsto: ${formatDate(s.planned_start)} a ${formatDate(s.planned_end)}`}
                    style={{
                      position: 'absolute',
                      left: `${pStart}%`,
                      width: `${pWidth}%`,
                      top: rowTop + 4,
                      height: 10,
                      borderRadius: 4,
                      background: s.color
                    }}
                  />
                )}
                {hasActual && (
                  <div
                    title={`Real: ${formatDate(s.actual_start)}${s.actual_end ? ' a ' + formatDate(s.actual_end) : ' (em andamento)'}`}
                    style={{
                      position: 'absolute',
                      left: `${aStart}%`,
                      width: `${aWidth}%`,
                      top: rowTop + 18,
                      height: 10,
                      borderRadius: 4,
                      background: s.color,
                      opacity: 0.45
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>
        Barra cheia = previsto · barra clara = realizado · linha vermelha = hoje.
      </p>
    </div>
  );
}

const GANTT_MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function ganttTickLabel(d) {
  return `${String(d.getDate()).padStart(2, '0')}/${GANTT_MESES[d.getMonth()]}`;
}

/** Marcas verticais do cronograma: semanais se o período for curto, mensais se for longo. */
function buildGanttTicks(min, max) {
  const spanDays = (max - min) / 86400000;
  const ticks = [];
  if (spanDays <= 45) {
    const t = new Date(min);
    t.setHours(0, 0, 0, 0);
    while (t.getTime() <= max) {
      ticks.push(new Date(t));
      t.setDate(t.getDate() + 7);
    }
  } else {
    const t = new Date(min);
    t.setDate(1);
    t.setHours(0, 0, 0, 0);
    while (t.getTime() <= max) {
      ticks.push(new Date(t));
      t.setMonth(t.getMonth() + 1);
    }
  }
  return ticks;
}

export default function MachineProject() {
  const { project } = useProject();
  const [stages, setStages] = useState([]);
  const [team, setTeam] = useState([]);
  const [pessoas, setPessoas] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [horasApontadas, setHorasApontadas] = useState({});
  const [loadingStages, setLoadingStages] = useState(true);
  const [encomendas, setEncomendas] = useState([]);
  const [form, setForm] = useState(emptyEncomenda);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [novoFornecedor, setNovoFornecedor] = useState('');
  const [pecas, setPecas] = useState([]);
  const [pecaForm, setPecaForm] = useState(emptyPeca);
  const [editingPecaId, setEditingPecaId] = useState(null);
  const pecaFormRef = useRef(null);
  const encomendaFormRef = useRef(null);
  const [savingPeca, setSavingPeca] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingStages(true);
      try {
        const seeded = await ensureStagesSeeded(project.id);
        const recalculated = await recalcAndSaveSchedule(seeded);
        const [tm, ps, forn, horas, enc, pcs] = await Promise.all([
          listStageTeam(project.id),
          listPessoas(),
          listFornecedores(),
          sumHoursByStage(project.id),
          listEncomendas(project.id),
          listPecas(project.id)
        ]);
        if (!active) return;
        setStages(recalculated.map((s) => ({ ...s, color: stageColor(s.stage_key) })));
        setTeam(tm);
        setPessoas(ps);
        setFornecedores(forn);
        setHorasApontadas(horas);
        setEncomendas(enc);
        setPecas(pcs);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoadingStages(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [project.id]);

  async function reloadEncomendas() {
    setEncomendas(await listEncomendas(project.id));
  }

  async function reloadFornecedores() {
    setFornecedores(await listFornecedores());
  }

  async function handleStageField(stage, field, value) {
    const updated = await updateStage(stage.id, { [field]: value === '' ? null : value });
    let next = stages.map((s) => (s.id === stage.id ? { ...updated, color: s.color } : s));
    if (field === 'planned_start' || field === 'duracao_dias' || field === 'actual_end') {
      const sorted = [...next].sort((a, b) => a.stage_order - b.stage_order);
      const recalculated = await recalcAndSaveSchedule(sorted);
      next = recalculated.map((s) => ({ ...s, color: stageColor(s.stage_key) }));
    }
    setStages(next);
  }

  async function handleAddTeam(stage, pessoaId) {
    const row = await assignPessoaToStage(project.id, stage.id, pessoaId);
    setTeam((prev) => [...prev, row]);
  }

  async function handleRemoveTeam(id) {
    await removePessoaFromStage(id);
    setTeam((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleQuickAddFornecedor() {
    if (!novoFornecedor.trim()) return;
    const f = await createFornecedor({ nome: novoFornecedor.trim() });
    setNovoFornecedor('');
    await reloadFornecedores();
    setForm((prev) => ({ ...prev, fornecedor_id: f.id }));
  }

  async function handleEncomendaSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        descricao: form.descricao,
        fornecedor_id: form.fornecedor_id || null,
        tipo: form.tipo,
        data_pedido: form.data_pedido || null,
        prazo_combinado: form.prazo_combinado || null,
        data_entrega: form.data_entrega || null,
        observacoes: form.observacoes || null
      };
      if (editingId) {
        await updateEncomenda(editingId, payload);
      } else {
        await createEncomenda(project.id, payload);
      }
      setEditingId(null);
      setForm(emptyEncomenda);
      await reloadEncomendas();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(e) {
    setEditingId(e.id);
    setTimeout(() => encomendaFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    setForm({
      descricao: e.descricao || '',
      fornecedor_id: e.fornecedor_id || '',
      tipo: e.tipo || 'peca_comprada',
      data_pedido: e.data_pedido || '',
      prazo_combinado: e.prazo_combinado || '',
      data_entrega: e.data_entrega || '',
      observacoes: e.observacoes || ''
    });
  }

  async function handleDeleteEncomenda(id) {
    if (!(await confirmar({ titulo: 'Excluir esta encomenda?', mensagem: 'Peças vinculadas a ela ficam sem encomenda.', confirmar: 'Excluir', cancelar: 'Manter', perigo: true }))) return;
    await deleteEncomenda(id);
    await reloadEncomendas();
  }

  async function reloadPecas() {
    setPecas(await listPecas(project.id));
  }

  async function handlePecaSubmit(e) {
    e.preventDefault();
    setSavingPeca(true);
    setError('');
    try {
      const payload = {
        item: pecaForm.item,
        quantidade: Number(pecaForm.quantidade) || 0,
        unidade: pecaForm.unidade || 'un',
        status: pecaForm.status,
        encomenda_id: pecaForm.encomenda_id || null,
        preco_unitario: pecaForm.preco_unitario === '' || pecaForm.preco_unitario == null ? null : Number(pecaForm.preco_unitario),
        fornecedor_id: pecaForm.fornecedor_id || null,
        observacoes: pecaForm.observacoes || null
      };
      if (editingPecaId) {
        await updatePeca(editingPecaId, payload);
      } else {
        await createPeca(project.id, payload);
      }
      setEditingPecaId(null);
      setPecaForm(emptyPeca);
      await reloadPecas();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPeca(false);
    }
  }

  function startEditPeca(p) {
    setEditingPecaId(p.id);
    setTimeout(() => pecaFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    setPecaForm({
      item: p.item || '',
      quantidade: p.quantidade ?? 1,
      unidade: p.unidade || 'un',
      status: p.status || 'a_comprar',
      encomenda_id: p.encomenda_id || '',
      preco_unitario: p.preco_unitario ?? '',
      fornecedor_id: p.fornecedor_id || '',
      observacoes: p.observacoes || ''
    });
  }

  const [gerandoId, setGerandoId] = useState(null);

  /** Cria a encomenda a partir da peça (descrição, fornecedor, pedido hoje) e já vincula. */
  async function handleGerarEncomenda(p) {
    setGerandoId(p.id);
    setError('');
    try {
      const enc = await createEncomenda(project.id, {
        descricao: `${p.quantidade} ${p.unidade || 'un'} — ${p.item}`,
        fornecedor_id: p.fornecedor_id || null,
        tipo: 'peca_comprada',
        data_pedido: todayLocal(),
        prazo_combinado: null,
        data_entrega: null,
        observacoes: p.preco_unitario != null ? `Valor previsto: ${formatMoney(custoPeca(p))}` : null
      });
      await updatePeca(p.id, { encomenda_id: enc.id, status: 'comprado' });
      await Promise.all([reloadPecas(), reloadEncomendas()]);
    } catch (err) {
      setError('Não foi possível gerar a encomenda: ' + err.message);
    } finally {
      setGerandoId(null);
    }
  }

  const bom = resumoBom(pecas);

  async function handleDeletePeca(id) {
    if (!(await confirmar({ titulo: 'Excluir esta peça da lista?', confirmar: 'Excluir', cancelar: 'Manter', perigo: true }))) return;
    await deletePeca(id);
    await reloadPecas();
  }

  const etapasAtrasadas = stages.filter(isStageAtrasada);
  const encomendasAtrasadas = encomendas.filter((e) => encomendaStatus(e) === 'atrasado');
  const etapasConcluidas = stages.filter((s) => s.status === 'concluida').length;
  const pctConcluido = stages.length ? Math.round((etapasConcluidas / stages.length) * 100) : 0;
  const totalOrcado = stages.reduce((acc, s) => acc + (Number(s.horas_orcadas) || 0), 0);
  const totalApontado = Object.values(horasApontadas).reduce((acc, h) => acc + h, 0);

  return (
    <div>
      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <div className="stat-card">
          <div className="label">Valor fixo do projeto</div>
          <div className="value mono">{formatMoney(project.valor_fixo_projeto)}</div>
        </div>
        <div className="stat-card">
          <div className="label">Etapas concluídas</div>
          <div className="value mono">
            {etapasConcluidas}/{stages.length} ({pctConcluido}%)
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Horas orçadas</div>
          <div className="value mono">{formatHoras(totalOrcado)}</div>
        </div>
        <div className="stat-card">
          <div className="label">Horas apontadas</div>
          <div className="value mono">{formatHoras(totalApontado)}</div>
        </div>
      </div>

      {(etapasAtrasadas.length > 0 || encomendasAtrasadas.length > 0) && (
        <div className="panel" style={{ marginBottom: 16, borderColor: 'rgba(248, 113, 113, 0.4)' }}>
          <div className="label" style={{ color: 'var(--negative)', marginBottom: 6 }}>
            ⚠️ Atenção
          </div>
          {etapasAtrasadas.length > 0 && (
            <p style={{ margin: '2px 0' }}>
              {etapasAtrasadas.length} etapa(s) passaram do fim previsto sem concluir:{' '}
              {etapasAtrasadas.map((s) => s.stage_label).join(', ')}.
            </p>
          )}
          {encomendasAtrasadas.length > 0 && (
            <p style={{ margin: '2px 0' }}>
              {encomendasAtrasadas.length} encomenda(s) atrasada(s):{' '}
              {encomendasAtrasadas.map((e) => e.descricao).join(', ')}.
            </p>
          )}
        </div>
      )}

      {error && <p className="error-text">{error}</p>}

      <div className="panel table-scroll" style={{ marginBottom: 16 }}>
        <div className="label" style={{ marginBottom: 10 }}>
          Cronograma visual
        </div>
        {loadingStages ? <p className="muted">Carregando…</p> : <Gantt stages={stages} />}
      </div>

      {loadingStages ? (
        <p className="muted">Carregando etapas…</p>
      ) : (
        <div className="grid cols-2" style={{ marginBottom: 16 }}>
          {stages.map((stage) => {
            const apontado = horasApontadas[stage.id] || 0;
            const orcado = Number(stage.horas_orcadas) || 0;
            const pct = orcado > 0 ? Math.min(100, (apontado / orcado) * 100) : 0;
            const over = orcado > 0 && apontado > orcado;
            return (
              <div key={stage.id} className="panel" style={{ borderLeft: `5px solid ${stage.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>
                    {stage.stage_label}
                    {isStageAtrasada(stage) && <span style={{ color: 'var(--negative)' }}> ⚠️</span>}
                  </div>
                  <StatusChip status={stage.status} />
                </div>

                <div className="field" style={{ marginTop: 10 }}>
                  <label>Status (PDCA)</label>
                  <select value={stage.status} onChange={(e) => handleStageField(stage, 'status', e.target.value)}>
                    {STAGE_STATUS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-row">
                  {stage.stage_order === 0 ? (
                    <div className="field">
                      <label>Início previsto (âncora do cronograma)</label>
                      <input
                        type="date"
                        defaultValue={stage.planned_start || ''}
                        onBlur={(e) => handleStageField(stage, 'planned_start', e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className="field">
                      <label>Início previsto</label>
                      <div className="mono" style={{ padding: '9px 0' }}>
                        {stage.planned_start ? formatDate(stage.planned_start) : '—'}
                      </div>
                    </div>
                  )}
                  <div className="field">
                    <label>Duração estimada (dias)</label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      defaultValue={stage.duracao_dias || ''}
                      onBlur={(e) => handleStageField(stage, 'duracao_dias', Number(e.target.value) || 0)}
                    />
                  </div>
                  <div className="field">
                    <label>Fim previsto</label>
                    <div className="mono" style={{ padding: '9px 0' }}>
                      {stage.planned_end ? formatDate(stage.planned_end) : '—'}
                    </div>
                  </div>
                  <div className="field">
                    <label>Início real</label>
                    <input
                      type="date"
                      defaultValue={stage.actual_start || ''}
                      onBlur={(e) => handleStageField(stage, 'actual_start', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Fim real</label>
                    <input
                      type="date"
                      defaultValue={stage.actual_end || ''}
                      onBlur={(e) => handleStageField(stage, 'actual_end', e.target.value)}
                    />
                  </div>
                </div>
                <p className="muted" style={{ marginTop: -6, marginBottom: 10 }}>
                  As datas previstas das etapas seguintes são calculadas sozinhas a partir da duração de cada
                  etapa. Se o fim real atrasar, o cronograma das próximas etapas desloca automaticamente.
                </p>

                <div className="field">
                  <label>Horas orçadas para esta área</label>
                  <input
                    type="number"
                    step="0.5"
                    defaultValue={stage.horas_orcadas || 0}
                    onBlur={(e) => handleStageField(stage, 'horas_orcadas', Number(e.target.value) || 0)}
                  />
                </div>
                {orcado > 0 && (
                  <>
                    <div className="progress" style={{ marginBottom: 4 }}>
                      <span style={{ width: `${pct}%`, background: over ? 'var(--negative)' : stage.color }} />
                    </div>
                    <p className="muted" style={{ marginBottom: 10 }}>
                      {formatHoras(apontado)} apontadas de {formatHoras(orcado)} orçadas{over ? ' — estourou o orçado' : ''}
                    </p>
                  </>
                )}

                <div className="label" style={{ marginBottom: 6, marginTop: 4 }}>
                  Responsáveis
                </div>
                <TeamPicker stage={stage} team={team} pessoas={pessoas} onAdd={handleAddTeam} onRemove={handleRemoveTeam} />
              </div>
            );
          })}
        </div>
      )}

      <form ref={pecaFormRef} className="panel" onSubmit={handlePecaSubmit} style={{ marginBottom: 16, scrollMarginTop: 80 }}>
        {editingPecaId && <div className="callout brand"><span className="callout-body"><strong>Editando peça.</strong> Nada muda até você salvar.</span></div>}
        <div className="label" style={{ marginBottom: 10 }}>
          Lista de peças (BOM)
        </div>
        <div className="form-row">
          <div className="field" style={{ flex: 2 }}>
            <label>Item</label>
            <input
              value={pecaForm.item}
              onChange={(e) => setPecaForm({ ...pecaForm, item: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Quantidade</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={pecaForm.quantidade}
              onChange={(e) => setPecaForm({ ...pecaForm, quantidade: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Unidade</label>
            <input
              value={pecaForm.unidade}
              onChange={(e) => setPecaForm({ ...pecaForm, unidade: e.target.value })}
              placeholder="un, kg, m…"
            />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={pecaForm.status} onChange={(e) => setPecaForm({ ...pecaForm, status: e.target.value })}>
              {PECA_STATUS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Encomenda vinculada</label>
            <select
              value={pecaForm.encomenda_id}
              onChange={(e) => setPecaForm({ ...pecaForm, encomenda_id: e.target.value })}
            >
              <option value="">— nenhuma —</option>
              {encomendas.map((enc) => (
                <option key={enc.id} value={enc.id}>
                  {enc.descricao}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row" style={{ alignItems: 'flex-end' }}>
          <div className="field">
            <label>Preço unitário (R$)</label>
            <MoneyInput
              value={pecaForm.preco_unitario}
              onChange={(v) => setPecaForm({ ...pecaForm, preco_unitario: v })}
            />
          </div>
          <div className="field">
            <label>Fornecedor</label>
            <select
              value={pecaForm.fornecedor_id}
              onChange={(e) => setPecaForm({ ...pecaForm, fornecedor_id: e.target.value })}
            >
              <option value="">— nenhum —</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ flex: 2 }}>
            <label>Observações</label>
            <input
              value={pecaForm.observacoes}
              onChange={(e) => setPecaForm({ ...pecaForm, observacoes: e.target.value })}
            />
          </div>
        </div>
        <div className="btn-row">
          <button type="submit" className="primary" disabled={savingPeca}>
            {savingPeca ? 'Salvando…' : editingPecaId ? 'Salvar alterações' : 'Adicionar peça'}
          </button>
          {editingPecaId && (
            <button
              type="button"
              onClick={() => {
                setEditingPecaId(null);
                setPecaForm(emptyPeca);
              }}
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="panel table-scroll" style={{ marginBottom: 16 }}>
        {pecas.length === 0 && <p className="muted">Nenhuma peça cadastrada na lista ainda.</p>}
        {pecas.length > 0 && (
          <div className="grid cols-3" style={{ marginBottom: 12 }}>
            <div className="stat-card">
              <div className="label">Custo previsto (BOM)</div>
              <div className="value mono">{formatMoney(bom.total)}</div>
              {bom.semPreco > 0 && (
                <div className="muted" style={{ fontSize: 12 }}>
                  {bom.semPreco} {bom.semPreco > 1 ? 'itens' : 'item'} sem preço
                </div>
              )}
            </div>
            <div className="stat-card">
              <div className="label">Comprado / em estoque</div>
              <div className="money positive">{formatMoney(bom.garantido)}</div>
            </div>
            <div className="stat-card">
              <div className="label">Falta comprar</div>
              <div className={'money' + (bom.aComprar > 0 ? ' negative' : '')}>{formatMoney(bom.aComprar)}</div>
            </div>
          </div>
        )}
        {pecas.length > 0 && (
          <table className="hours-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qtd.</th>
                <th>Unid.</th>
                <th>Preço un.</th>
                <th>Total</th>
                <th>Fornecedor</th>
                <th>Status</th>
                <th>Encomenda vinculada</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pecas.map((p) => {
                const st = pecaStatusInfo(p.status);
                return (
                  <tr key={p.id}>
                    <td className="hours-description">{p.item}</td>
                    <td className="mono">{p.quantidade}</td>
                    <td>{p.unidade}</td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {p.preco_unitario != null ? formatMoney(p.preco_unitario) : '—'}
                    </td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      {p.preco_unitario != null ? formatMoney(custoPeca(p)) : '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{p.fornecedores?.nome || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className={'badge' + (st.tone ? ` ${st.tone}` : '')}>{st.label}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{p.encomendas?.descricao || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {!p.encomenda_id && p.status === 'a_comprar' && (
                        <button
                          className="ghost"
                          disabled={gerandoId === p.id}
                          onClick={() => handleGerarEncomenda(p)}
                          title="Cria a encomenda com esta peça e o fornecedor, pedida hoje"
                        >
                          {gerandoId === p.id ? 'Gerando…' : '📦 Gerar encomenda'}
                        </button>
                      )}
                      <button className="ghost" onClick={() => startEditPeca(p)}>
                        Editar
                      </button>
                      <button className="ghost danger" onClick={() => handleDeletePeca(p.id)}>
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <form ref={encomendaFormRef} className="panel" onSubmit={handleEncomendaSubmit} style={{ marginBottom: 16, scrollMarginTop: 80 }}>
        {editingId && <div className="callout brand"><span className="callout-body"><strong>Editando encomenda.</strong> Nada muda até você salvar.</span></div>}
        <div className="label" style={{ marginBottom: 10 }}>
          Compras &amp; Usinagem Externa
        </div>
        <div className="form-row">
          <div className="field">
            <label>Descrição</label>
            <input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} required />
          </div>
          <div className="field">
            <label>Fornecedor</label>
            <select value={form.fornecedor_id} onChange={(e) => setForm({ ...form, fornecedor_id: e.target.value })}>
              <option value="">— selecione —</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Tipo</label>
            <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              {TIPO_ENCOMENDA.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Data do pedido</label>
            <input
              type="date"
              value={form.data_pedido}
              onChange={(e) => setForm({ ...form, data_pedido: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Prazo combinado</label>
            <input
              type="date"
              value={form.prazo_combinado}
              onChange={(e) => setForm({ ...form, prazo_combinado: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Data de entrega (quando chegar)</label>
            <input
              type="date"
              value={form.data_entrega}
              onChange={(e) => setForm({ ...form, data_entrega: e.target.value })}
            />
          </div>
        </div>
        <div className="form-row" style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: 2 }}>
            <label>Observações</label>
            <input value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
          </div>
          <div className="field">
            <label>Fornecedor não está na lista?</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={novoFornecedor}
                onChange={(e) => setNovoFornecedor(e.target.value)}
                placeholder="Nome do fornecedor"
              />
              <button type="button" onClick={handleQuickAddFornecedor}>
                + Cadastrar
              </button>
            </div>
          </div>
        </div>
        <div className="btn-row">
          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Registrar encomenda'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyEncomenda);
              }}
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="panel table-scroll">
        {encomendas.length === 0 && <p className="muted">Nenhuma encomenda registrada ainda.</p>}
        {encomendas.length > 0 && (
          <table className="hours-table">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Fornecedor</th>
                <th>Prazo combinado</th>
                <th>Entrega</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {encomendas.map((e) => {
                const st = ENCOMENDA_STATUS_INFO[encomendaStatus(e)];
                return (
                  <tr key={e.id}>
                    <td className="hours-description">{e.descricao}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{e.fornecedores?.nome || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{e.prazo_combinado ? formatDate(e.prazo_combinado) : '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{e.data_entrega ? formatDate(e.data_entrega) : '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className={'badge' + (st.tone ? ` ${st.tone}` : '')}>{st.label}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="ghost" onClick={() => startEdit(e)}>
                        Editar
                      </button>
                      <button className="ghost danger" onClick={() => handleDeleteEncomenda(e.id)}>
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
