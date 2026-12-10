import { supabase } from './supabaseClient.js';

/**
 * Funcionamento sem internet (fase 1: horas e gastos/receitas).
 *
 * - Fila: lançamentos criados sem sinal ficam guardados no aparelho e são
 *   enviados sozinhos quando a conexão volta (evento "online", ao abrir o
 *   app e a cada 30s enquanto houver pendência).
 * - Cache: a última versão carregada de cada projeto (e da lista do Início)
 *   fica guardada, pra dar pra abrir e lançar mesmo sem sinal.
 *
 * Guarda no localStorage do aparelho: é por aparelho e some se o navegador
 * apagar os dados do site — por isso a fila é enviada assim que possível.
 */

const FILA_KEY = 'zentro-fila-offline-v1';
const CACHE_PREFIX = 'zentro-cache-v1:';
export const EVENTO_FILA = 'zentro-fila-mudou';
export const EVENTO_SINCRONIZADO = 'zentro-sincronizado';
/** Mudou o estado da conexão (sem sinal de verdade / voltou). */
export const EVENTO_CONEXAO = 'zentro-conexao-mudou';
const TABELAS = ['hours', 'entries'];

function storage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function ler(key, padrao) {
  try {
    const raw = storage()?.getItem(key);
    return raw ? JSON.parse(raw) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(key, valor) {
  try {
    storage()?.setItem(key, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

function avisar(nome) {
  try {
    globalThis.dispatchEvent?.(new Event(nome));
  } catch {
    // ambiente sem eventos (testes)
  }
}

function semSinalNoAparelho() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * O celular pode dizer que está "conectado" (4G ligado, Wi-Fi sem internet)
 * e mesmo assim nada passar. Quando uma chamada falha por rede, o app
 * considera "sem internet" por um minuto: abre com os dados guardados e põe
 * lançamentos na fila na hora, sem ficar esperando a rede responder.
 */
const JANELA_SEM_REDE_MS = 60000;
let semRedeAte = 0;

export function marcarSemRede(agora = Date.now()) {
  const estava = estaOffline();
  semRedeAte = agora + JANELA_SEM_REDE_MS;
  if (!estava) avisar(EVENTO_CONEXAO);
}

export function marcarComRede() {
  if (!semRedeAte) return;
  semRedeAte = 0;
  avisar(EVENTO_CONEXAO);
}

export function estaOffline(agora = Date.now()) {
  return semSinalNoAparelho() || agora < semRedeAte;
}

/** Desiste de esperar a rede depois de `ms` (sinal fraco pode deixar a chamada pendurada). */
export function comPrazo(promessa, ms = 10000) {
  let t;
  const prazo = new Promise((_, rej) => {
    t = setTimeout(() => rej(new Error('timeout: a internet não respondeu')), ms);
  });
  return Promise.race([promessa, prazo]).finally(() => clearTimeout(t));
}

/** Login expirado/sem sessão: não é culpa do lançamento — tenta de novo depois. */
export function ehErroDeSessao(err) {
  const msg = String(err?.message || err || '');
  return err?.status === 401 || /jwt|token|expired|not authenticated|invalid claim/i.test(msg);
}

/** Erro de rede (sem sinal / servidor inalcançável), e não erro de dado inválido. */
export function ehErroDeRede(err) {
  if (semSinalNoAparelho()) return true;
  if (err?.name === 'AuthRetryableFetchError') return true;
  const msg = String(err?.message || err || '');
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|aborted/i.test(msg);
}

// ---------- fila ----------

export function lerFila() {
  return ler(FILA_KEY, []);
}

/** Apaga as cópias de leitura (dá pra baixar de novo); a fila nunca é apagada aqui. */
export function liberarEspacoDoCache() {
  const st = storage();
  if (!st) return 0;
  const chaves = [];
  try {
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) chaves.push(k);
    }
    chaves.forEach((k) => st.removeItem(k));
  } catch {
    // sem acesso ao armazenamento
  }
  return chaves.length;
}

function gravarFila(fila) {
  // lançamento vale mais que cópia de leitura: se faltar espaço, apaga as cópias e tenta de novo
  const ok = gravar(FILA_KEY, fila) || (liberarEspacoDoCache() > 0 && gravar(FILA_KEY, fila));
  avisar(EVENTO_FILA);
  return ok;
}

/** Guarda o lançamento pra enviar depois. Devolve um registro "pendente" pra já aparecer na tela. */
export function enfileirar(tabela, projectId, payload) {
  if (!TABELAS.includes(tabela)) throw new Error(`Tabela ${tabela} não pode ir pra fila offline`);
  const item = {
    localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tabela,
    projectId,
    payload,
    criadoEm: new Date().toISOString(),
    erro: null
  };
  if (!gravarFila([...lerFila(), item])) {
    throw new Error('Sem internet e sem espaço no aparelho pra guardar o lançamento.');
  }
  return paraRegistro(item);
}

function paraRegistro(item) {
  return { ...item.payload, id: item.localId, project_id: item.projectId, _pendente: true, _erro: item.erro };
}

/** Pendentes de um projeto e tabela, no formato de registro (pra misturar na lista da tela). */
export function pendentes(projectId, tabela) {
  return lerFila()
    .filter((i) => i.projectId === projectId && i.tabela === tabela)
    .map(paraRegistro);
}

export function descartar(localId) {
  gravarFila(lerFila().filter((i) => i.localId !== localId));
}

/** Horas que um lançamento pode ficar só no aparelho antes do aviso ficar vermelho. */
export const LIMITE_ATRASO_HORAS = 24;

/** Números da fila para a faixa de status: quantos aguardam, quantos falharam e há quanto tempo o mais antigo espera. */
export function resumoFila(fila = lerFila(), agora = Date.now()) {
  const comErro = fila.filter((i) => i.erro).length;
  const datas = fila.filter((i) => !i.erro).map((i) => Date.parse(i.criadoEm)).filter(Number.isFinite);
  const maisAntigoHoras = datas.length ? (agora - Math.min(...datas)) / 3600000 : 0;
  return {
    aguardando: fila.length - comErro,
    comErro,
    maisAntigoHoras,
    atrasado: maisAntigoHoras >= LIMITE_ATRASO_HORAS
  };
}

/**
 * Pede ao navegador para não apagar os dados do app quando faltar espaço
 * (o iPhone, por exemplo, limpa dados de sites pouco usados). Não garante,
 * mas reduz o risco de perder a fila. Só pede uma vez por sessão.
 */
let pediuPersistencia = false;
export async function pedirArmazenamentoPersistente() {
  if (pediuPersistencia) return null;
  pediuPersistencia = true;
  try {
    if (!globalThis.navigator?.storage?.persist) return null;
    if (await navigator.storage.persisted?.()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/**
 * Pergunta à nuvem se ela responde. Usa uma chamada simples (não passa pelo
 * login, que sem internet fica tentando renovar e travaria a resposta).
 * Qualquer resposta do servidor = tem internet. Atualiza o estado de conexão.
 */
export async function testarConexao(ms = 6000) {
  if (semSinalNoAparelho()) return false;
  const base = supabase.supabaseUrl;
  if (!base || typeof fetch !== 'function') return !estaOffline();
  try {
    await comPrazo(fetch(`${base}/auth/v1/health`, { headers: { apikey: supabase.supabaseKey }, cache: 'no-store' }), ms);
    marcarComRede();
    return true;
  } catch {
    marcarSemRede();
    return false;
  }
}

let enviando = null;

/**
 * Envia a fila. Para no primeiro erro de rede (tenta de novo depois). Erro
 * de dado (ex.: projeto excluído) marca o item com o motivo e segue pros
 * outros — ele fica na tela pra você descartar.
 */
export function sincronizar() {
  if (enviando) return enviando;
  enviando = (async () => {
    const resultado = { enviados: 0, comErro: 0, restantes: 0, semSessao: false };
    if (semSinalNoAparelho()) {
      resultado.restantes = lerFila().length;
      return resultado;
    }
    // garante login válido antes de enviar (renova se expirou enquanto estava sem sinal)
    try {
      const { data, error } = await supabase.auth.getSession();
      if (!data?.session) {
        resultado.restantes = lerFila().length;
        // não conseguiu renovar o login por falta de rede: não é login expirado
        if (error && ehErroDeRede(error)) marcarSemRede();
        else resultado.semSessao = true;
        return resultado;
      }
    } catch {
      resultado.restantes = lerFila().length;
      return resultado;
    }
    for (const item of lerFila()) {
      if (item.erro) {
        resultado.comErro++;
        continue;
      }
      let erro = null;
      try {
        const { error } = await supabase.from(item.tabela).insert({ ...item.payload, project_id: item.projectId });
        erro = error;
      } catch (err) {
        erro = err;
      }
      if (!erro) {
        gravarFila(lerFila().filter((i) => i.localId !== item.localId));
        resultado.enviados++;
        marcarComRede();
      } else if (ehErroDeRede(erro) || ehErroDeSessao(erro)) {
        if (ehErroDeRede(erro)) marcarSemRede();
        break;
      } else {
        gravarFila(lerFila().map((i) => (i.localId === item.localId ? { ...i, erro: erro.message || String(erro) } : i)));
        resultado.comErro++;
      }
    }
    resultado.restantes = lerFila().length;
    if (resultado.enviados > 0) avisar(EVENTO_SINCRONIZADO);
    return resultado;
  })().finally(() => {
    enviando = null;
  });
  return enviando;
}

/**
 * Cria o lançamento online; se estiver sem sinal (ou a rede falhar), põe na
 * fila em vez de dar erro. `inserirOnline` é a função normal de criação.
 */
export async function criarOuEnfileirar(tabela, projectId, payload, inserirOnline) {
  if (estaOffline()) return enfileirar(tabela, projectId, payload);
  try {
    const criado = await inserirOnline();
    marcarComRede();
    return criado;
  } catch (err) {
    if (ehErroDeRede(err)) {
      marcarSemRede();
      return enfileirar(tabela, projectId, payload);
    }
    throw err;
  }
}

// ---------- cache de leitura ----------

export function guardarCache(chave, dados) {
  gravar(CACHE_PREFIX + chave, { dados, em: new Date().toISOString() });
}

export function lerCache(chave) {
  return ler(CACHE_PREFIX + chave, null);
}

/** Data/hora da cópia mais recente guardada no aparelho (qualquer tela). */
export function ultimaCopiaLocal() {
  const st = storage();
  if (!st) return null;
  let maior = null;
  try {
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      const em = ler(k, null)?.em;
      if (em && (!maior || em > maior)) maior = em;
    }
  } catch {
    return maior;
  }
  return maior;
}
