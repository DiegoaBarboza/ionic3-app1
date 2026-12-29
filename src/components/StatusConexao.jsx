import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Clock, Lock, RefreshCw, WifiOff } from 'lucide-react';
import { EVENTO_CONEXAO, EVENTO_FILA, estaOffline, lerFila, pedirArmazenamentoPersistente, resumoFila, sincronizar } from '../lib/offline.js';

const INTERVALO_MS = 30000;

function tempo(horas) {
  if (horas < 48) return `${Math.floor(horas)}h`;
  return `${Math.floor(horas / 24)} dias`;
}

function plural(n, um, varios) {
  return `${n} ${n > 1 ? varios : um}`;
}

/**
 * Faixa fixa no rodapé: avisa quando está sem internet e quantos lançamentos
 * estão esperando envio, e manda a fila sozinho quando o sinal volta (ao
 * reconectar, ao abrir o app e a cada 30s enquanto houver pendência).
 *
 * Se algo ficar mais de 24h só no aparelho, a faixa fica vermelha: nesse
 * estado, apagar o app ou limpar os dados do navegador perde o lançamento.
 */
export default function StatusConexao() {
  const [online, setOnline] = useState(() => !estaOffline());
  const [fila, setFila] = useState(() => lerFila());
  const [enviando, setEnviando] = useState(false);
  const [ultimoEnvio, setUltimoEnvio] = useState(null);
  const [semSessao, setSemSessao] = useState(false);

  async function enviar() {
    if (lerFila().length === 0 || navigator.onLine === false) return;
    setEnviando(true);
    try {
      const r = await sincronizar();
      setSemSessao(!!r.semSessao);
      if (r.enviados > 0) {
        setUltimoEnvio(r.enviados);
        setTimeout(() => setUltimoEnvio(null), 5000);
      }
    } finally {
      setEnviando(false);
      setFila(lerFila());
    }
  }

  useEffect(() => {
    const atualizarFila = () => setFila(lerFila());
    const ficouOnline = () => {
      setOnline(true);
      enviar();
    };
    const ficouOffline = () => setOnline(false);
    // falha de rede de verdade (sinal fraco, Wi-Fi sem internet) também conta como sem internet
    const mudouConexao = () => setOnline(!estaOffline());
    window.addEventListener(EVENTO_CONEXAO, mudouConexao);
    window.addEventListener(EVENTO_FILA, atualizarFila);
    window.addEventListener('online', ficouOnline);
    window.addEventListener('offline', ficouOffline);
    // fila de outra aba / app reaberto
    window.addEventListener('storage', atualizarFila);
    enviar();
    const t = setInterval(() => {
      setOnline(!estaOffline());
      enviar();
    }, INTERVALO_MS);
    return () => {
      window.removeEventListener(EVENTO_FILA, atualizarFila);
      window.removeEventListener('online', ficouOnline);
      window.removeEventListener('offline', ficouOffline);
      window.removeEventListener('storage', atualizarFila);
      window.removeEventListener(EVENTO_CONEXAO, mudouConexao);
      clearInterval(t);
    };
  }, []);

  // tem algo guardado só aqui: pede ao navegador para não apagar os dados do app
  useEffect(() => {
    if (fila.length) pedirArmazenamentoPersistente();
  }, [fila.length]);

  const { aguardando, comErro, maisAntigoHoras, atrasado } = resumoFila(fila);

  let texto = null;
  let Icone = Clock;
  let cor = 'var(--accent)';
  if (!online) {
    Icone = WifiOff;
    cor = '#3f4259';
    texto = aguardando
      ? `Sem internet — ${plural(aguardando, 'lançamento guardado', 'lançamentos guardados')} no aparelho, envio automático quando o sinal voltar`
      : 'Sem internet — dá pra lançar horas e gastos; eles são enviados quando o sinal voltar';
  } else if (semSessao && aguardando) {
    Icone = Lock;
    cor = 'var(--negative)';
    texto = `Seu login expirou — entre de novo para enviar ${plural(aguardando, 'lançamento guardado', 'lançamentos guardados')}`;
  } else if (enviando && aguardando) {
    Icone = RefreshCw;
    texto = `Enviando ${plural(aguardando, 'lançamento', 'lançamentos')} guardados…`;
  } else if (aguardando) {
    texto = `${plural(aguardando, 'lançamento aguardando', 'lançamentos aguardando')} envio`;
  } else if (ultimoEnvio) {
    Icone = Check;
    cor = 'var(--positive)';
    texto = `${plural(ultimoEnvio, 'lançamento enviado', 'lançamentos enviados')}`;
  }
  if (atrasado && aguardando) {
    Icone = AlertTriangle;
    cor = 'var(--negative)';
    texto =
      `${plural(aguardando, 'lançamento está', 'lançamentos estão')} só neste aparelho há ${tempo(maisAntigoHoras)}. ` +
      'Não apague o app nem limpe os dados do navegador até enviar.';
  }
  if (comErro) {
    Icone = AlertTriangle;
    cor = 'var(--negative)';
    texto = `${texto ? texto + ' · ' : ''}${comErro} não ${comErro > 1 ? 'puderam' : 'pôde'} ser enviado${comErro > 1 ? 's' : ''} — veja na lista e descarte ou relance`;
  }
  if (!texto) return null;

  return (
    <div role="status" className="status-conexao" style={{ background: cor }}>
      <Icone size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{texto}</span>
      {online && aguardando > 0 && !enviando && !semSessao && (
        <button
          type="button"
          onClick={enviar}
          style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', padding: '4px 10px' }}
        >
          Enviar agora
        </button>
      )}
    </div>
  );
}
