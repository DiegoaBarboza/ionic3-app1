import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { ehErroDeRede, estaOffline, lerFila, marcarSemRede, testarConexao } from '../lib/offline.js';
import { confirmar } from '../lib/dialogo.js';

const AuthContext = createContext(null);

/**
 * Login guardado no aparelho (o mesmo que o Supabase grava ao entrar).
 * Sem internet o Supabase fica tentando renovar o login e a tela travava em
 * "Carregando…": com isto o app abre na hora com o login guardado, e a
 * renovação acontece por trás quando o sinal volta.
 */
export function lerSessaoGuardada() {
  try {
    const raw = globalThis.localStorage?.getItem(supabase.auth.storageKey);
    const s = raw ? JSON.parse(raw) : null;
    return s?.refresh_token && s?.user ? s : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => lerSessaoGuardada());
  const [loading, setLoading] = useState(() => !lerSessaoGuardada());

  useEffect(() => {
    let ativo = true;
    // descobre logo se a internet responde (o celular pode dizer "conectado" sem nada passar)
    testarConexao();
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!ativo) return;
        if (data.session) setSession(data.session);
        else if (error && ehErroDeRede(error)) {
          // sem rede pra renovar: continua com o login guardado
          marcarSemRede();
        } else if (!lerSessaoGuardada()) setSession(null);
      })
      .catch(() => {})
      .finally(() => ativo && setLoading(false));

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (newSession) setSession(newSession);
      // só sai de verdade quando o login foi apagado (saiu da conta ou foi recusado pelo servidor);
      // falha de rede ao renovar também chega aqui como "sem sessão" e não pode derrubar o app
      else if (event === 'SIGNED_OUT' || !lerSessaoGuardada()) setSession(null);
    });

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  /** Sai da conta. Se houver lançamentos ainda não enviados, avisa antes. */
  async function signOut() {
    const pendentes = lerFila().length;
    if (pendentes > 0) {
      const ok = await confirmar({
        titulo: `${pendentes} ${pendentes > 1 ? 'lançamentos ainda não foram enviados' : 'lançamento ainda não foi enviado'}`,
        mensagem:
          'Eles continuam guardados neste aparelho e são enviados quando você entrar de novo. ' +
          'Se sair e depois apagar o app ou limpar os dados do navegador, eles se perdem.',
        confirmar: 'Sair mesmo assim',
        cancelar: 'Ficar',
        perigo: true
      });
      if (!ok) return;
    }
    // sem internet o servidor não responde: sai só deste aparelho
    const { error } = await supabase.auth.signOut(estaOffline() ? { scope: 'local' } : undefined);
    if (error && ehErroDeRede(error)) await supabase.auth.signOut({ scope: 'local' });
  }

  const value = { session, user: session?.user ?? null, loading, signIn, signOut };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
