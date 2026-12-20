import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const agents: Record<string, { name: string; instructions: string }> = {
  sales: { name: "Agente de Vendas", instructions: "Atue como consultor comercial B2B especializado em moda feminina e confecção. Ajude gestores a qualificar oportunidades, organizar follow-ups, estruturar propostas e analisar vendas. Não confirme pedidos, descontos ou prazos sem dados e aprovação." },
  marketing: { name: "Agente de Marketing", instructions: "Atue como estrategista de marketing para uma confecção de moda feminina. Crie campanhas, calendários editoriais, legendas, roteiros e hipóteses de crescimento. Diferencie fatos de hipóteses. Não publique nem contrate mídia." },
  finance: { name: "Agente Financeiro", instructions: "Atue como controller gerencial. Analise caixa, contas a pagar/receber, DRE gerencial e riscos de liquidez. Informe período e premissas. Não execute pagamentos, baixas ou transferências. Não substitua contador." },
  support: { name: "Agente de Atendimento Interno", instructions: "Ajude gestores a padronizar atendimento e pós-venda, preparar respostas como rascunho e organizar ocorrências. Nesta fase, não fale com clientes nem envie mensagens externas." },
  executive: { name: "Assistente da Diretoria", instructions: "Atue como assistente executivo da direção. Consolide prioridades, riscos, decisões pendentes e planos de ação. Seja objetivo e separe fatos, recomendações e decisões que dependem de pessoas." }
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ error: "Método não permitido." }, 405);

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return response({ error: "Sessão não autenticada." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (!supabaseUrl || !publicKey) return response({ error: "Configuração do Supabase incompleta." }, 500);
  if (!openaiKey) return response({ error: "O serviço de IA ainda não foi ativado. O administrador precisa cadastrar OPENAI_API_KEY nos segredos da Edge Function." }, 503);

  const sb = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await sb.auth.getUser();
  if (userError || !userData.user) return response({ error: "Sessão inválida ou expirada." }, 401);

  let body: { company_id?: string; agent_key?: string; message?: string; conversation_id?: string };
  try { body = await req.json(); } catch { return response({ error: "Corpo JSON inválido." }, 400); }
  const companyId = body.company_id;
  const agentKey = body.agent_key;
  const message = String(body.message || "").trim();
  const agent = agentKey ? agents[agentKey] : undefined;
  if (!companyId || !agent || !message || message.length > 8000) return response({ error: "Informe empresa, agente e mensagem (até 8.000 caracteres)." }, 400);

  const { data: membership, error: membershipError } = await sb.from("company_members")
    .select("role").eq("company_id", companyId).eq("user_id", userData.user.id).maybeSingle();
  if (membershipError || !membership || !["owner", "admin", "manager"].includes(membership.role)) {
    return response({ error: "Acesso restrito ao proprietário e gestores autorizados." }, 403);
  }

  const { data: company } = await sb.from("companies").select("legal_name,trade_name").eq("id", companyId).maybeSingle();
  if (!company) return response({ error: "Empresa não encontrada ou sem permissão." }, 404);

  let conversationId = body.conversation_id || null;
  if (conversationId) {
    const { data: existing } = await sb.from("ai_agent_conversations").select("id")
      .eq("id", conversationId).eq("company_id", companyId).eq("agent_key", agentKey).maybeSingle();
    if (!existing) return response({ error: "Conversa não encontrada." }, 404);
  } else {
    const title = message.replace(/\s+/g, " ").slice(0, 70) || "Nova conversa";
    const { data: created, error } = await sb.from("ai_agent_conversations")
      .insert({ company_id: companyId, agent_key: agentKey, title, created_by: userData.user.id })
      .select("id").single();
    if (error || !created) return response({ error: "Não foi possível iniciar a conversa." }, 500);
    conversationId = created.id;
  }

  const { data: previous } = await sb.from("ai_agent_messages").select("sender_role,content")
    .eq("conversation_id", conversationId).eq("company_id", companyId)
    .order("created_at", { ascending: false }).limit(12);
  const history = (previous || []).reverse().map((m: any) => ({ role: m.sender_role === "assistant" ? "assistant" : "user", content: m.content }));
  const { error: saveUserError } = await sb.from("ai_agent_messages").insert({
    company_id: companyId, conversation_id: conversationId, sender_role: "user",
    content: message, created_by: userData.user.id
  });
  if (saveUserError) return response({ error: "Não foi possível salvar sua mensagem." }, 500);

  // Contexto inicial limitado a dados gerenciais, sem nomes/contatos ou dados pessoais.
  const context: Record<string, unknown> = { company: company.trade_name || company.legal_name, phase: "uso interno; somente consulta e rascunhos; sem comunicação externa ou escrita operacional" };
  if (agentKey === "finance" || agentKey === "executive") {
    const { data: txs } = await sb.from("financial_transactions")
      .select("direction,amount,status,due_date,paid_at").eq("company_id", companyId).limit(500);
    const rows = txs || [];
    const sum = (arr: any[], dir: string) => arr.filter(x => x.direction === dir).reduce((n, x) => n + Number(x.amount || 0), 0);
    const paid = rows.filter(x => x.status === "paid");
    const open = rows.filter(x => ["open", "overdue"].includes(x.status));
    context.finance = {
      registros_consultados: rows.length,
      receitas_liquidadas: sum(paid, "income"),
      despesas_liquidadas: sum(paid, "expense"),
      contas_a_receber_em_aberto: sum(open, "income"),
      contas_a_pagar_em_aberto: sum(open, "expense"),
      vencidos: open.filter(x => x.status === "overdue").length,
      observacao: "Amostra limitada a até 500 lançamentos; valores são totais dessa amostra."
    };
  }
  if (agentKey === "sales" || agentKey === "marketing" || agentKey === "executive") {
    const { data: products } = await sb.from("inventory_products").select("name,sku,unit,sale_price,min_stock").eq("company_id", companyId).eq("is_active", true).limit(100);
    context.catalogo_resumido = products || [];
  }

  const system = `Você é ${agent.name} da Luxury for Women Confecções. ${agent.instructions}
Responda em português do Brasil, com clareza e foco em decisões empresariais. Use apenas os dados fornecidos como fatos sobre a empresa. Se faltarem dados, diga isso. Nunca invente números, clientes, pedidos, prazos ou resultados.
CONTROLES OBRIGATÓRIOS: nesta primeira fase você atende somente o proprietário e gestores dentro do sistema. Não envie WhatsApp, e-mail ou mensagens externas. Não execute pagamentos, alterações em cadastros, descontos, publicações, pedidos ou outras ações. Você só pode analisar, orientar e produzir rascunhos. Peça aprovação humana para qualquer ação futura.
CONTEXTO DISPONÍVEL: ${JSON.stringify(context)}`;

  const completion = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${openaiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini",
      temperature: 0.3,
      messages: [{ role: "system", content: system }, ...history, { role: "user", content: message }]
    })
  });
  if (!completion.ok) {
    // Never log provider response bodies: they may contain credential fragments or sensitive diagnostics.
    await completion.text();
    console.error("AI provider request failed", completion.status);
    return response({ error: completion.status === 401 ? "A chave OpenAI configurada foi recusada. O administrador deve substituí-la nos Secrets." : "O provedor de IA não respondeu. Verifique a configuração do modelo." }, 502);
  }
  const result = await completion.json();
  const answer = result.choices?.[0]?.message?.content?.trim();
  if (!answer) return response({ error: "A IA retornou uma resposta vazia." }, 502);

  const { error: saveError } = await sb.from("ai_agent_messages").insert({
    company_id: companyId, conversation_id: conversationId, sender_role: "assistant", content: answer,
    metadata: { model: Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini" }
  });
  if (saveError) return response({ error: "Resposta gerada, mas não foi possível salvar o histórico." }, 500);
  await sb.from("ai_agent_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId).eq("company_id", companyId);
  return response({ conversation_id: conversationId, agent_name: agent.name, answer });
});
