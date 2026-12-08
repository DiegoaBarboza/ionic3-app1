import { SeloEditado } from '../components/Historico.jsx';
import { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, Paperclip, Pencil, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import { useProject } from '../context/ProjectContext.jsx';
import { createEntry, deleteEntry, updateEntry } from '../data/entries.js';
import { CATEGORIES, REVENUE_CATEGORIES, categoryInfo, formatDate, formatMoney, revenueCategoryInfo, todayLocal } from '../lib/calc.js';
import ReceiptCapture from '../components/ReceiptCapture.jsx';
import MoneyInput from '../components/MoneyInput.jsx';
import { openReceipt, removeReceipts } from '../lib/receipts.js';
import { exportarLancamentos } from '../lib/exportExcel.js';
import { criarOuEnfileirar, descartar, estaOffline } from '../lib/offline.js';
import { avisar, confirmar } from '../lib/dialogo.js';

const emptyForm = () => ({
  type: 'gasto',
  category: 'diversos',
  amount: '',
  date: todayLocal(),
  description: '',
  city: '',
  state: '',
  receipt_url: ''
});

export default function Entries() {
  const { project, entries, reloadProject } = useProject();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('todos');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [expInicio, setExpInicio] = useState('');
  const [expFim, setExpFim] = useState('');
  const [exportando, setExportando] = useState(false);
  const [expMsg, setExpMsg] = useState('');
  const formRef = useRef(null);

  async function handleExport() {
    setExportando(true);
    setExpMsg('');
    try {
      const n = await exportarLancamentos(project, entries, { inicio: expInicio || null, fim: expFim || null });
      if (n === 0) setExpMsg('Nenhum lançamento no período escolhido — a planilha saiu vazia.');
    } catch (err) {
      setExpMsg('Não foi possível gerar a planilha: ' + err.message);
    } finally {
      setExportando(false);
    }
  }

  const totaisFiltro = useMemo(() => {
    let receitas = 0;
    let gastos = 0;
    for (const e of entries) {
      if (e.type === 'receita') receitas += Number(e.amount) || 0;
      else gastos += Number(e.amount) || 0;
    }
    return { receitas, gastos };
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === 'todos') return entries;
    return entries.filter((e) => (filter === 'receitas' ? e.type === 'receita' : e.type === 'gasto'));
  }, [entries, filter]);

  function handleExtracted(data) {
    setForm((f) => ({
      ...f,
      category: data.category || f.category,
      amount: data.amount || f.amount,
      date: data.date || f.date,
      city: data.city || f.city,
      state: data.state || f.state,
      description: data.description || f.description,
      receipt_url: data.receiptPath || f.receipt_url
    }));
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setAviso('');
    setError('');
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    setForm({
      type: entry.type,
      category: entry.category || (entry.type === 'receita' ? 'pagamento' : 'diversos'),
      amount: entry.amount,
      date: entry.date,
      description: entry.description || '',
      city: entry.city || '',
      state: entry.state || '',
      receipt_url: entry.receipt_url || ''
    });
  }

  function cancelEdit() {
    // foto enviada mas o lançamento não foi salvo: não deixa ela esquecida
    const salva = editingId ? entries.find((x) => x.id === editingId)?.receipt_url : null;
    if (form.receipt_url && form.receipt_url !== salva) removeReceipts([form.receipt_url]);
    resetForm();
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        type: form.type,
        category: form.category || null,
        amount: Number(form.amount),
        date: form.date,
        description: form.description || null,
        city: form.type === 'gasto' ? form.city || null : null,
        state: form.type === 'gasto' ? form.state || null : null,
        receipt_url: form.type === 'gasto' ? form.receipt_url || null : null
      };
      if (editingId) {
        const anterior = entries.find((x) => x.id === editingId)?.receipt_url;
        await updateEntry(editingId, payload);
        // trocou a foto (ou virou receita): apaga a foto antiga
        if (anterior && anterior !== payload.receipt_url) removeReceipts([anterior]);
        setAviso(`Lançamento de ${formatDate(payload.date)} atualizado.`);
      } else {
        const criado = await criarOuEnfileirar('entries', project.id, payload, () => createEntry(project.id, payload));
        setAviso(
          criado._pendente
            ? 'Sem internet: o lançamento ficou guardado neste aparelho e será enviado sozinho quando o sinal voltar.'
            : `${payload.type === 'receita' ? 'Receita' : 'Gasto'} de ${formatMoney(payload.amount)} adicionado.`
        );
      }
      resetForm();
      await reloadProject();
    } catch (err) {
      setError(
        estaOffline() && editingId ? 'Sem internet: editar um lançamento já enviado só funciona com sinal.' : err.message
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!(await confirmar({ titulo: 'Excluir este lançamento?', mensagem: 'A foto da nota, se tiver, também é apagada.', confirmar: 'Excluir', cancelar: 'Manter', perigo: true }))) return;
    const foto = entries.find((x) => x.id === id)?.receipt_url;
    try {
      await deleteEntry(id);
      if (foto) removeReceipts([foto]);
      await reloadProject();
    } catch (err) {
      setError(estaOffline() ? 'Sem internet: excluir um lançamento já enviado só funciona com sinal.' : err.message);
    }
  }

  const editando = editingId ? entries.find((x) => x.id === editingId) : null;

  async function descartarPendente(entry) {
    const ok = await confirmar({
      titulo: 'Descartar este lançamento?',
      mensagem: 'Ele ainda não foi enviado e some deste aparelho.',
      confirmar: 'Descartar',
      cancelar: 'Manter',
      perigo: true
    });
    if (ok) descartar(entry.id);
  }

  return (
    <div>
      <form ref={formRef} className="panel" onSubmit={handleSubmit} style={{ marginBottom: 16, scrollMarginTop: 80 }}>
        {editando && (
          <div className="callout brand">
            <Pencil size={18} style={{ marginTop: 1 }} />
            <span className="callout-body">
              <strong>Editando lançamento de {formatDate(editando.date)}</strong> ({formatMoney(editando.amount)}).
              <br />
              Nada muda até você tocar em Salvar alterações.
            </span>
            <button type="button" className="ghost icon-btn" onClick={cancelEdit} aria-label="Cancelar edição">
              <X size={18} />
            </button>
          </div>
        )}
        <div className="segmented" style={{ marginBottom: 14 }}>
          <button type="button" className={form.type === 'gasto' ? 'on' : ''} onClick={() => setForm({ ...form, type: 'gasto', category: 'diversos' })}>
            Gasto
          </button>
          <button type="button" className={form.type === 'receita' ? 'on' : ''} onClick={() => setForm({ ...form, type: 'receita', category: 'pagamento' })}>
            Receita
          </button>
        </div>

        {form.type === 'gasto' && <ReceiptCapture onExtracted={handleExtracted} />}

        <div className="form-row" style={{ marginTop: form.type === 'gasto' ? 12 : 0 }}>
          <div className="field">
            <label htmlFor="e-cat">{form.type === 'gasto' ? 'Categoria' : 'Tipo de receita'}</label>
            <select id="e-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {(form.type === 'gasto' ? CATEGORIES : REVENUE_CATEGORIES).map((c) => (
                <option key={c.value} value={c.value}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
            {form.type === 'receita' && (
              <span className="muted" style={{ fontSize: 12 }}>Só "Pagamento" abate do valor a receber.</span>
            )}
          </div>
          <div className="field">
            <label>Valor (R$)</label>
            <MoneyInput value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} required />
          </div>
          <div className="field">
            <label htmlFor="e-data">Data</label>
            <input id="e-data" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>
        </div>
        {form.type === 'gasto' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px', gap: 10 }}>
            <div className="field">
              <label htmlFor="e-cid">Cidade</label>
              <input id="e-cid" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="e-uf">UF</label>
              <input
                id="e-uf"
                value={form.state}
                maxLength={2}
                style={{ textTransform: 'uppercase' }}
                onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
              />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="e-desc">Descrição</label>
          <input id="e-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        {error && <p className="error-text">{error}</p>}
        {aviso && <div className="callout brand" role="status"><span className="callout-body">{aviso}</span></div>}

        <div className="btn-row">
          <button type="submit" className="primary" disabled={saving} style={{ flex: '1 1 200px' }}>
            {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : form.type === 'receita' ? 'Adicionar receita' : 'Adicionar gasto'}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <div className="grid cols-2" style={{ marginBottom: 12, gridTemplateColumns: 'repeat(2, 1fr)' }}>
        <StatCard label="Receitas" value={formatMoney(totaisFiltro.receitas)} tone="positive" icon={TrendingUp} color="#34d399" />
        <StatCard label="Gastos" value={formatMoney(totaisFiltro.gastos)} tone="negative" icon={TrendingDown} color="#f87171" />
      </div>

      <div className="page-head" style={{ alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <div className="segmented">
          {['todos', 'receitas', 'gastos'].map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <span className="muted">{filtered.length} lançamento{filtered.length === 1 ? '' : 's'}</span>
      </div>

      <div className="panel" style={{ paddingTop: 4, paddingBottom: 4, marginBottom: 16 }}>
        {filtered.length === 0 && <p className="muted" style={{ padding: '12px 0' }}>Nenhum lançamento aqui.</p>}
        {filtered.map((entry) => {
          const cat = entry.type === 'gasto' ? categoryInfo(entry.category) : revenueCategoryInfo(entry.category);
          return (
            <div className={'list-row' + (entry.id === editingId ? ' row-editing' : '')} key={entry.id} style={{ alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  {cat && (
                    <span className="badge">
                      {cat.icon} {cat.label}
                    </span>
                  )}
                  <span className="muted">{formatDate(entry.date)}</span>
                  {(entry.city || entry.state) && <span className="muted">· {[entry.city, entry.state].filter(Boolean).join('/')}</span>}
                  <SeloEditado registroId={entry.id} feminino={false} />
                  {entry._pendente && (
                    <span style={{ fontSize: 12, fontWeight: 600, color: entry._erro ? 'var(--negative)' : 'var(--brand)' }}>
                      {entry._erro ? 'não enviado' : 'aguardando envio'}
                    </span>
                  )}
                </div>
                {entry.description && <div style={{ marginTop: 4 }}>{entry.description}</div>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0, marginLeft: 'auto' }}>
                <span className={'money ' + (entry.type === 'receita' ? 'positive' : 'negative')} style={{ fontWeight: 650, marginRight: 6 }}>
                  {entry.type === 'receita' ? '+' : '−'} {formatMoney(entry.amount)}
                </span>
                {entry.receipt_url && (
                  <button
                    className="ghost icon-btn"
                    onClick={() =>
                      openReceipt(entry.receipt_url).catch((err) => avisar({ titulo: 'Não foi possível abrir a nota', mensagem: err.message }))
                    }
                    title="Ver foto da nota fiscal"
                    aria-label="Ver foto da nota fiscal"
                  >
                    <Paperclip size={16} />
                  </button>
                )}
                {entry._pendente ? (
                  <button className="ghost danger" title={entry._erro || 'Ainda não foi enviado'} onClick={() => descartarPendente(entry)}>
                    Descartar
                  </button>
                ) : (
                  <>
                    <button className="ghost icon-btn" onClick={() => startEdit(entry)} aria-label="Editar lançamento" title="Editar">
                      <Pencil size={16} />
                    </button>
                    <button className="ghost danger icon-btn" onClick={() => handleDelete(entry.id)} aria-label="Excluir lançamento" title="Excluir">
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <div className="panel-title">
          <div className="label">Exportar para o contador</div>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="e-xi">De</label>
            <input id="e-xi" type="date" value={expInicio} onChange={(e) => setExpInicio(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="e-xf">Até</label>
            <input id="e-xf" type="date" value={expFim} onChange={(e) => setExpFim(e.target.value)} />
          </div>
        </div>
        <button type="button" onClick={handleExport} disabled={exportando}>
          <FileSpreadsheet size={16} /> {exportando ? 'Gerando planilha…' : 'Exportar Excel'}
        </button>
        <p className="muted" style={{ margin: '8px 0 0', fontSize: 12 }}>
          Receitas e gastos do período (em branco = tudo), com totais.
        </p>
        {expMsg && <p className="error-text">{expMsg}</p>}
      </div>
    </div>
  );
}
