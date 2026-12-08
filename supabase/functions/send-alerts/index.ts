import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "https://esm.sh/web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

const DIAS_SEM_HORAS = 5;

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

/**
 * Roda 1x/dia (cron) e verifica 7 situações: etapa de Construção atrasada,
 * projeto de serviço atrasado, encomenda atrasada, fatura vencida sem
 * pagamento, projeto ativo sem lançamento de horas há vários dias e
 * projeto de serviço que passou de 80%/100% das horas vendidas e resposta
 * do cliente a um pedido de aprovação de horas (últimas 24h). Se houver algo, manda 1 push-resumo
 * pra cada dispositivo inscrito (tabela push_subscriptions). Se não houver
 * nada pendente, não manda nada — pra não virar ruído.
 *
 * Projetos concluídos/arquivados (projects.status) não geram alertas de
 * prazo, encomenda ou horas; fatura vencida continua alertando sempre,
 * porque é dinheiro a receber.
 */
const ativoStatus = (st?: string | null) => !st || st === "andamento";
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:diegono@gmail.com";

    if (!vapidPublicKey || !vapidPrivateKey) {
      return jsonResponse({ ok: false, error: "VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY não configuradas" }, 500);
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const today = toISODate(new Date());
    const limiteSemHoras = toISODate(new Date(Date.now() - DIAS_SEM_HORAS * 24 * 60 * 60 * 1000));

    const linhas: string[] = [];

    // 1. Etapas de Construção de Máquinas atrasadas.
    const { data: etapasAtrasadas, error: erroEtapas } = await supabase
      .from("project_stages")
      .select("stage_label, planned_end, projects(name, status)")
      .neq("status", "concluida")
      .not("planned_end", "is", null)
      .lt("planned_end", today);
    if (erroEtapas) throw erroEtapas;
    for (const e of etapasAtrasadas ?? []) {
      if (!ativoStatus((e as any).projects?.status)) continue;
      linhas.push(`🔧 ${(e as any).projects?.name || "Projeto"}: etapa "${e.stage_label}" atrasada (previsto ${e.planned_end})`);
    }

    // 2. Projetos de serviço atrasados.
    const { data: servicosAtrasados, error: erroServicos } = await supabase
      .from("projects")
      .select("name, data_termino_prevista")
      .eq("tipo_projeto", "servico")
      .eq("status", "andamento")
      .is("data_finalizacao", null)
      .not("data_termino_prevista", "is", null)
      .lt("data_termino_prevista", today);
    if (erroServicos) throw erroServicos;
    for (const p of servicosAtrasados ?? []) {
      linhas.push(`🛠️ ${p.name}: serviço atrasado (previsto ${p.data_termino_prevista})`);
    }

    // 3. Encomendas/compras atrasadas.
    const { data: encomendasAtrasadas, error: erroEncomendas } = await supabase
      .from("encomendas")
      .select("descricao, prazo_combinado, projects(name, status)")
      .is("data_entrega", null)
      .not("prazo_combinado", "is", null)
      .lt("prazo_combinado", today);
    if (erroEncomendas) throw erroEncomendas;
    for (const enc of encomendasAtrasadas ?? []) {
      if (!ativoStatus((enc as any).projects?.status)) continue;
      linhas.push(
        `📦 ${(enc as any).projects?.name || "Projeto"}: encomenda "${enc.descricao}" atrasada (prazo ${enc.prazo_combinado})`
      );
    }

    // 4. Faturas (contas a receber) vencidas e não pagas.
    const { data: faturasAtrasadas, error: erroFaturas } = await supabase
      .from("faturas")
      .select("descricao, numero_nf, valor, vencimento, projects(name)")
      .is("data_pagamento", null)
      .lt("vencimento", today);
    if (erroFaturas) throw erroFaturas;
    for (const f of faturasAtrasadas ?? []) {
      const valor = Number(f.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const nf = f.numero_nf ? ` (NF ${f.numero_nf})` : "";
      linhas.push(
        `💸 ${(f as any).projects?.name || "Projeto"}: fatura "${f.descricao}"${nf} de ${valor} vencida em ${f.vencimento}`
      );
    }

    // 5. Projetos ativos sem lançamento de horas há DIAS_SEM_HORAS dias.
    const { data: projetos, error: erroProjetos } = await supabase
      .from("projects")
      .select("id, name, tipo_projeto, data_finalizacao, created_at, total_hours_sold, status");
    if (erroProjetos) throw erroProjetos;

    const { data: etapasTodas, error: erroEtapasTodas } = await supabase
      .from("project_stages")
      .select("project_id, status");
    if (erroEtapasTodas) throw erroEtapasTodas;

    const { data: horasTodas, error: erroHoras } = await supabase.from("hours").select("project_id, date, hours");
    if (erroHoras) throw erroHoras;

    const ultimaHoraPorProjeto = new Map<string, string>();
    const horasPorProjeto = new Map<string, number>();
    for (const h of horasTodas ?? []) {
      horasPorProjeto.set(h.project_id, (horasPorProjeto.get(h.project_id) || 0) + (Number(h.hours) || 0));
      const atual = ultimaHoraPorProjeto.get(h.project_id);
      if (!atual || h.date > atual) ultimaHoraPorProjeto.set(h.project_id, h.date);
    }

    const temEtapaEmAberto = new Set(
      (etapasTodas ?? []).filter((e) => e.status !== "concluida").map((e) => e.project_id)
    );

    for (const p of projetos ?? []) {
      if (!ativoStatus(p.status)) continue;
      const ativo = p.tipo_projeto === "servico" ? !p.data_finalizacao : temEtapaEmAberto.has(p.id);
      if (!ativo) continue;
      if (p.created_at >= limiteSemHoras) continue; // projeto novo, ainda sem tempo de ter horas

      const ultimaHora = ultimaHoraPorProjeto.get(p.id);
      if (!ultimaHora || ultimaHora < limiteSemHoras) {
        linhas.push(
          ultimaHora
            ? `⏱️ ${p.name}: sem horas lançadas desde ${ultimaHora}`
            : `⏱️ ${p.name}: nenhuma hora lançada ainda`
        );
      }
    }

    // 6. Serviço consumindo o contrato: avisa a partir de 80% das horas vendidas.
    for (const p of projetos ?? []) {
      if (p.tipo_projeto !== "servico" || p.data_finalizacao || !ativoStatus(p.status)) continue;
      const vendidas = Number(p.total_hours_sold) || 0;
      if (vendidas <= 0) continue;
      const usadas = Math.round((horasPorProjeto.get(p.id) || 0) * 100) / 100;
      const pct = Math.round((usadas / vendidas) * 100);
      if (pct >= 100) {
        // estouro vai pro topo: o push só mostra as 5 primeiras linhas
        linhas.unshift(`🚨 ${p.name}: horas do contrato estouradas — ${usadas}h de ${vendidas}h (${pct}%)`);
      } else if (pct >= 80) {
        linhas.push(`⚠️ ${p.name}: ${pct}% das horas vendidas usadas — restam ${Math.round((vendidas - usadas) * 100) / 100}h`);
      }
    }

    // 7. Respostas do cliente aos pedidos de aprovação nas últimas 24h.
    const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: respostas, error: erroRespostas } = await supabase
      .from("aprovacoes")
      .select("status, respondido_por, comentario, periodo_inicio, periodo_fim, projects(name)")
      .in("status", ["aprovado", "contestado"])
      .gte("respondido_em", desde);
    if (erroRespostas) throw erroRespostas;
    for (const r of respostas ?? []) {
      const nome = (r as any).projects?.name || "Projeto";
      const periodo = r.periodo_inicio && r.periodo_fim ? ` (${r.periodo_inicio} a ${r.periodo_fim})` : "";
      if (r.status === "contestado") {
        // pedido de correção vai pro topo: é o que precisa de ação
        linhas.unshift(`❗ ${nome}: ${r.respondido_por} pediu correção nas horas${periodo} — "${r.comentario}"`);
      } else {
        linhas.push(`✅ ${nome}: ${r.respondido_por} aprovou as horas${periodo}`);
      }
    }

    if (linhas.length === 0) {
      return jsonResponse({ ok: true, enviado: false, motivo: "Nada pendente hoje" });
    }

    const payload = JSON.stringify({
      title: `Zentro Projects — ${linhas.length} pendência(s)`,
      body: linhas.slice(0, 5).join("\n") + (linhas.length > 5 ? `\n…e mais ${linhas.length - 5}` : ""),
      url: "/"
    });

    const { data: subscriptions, error: erroSubs } = await supabase.from("push_subscriptions").select("*");
    if (erroSubs) throw erroSubs;

    let enviados = 0;
    for (const sub of subscriptions ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        enviados++;
      } catch (err) {
        const status = (err as any)?.statusCode;
        if (status === 404 || status === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    return jsonResponse({ ok: true, enviado: true, pendencias: linhas.length, dispositivos: enviados });
  } catch (err) {
    return jsonResponse({ ok: false, error: String((err as Error)?.message || err) }, 500);
  }
});
