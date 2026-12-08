import { supabase } from '../lib/supabaseClient.js';

export async function listAprovacoes(projectId) {
  const { data, error } = await supabase
    .from('aprovacoes')
    .select('*')
    .eq('project_id', projectId)
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return data;
}

export async function criarAprovacao(projectId, campos) {
  const { data, error } = await supabase
    .from('aprovacoes')
    .insert({ ...campos, project_id: projectId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function cancelarAprovacao(id) {
  const { data, error } = await supabase
    .from('aprovacoes')
    .update({ status: 'cancelado' })
    .eq('id', id)
    .eq('status', 'pendente')
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Página pública do cliente (sem login): só funciona com o token do link. */
export async function verAprovacao(token) {
  const { data, error } = await supabase.rpc('aprovacao_ver', { p_token: token });
  if (error) throw error;
  return data;
}

export async function responderAprovacao(token, nome, decisao, comentario) {
  const { data, error } = await supabase.rpc('aprovacao_responder', {
    p_token: token,
    p_nome: nome,
    p_decisao: decisao,
    p_comentario: comentario || null
  });
  if (error) throw error;
  return data;
}
