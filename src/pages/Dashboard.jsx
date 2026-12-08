import { Clock, Gem, PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useProject } from '../context/ProjectContext.jsx';
import { updateProject } from '../data/projects.js';
import { listPecas, resumoBom } from '../data/pecas.js';
import { formatHoras, formatMoney } from '../lib/calc.js';
import { avisar } from '../lib/dialogo.js';
import {
  computeTotals,
  monthlyBarData,
  pieDataByCategory,
  receitaAReceber,
  sumHours,
  sumPagamentos
} from '../lib/aggregate.js';
import StatCard from '../components/StatCard.jsx';

function InlineField({ value, onSave, placeholder }) {
  const [draft, setDraft] = useState(value || '');

  // acompanha o valor salvo (ex.: depois de restaurar um backup), sem
  // atropelar o que está sendo digitado — o campo só é ressincronizado
  // quando o valor de fora muda.
  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  return (
    <input
      className="inline-edit"
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== (value || '')) onSave(draft);
      }}
    />
  );
}

/** Máquina: custo previsto pela lista de peças x o que já foi gasto, e a margem que sobra. */
function CustoPrevisto({ bom, gasto, valorFixo }) {
  const pct = bom.total > 0 ? Math.min(100, (gasto / bom.total) * 100) : 0;
  const margemPrevista = valorFixo - bom.total;
  return (
    <div className="panel" style={{ marginBottom: 16 }}>
      <div className="label" style={{ marginBottom: 10 }}>
        Custo previsto × realizado
      </div>
      <div className="grid cols-3" style={{ marginBottom: 12 }}>
        <div>
          <div className="muted" style={{ fontSize: 12 }}>Previsto (lista de peças)</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 600 }}>{formatMoney(bom.total)}</div>
          {bom.semPreco > 0 && (
            <div className="muted" style={{ fontSize: 12 }}>
              {bom.semPreco} {bom.semPreco > 1 ? 'itens' : 'item'} ainda sem preço
            </div>
          )}
        </div>
        <div>
          <div className="muted" style={{ fontSize: 12 }}>Gasto até agora</div>
          <div className={'money' + (gasto > bom.total && bom.total > 0 ? ' negative' : '')} style={{ fontSize: 18, fontWeight: 600 }}>
            {formatMoney(gasto)}
          </div>
        </div>
        <div>
          <div className="muted" style={{ fontSize: 12 }}>Margem prevista (valor fixo − previsto)</div>
          <div className={'money ' + (margemPrevista >= 0 ? 'positive' : 'negative')} style={{ fontSize: 18, fontWeight: 600 }}>
            {formatMoney(margemPrevista)}
          </div>
          {valorFixo > 0 && (
            <div className="muted" style={{ fontSize: 12 }}>{((margemPrevista / valorFixo) * 100).toFixed(0)}% do valor fixo</div>
          )}
        </div>
      </div>
      <div className={'progress' + (gasto > bom.total ? ' danger' : '')}>
        <span style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="muted" style={{ marginTop: 6, fontSize: 12 }}>
        {bom.total > 0
          ? `${((gasto / bom.total) * 100).toFixed(0)}% do custo previsto já gasto · falta comprar ${formatMoney(bom.aComprar)} da lista.`
          : 'Coloque preço nas peças da aba Construção pra ver o custo previsto.'}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { project, entries, hours, setProject, reloadProject } = useProject();

  async function saveField(field, value) {
    try {
      const updated = await updateProject(project.id, { [field]: value });
      setProject(updated);
    } catch (err) {
      avisar({ titulo: 'Não foi possível salvar', mensagem: `A alteração não foi gravada: ${err.message}` });
    }
  }

  const isMaquina = project.tipo_projeto === 'maquina';
  const [bom, setBom] = useState(null);

  useEffect(() => {
    if (!isMaquina) return undefined;
    let active = true;
    listPecas(project.id)
      .then((pcs) => active && setBom(pcs.length ? resumoBom(pcs) : null))
      .catch(() => active && setBom(null));
    return () => {
      active = false;
    };
  }, [project.id, isMaquina]);
  const totals = computeTotals(entries);
  const aReceber = isMaquina
    ? (Number(project.valor_fixo_projeto) || 0) - sumPagamentos(entries)
    : receitaAReceber(entries, hours, project.hourly_rate);
  const lucro = isMaquina ? (Number(project.valor_fixo_projeto) || 0) - totals.gasto : totals.lucro;
  const horasConsumidas = sumHours(hours);
  const horasVendidas = Number(project.total_hours_sold) || 0;
  const pct = horasVendidas > 0 ? Math.min(100, (horasConsumidas / horasVendidas) * 100) : 0;
  const pieData = pieDataByCategory(entries);
  const barData = monthlyBarData(entries);

  const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const barras = barData.map((d) => {
    const [y, m] = d.month.split('-');
    return { ...d, month: `${MES_CURTO[Number(m) - 1]}/${y.slice(2)}` };
  });
  const moedaCurta = (v) =>
    Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : String(v);
  const tooltipStyle = { background: 'var(--panel-solid)', border: '1px solid var(--border-strong)', borderRadius: 12, boxShadow: '0 16px 40px -12px var(--shadow-color)', color: 'var(--text)' };

  return (
    <div>
      <div className="grid cols-4" style={{ marginBottom: 12 }}>
        {isMaquina ? (
          <StatCard label="Valor fixo" value={formatMoney(project.valor_fixo_projeto)} icon={Gem} color={'#fbbf24'} />
        ) : (
          <StatCard label="Receita total" value={formatMoney(totals.receita)} tone="positive" icon={TrendingUp} color={'#34d399'} />
        )}
        <StatCard label="Gastos" value={formatMoney(totals.gasto)} tone="negative" icon={TrendingDown} color={'#f87171'} />
        <StatCard
          label={isMaquina ? 'Lucro projetado' : 'Lucro'}
          value={formatMoney(lucro)}
          tone={lucro >= 0 ? 'positive' : 'negative'}
          icon={PiggyBank}
          color={'#8b87ff'}
        />
        {isMaquina ? (
          <StatCard label="Recebido" value={formatMoney(totals.receita)} tone="positive" icon={Wallet} color={'#34d399'} />
        ) : (
          <StatCard label="Horas" value={`${formatHoras(horasConsumidas)} / ${formatHoras(horasVendidas)}`} icon={Clock} color={'#22d3ee'} />
        )}
      </div>

      <div className="grid cols-2" style={{ marginBottom: 16 }}>
        <div className="panel">
          <div className="label">A receber</div>
          <div className={'money' + (aReceber > 0 ? ' positive' : '')} style={{ fontSize: 28, fontWeight: 750, margin: '4px 0 6px' }}>
            {formatMoney(Math.max(0, aReceber))}
          </div>
          <p className="muted" style={{ margin: 0 }}>
            {isMaquina
              ? 'Valor fixo ainda não recebido.'
              : `${formatHoras(horasConsumidas)} × ${formatMoney(project.hourly_rate)} menos os pagamentos recebidos.`}{' '}
            Só receitas do tipo <strong>Pagamento</strong> abatem esse valor.
          </p>
        </div>
        {!isMaquina ? (
          <div className="panel">
            <div className="panel-title" style={{ marginBottom: 8 }}>
              <div className="label">Contrato de horas</div>
              <span className="muted mono">{horasVendidas > 0 ? `${pct.toFixed(0)}%` : 'sem teto'}</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }} className="mono">
              {formatHoras(horasConsumidas)} <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>de {formatHoras(horasVendidas)}</span>
            </div>
            <div className={'progress' + (pct >= 100 ? ' danger' : pct >= 80 ? ' warn' : '')}>
              <span style={{ width: `${pct}%` }} />
            </div>
            <p className="muted" style={{ margin: '8px 0 0' }}>
              Restam {formatHoras(Math.max(0, horasVendidas - horasConsumidas))}
            </p>
            {horasVendidas > 0 && pct >= 80 && (
              <div className={'callout ' + (pct >= 100 ? 'danger' : 'warning')} style={{ marginTop: 12, marginBottom: 0 }}>
                <span className="callout-body">
                  {pct >= 100
                    ? `Horas estouradas: ${formatHoras(horasConsumidas - horasVendidas)} além do vendido. Combine um aditivo com o cliente antes de seguir.`
                    : `${pct.toFixed(0)}% usado. Bom momento para falar de aditivo, antes de acabar.`}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="panel">
            <div className="label" style={{ marginBottom: 6 }}>Construção</div>
            <p className="muted" style={{ margin: 0 }}>
              Etapas, equipe, horas por área, peças e cronograma ficam na tela <strong>Construção</strong>.
            </p>
          </div>
        )}
      </div>

      {isMaquina && bom && (
        <CustoPrevisto bom={bom} gasto={totals.gasto} valorFixo={Number(project.valor_fixo_projeto) || 0} />
      )}

      <div className="grid cols-2" style={{ marginBottom: 16 }}>
        <div className="panel">
          <div className="label" style={{ marginBottom: 12 }}>
            Gastos por categoria
          </div>
          {pieData.length === 0 ? (
            <p className="muted">Sem gastos lançados ainda.</p>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} strokeWidth={3} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(value)} contentStyle={tooltipStyle} itemStyle={{ color: 'var(--text)' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="label" style={{ marginBottom: 12 }}>
            Receita × gasto por mês
          </div>
          {barras.length === 0 ? (
            <p className="muted">Sem lançamentos ainda.</p>
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barras} margin={{ left: -8, right: 4 }}>
                  <defs>
                    <linearGradient id="gReceita" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#34d399" stopOpacity={0.35} />
                    </linearGradient>
                    <linearGradient id="gGasto" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f87171" />
                      <stop offset="100%" stopColor="#f87171" stopOpacity={0.35} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={moedaCurta} axisLine={false} tickLine={false} width={56} />
                  <Tooltip formatter={(value) => formatMoney(value)} contentStyle={tooltipStyle} cursor={{ fill: 'rgba(109,104,255,0.08)' }} itemStyle={{ color: 'var(--text)' }} labelStyle={{ color: 'var(--text-dim)' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="receita" name="Receita" fill="url(#gReceita)" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                  <Bar dataKey="gasto" name="Gasto" fill="url(#gGasto)" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <div className="label">Dados do projeto</div>
          <span className="muted" style={{ fontSize: 12 }}>toque no campo para editar</span>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Nome do projeto</label>
            <InlineField
              value={project.name}
              placeholder="—"
              onSave={(v) => {
                if (v.trim()) saveField('name', v.trim());
              }}
            />
          </div>
          <div className="field">
            <label>Cliente</label>
            <InlineField value={project.client_name} placeholder="—" onSave={(v) => saveField('client_name', v)} />
          </div>
          <div className="field">
            <label>Local</label>
            <InlineField value={project.location} placeholder="—" onSave={(v) => saveField('location', v)} />
          </div>
          <div className="field">
            <label>Contato do cliente</label>
            <InlineField value={project.client_contact} placeholder="—" onSave={(v) => saveField('client_contact', v)} />
          </div>
          <div className="field">
            <label>Situação</label>
            <select value={project.status || 'andamento'} onChange={(e) => saveField('status', e.target.value)}>
              <option value="andamento">Em andamento</option>
              <option value="concluido">Concluído</option>
              <option value="arquivado">Arquivado</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
