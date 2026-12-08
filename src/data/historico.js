import { supabase } from '../lib/supabaseClient.js';

/** Últimas alterações do projeto (jornadas, lançamentos e faturas), mais recentes primeiro. */
export async function listHistorico(projectId, limite = 1000) {
  const { data, error } = await supabase
    .from('historico')
    .select('id, tabela, registro_id, acao, campos, antes, depois, em')
    .eq('project_id', projectId)
    .order('em', { ascending: false })
    .limit(limite);
  if (error) throw error;
  return data;
}
