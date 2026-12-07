import { useEffect, useState } from 'react';
import { Play, RotateCcw, Square } from 'lucide-react';
import { updateProject } from '../data/projects.js';
import { almocoMinutos, todayLocal } from '../lib/calc.js';
import { confirmar } from '../lib/dialogo.js';

function hhmm(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function dataLocal(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function duracao(ms) {
  const min = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}

/** Jornadas a partir de 6h normalmente têm almoço; abaixo disso, não. */
const HORAS_COM_ALMOCO = 6;

/**
 * Atalhos pra lançar horas no celular:
 * - Cronômetro: "Iniciar" grava o instante no projeto (projects.cronometro_inicio,
 *   então continua valendo se fechar o app ou trocar de aparelho); "Parar"
 *   preenche o formulário com data, início e fim pra você revisar e salvar.
 * - Repetir a última jornada: copia horário, almoço e área da jornada mais
 *   recente, com a data de hoje (descrição e deslocamento ficam em branco).
 */
export default function JornadaRapida({ project, hours, setProject, onFill }) {
  const inicio = project.cronometro_inicio ? new Date(project.cronometro_inicio) : null;
  const [agora, setAgora] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!inicio) return undefined;
    const t = setInterval(() => setAgora(Date.now()), 30000);
    setAgora(Date.now());
    return () => clearInterval(t);
  }, [project.cronometro_inicio]); // eslint-disable-line react-hooks/exhaustive-deps

  async function salvarInicio(valor) {
    const updated = await updateProject(project.id, { cronometro_inicio: valor });
    setProject(updated);
  }

  async function iniciar() {
    setBusy(true);
    setErro('');
    try {
      await salvarInicio(new Date().toISOString());
    } catch (err) {
      setErro('Não foi possível iniciar: ' + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function parar() {
    const fim = new Date();
    const horas = (fim - inicio) / 3600000;
    setBusy(true);
    setErro('');
    try {
      await salvarInicio(null);
      onFill({
        date: dataLocal(inicio),
        start_time: hhmm(inicio),
        end_time: hhmm(fim),
        almoco_minutos: horas >= HORAS_COM_ALMOCO ? project.almoco_padrao_minutos ?? 60 : 0
      });
    } catch (err) {
      setErro('Não foi possível parar: ' + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function descartar() {
    const ok = await confirmar({
      titulo: 'Descartar o cronômetro?',
      mensagem: 'A jornada em andamento não será lançada.',
      confirmar: 'Descartar',
      cancelar: 'Continuar contando',
      perigo: true
    });
    if (!ok) return;
    setBusy(true);
    try {
      await salvarInicio(null);
    } catch (err) {
      setErro(err.message);
    } finally {
      setBusy(false);
    }
  }

  const ultima = hours[0];

  function repetirUltima() {
    onFill({
      date: todayLocal(),
      start_time: ultima.start_time?.slice(0, 5) || '08:00',
      end_time: ultima.end_time?.slice(0, 5) || '17:00',
      almoco_minutos: almocoMinutos(ultima),
      description: '',
      // deslocamento/pedágio NÃO são copiados: dia sem viagem herdava reembolso
      // sem perceber. O formulário oferece "Igual à última" pra quem repetiu a viagem.
      stage_id: ultima.stage_id || ''
    });
  }

  return (
    <div
      className="panel"
      style={{
        marginBottom: 16,
        ...(inicio ? { borderColor: 'rgba(251,191,36,.35)', background: 'linear-gradient(160deg, rgba(251,191,36,.14), rgba(12,17,33,.9) 60%)', boxShadow: '0 0 34px -12px rgba(251,191,36,.55)' } : null)
      }}
    >
      {inicio ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 200px' }}>
            <div className="label" style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--signal)', display: 'inline-block' }} />
              Jornada em andamento
            </div>
            <div className="mono" style={{ fontSize: 30, fontWeight: 750, letterSpacing: '-0.02em' }}>
              {duracao(agora - inicio)}
            </div>
            <div className="muted">
              desde {hhmm(inicio)}
              {dataLocal(inicio) !== todayLocal() && ` de ${inicio.toLocaleDateString('pt-BR')}`}
            </div>
          </div>
          <div className="btn-row">
            <button className="primary" onClick={parar} disabled={busy}>
              <Square size={16} fill="currentColor" /> Parar e preencher
            </button>
            <button className="ghost" onClick={descartar} disabled={busy}>
              Descartar
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="btn-row">
            <button className="primary" onClick={iniciar} disabled={busy} style={{ flex: '1 1 180px' }}>
              <Play size={16} fill="currentColor" /> Iniciar jornada agora
            </button>
            {ultima && (
              <button onClick={repetirUltima} style={{ flex: '1 1 180px' }} title="Copia horário, almoço e área da última jornada (deslocamento fica em branco)">
                <RotateCcw size={16} /> Repetir última ({ultima.start_time?.slice(0, 5)}–{ultima.end_time?.slice(0, 5)})
              </button>
            )}
          </div>
          <p className="muted" style={{ margin: '10px 0 0', fontSize: 12.5 }}>
            Inicie ao chegar no cliente e pare ao sair: o formulário abaixo é preenchido sozinho.
          </p>
        </>
      )}
      {erro && <p className="error-text" style={{ marginTop: 8 }}>{erro}</p>}
    </div>
  );
}
