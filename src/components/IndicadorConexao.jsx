import { useEffect, useState } from 'react';
import { Cloud, CloudOff, CloudUpload, RefreshCw } from 'lucide-react';
import {
  EVENTO_CONEXAO,
  EVENTO_FILA,
  EVENTO_SINCRONIZADO,
  estaOffline,
  lerFila,
  resumoFila,
  sincronizar,
  testarConexao,
  ultimaCopiaLocal
} from '../lib/offline.js';

function quando(iso) {
  if (!iso) return 'nenhuma ainda';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * Ícone no topo que diz se o app está falando com a nuvem:
 * verde "Online", cinza "Offline" ou âmbar "N a enviar" (lançamentos que
 * só estão neste aparelho). Tocando abre o detalhe e os botões de enviar e
 * atualizar os dados.
 */
export default function IndicadorConexao() {
  const [offline, setOffline] = useState(() => estaOffline());
  const [fila, setFila] = useState(() => lerFila());
  const [copia, setCopia] = useState(() => ultimaCopiaLocal());
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const atualizar = () => {
      setOffline(estaOffline());
      setFila(lerFila());
      setCopia(ultimaCopiaLocal());
    };
    const eventos = [EVENTO_CONEXAO, EVENTO_FILA, EVENTO_SINCRONIZADO, 'online', 'offline', 'storage'];
    eventos.forEach((e) => window.addEventListener(e, atualizar));
    // a janela de "sem rede" expira sozinha: confere de tempos em tempos
    const t = setInterval(atualizar, 15000);
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, atualizar));
      clearInterval(t);
    };
  }, []);

  const { aguardando, comErro } = resumoFila(fila);
  const estado = offline ? 'offline' : aguardando ? 'pendente' : 'online';
  const Icone = offline ? CloudOff : aguardando ? CloudUpload : Cloud;
  const rotulo = offline ? (aguardando ? `Offline · ${aguardando}` : 'Offline') : aguardando ? `${aguardando} a enviar` : 'Online';

  async function atualizarAgora() {
    setOcupado(true);
    setAviso('');
    try {
      // tenta a rede de novo mesmo que tenha falhado há pouco
      const temRede = await testarConexao();
      const r = temRede ? await sincronizar() : null;
      if (!temRede || estaOffline()) {
        setAviso('Ainda sem internet. Os lançamentos continuam guardados no aparelho.');
      } else {
        // recarrega as telas abertas com os dados da nuvem
        window.dispatchEvent(new Event(EVENTO_SINCRONIZADO));
        setAviso(
          r.enviados
            ? `${r.enviados} ${r.enviados > 1 ? 'lançamentos enviados' : 'lançamento enviado'} e dados atualizados.`
            : r.semSessao
              ? 'Seu login expirou: entre de novo para enviar.'
              : 'Dados atualizados com a nuvem.'
        );
      }
    } finally {
      setOcupado(false);
      setOffline(estaOffline());
      setFila(lerFila());
      setCopia(ultimaCopiaLocal());
    }
  }

  return (
    <div className="menu-wrap">
      <button
        type="button"
        className={`conexao-pill ${estado}`}
        onClick={() => {
          setAviso('');
          setAberto((v) => !v);
        }}
        aria-label={`Conexão: ${rotulo}`}
        title={`Conexão: ${rotulo}`}
      >
        <Icone size={16} />
        <span>{rotulo}</span>
      </button>
      {aberto && (
        <>
          <div className="menu-overlay" onClick={() => setAberto(false)} />
          <div className="menu-dropdown conexao-detalhe" role="dialog" aria-label="Situação da conexão">
            <strong className={`conexao-titulo ${estado}`}>
              <Icone size={18} />
              {offline ? 'Sem internet' : 'Conectado à nuvem'}
            </strong>
            <p>
              {offline
                ? 'Você pode abrir os projetos e lançar horas e gastos normalmente. Tudo fica guardado neste aparelho e sobe sozinho quando o sinal voltar.'
                : aguardando
                  ? 'Há lançamentos feitos sem internet que ainda não subiram. O envio é automático; se quiser, envie agora.'
                  : 'Tudo o que foi lançado já está na nuvem.'}
            </p>
            <dl>
              <dt>Esperando envio</dt>
              <dd>{aguardando || 'nenhum'}</dd>
              {comErro > 0 && (
                <>
                  <dt>Com problema</dt>
                  <dd className="negativo">{comErro} (veja na lista do projeto)</dd>
                </>
              )}
              <dt>Cópia no aparelho</dt>
              <dd>{quando(copia)}</dd>
            </dl>
            {aviso && <p className="conexao-aviso">{aviso}</p>}
            <button type="button" onClick={atualizarAgora} disabled={ocupado}>
              <RefreshCw size={16} className={ocupado ? 'girando' : undefined} />
              {ocupado ? 'Conectando…' : aguardando ? 'Enviar e atualizar agora' : 'Atualizar dados agora'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
