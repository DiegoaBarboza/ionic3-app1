import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { lerFila } from '../lib/offline.js';
import { confirmar } from '../lib/dialogo.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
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
    await supabase.auth.signOut();
  }

  const value = { session, user: session?.user ?? null, loading, signIn, signOut };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
