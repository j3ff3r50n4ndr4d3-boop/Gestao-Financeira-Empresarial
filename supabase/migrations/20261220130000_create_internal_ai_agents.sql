-- AI agent conversations, messages and approval queue. RLS is company-membership based.
create table if not exists public.ai_agent_conversations (id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade, agent_key text not null check (agent_key in ('sales','marketing','finance','support','executive')), title text not null default 'Nova conversa', created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.ai_agent_messages (id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade, conversation_id uuid not null references public.ai_agent_conversations(id) on delete cascade, sender_role text not null check (sender_role in ('user','assistant','system')), content text not null, metadata jsonb not null default '{}'::jsonb, created_by uuid references auth.users(id), created_at timestamptz not null default now());
create table if not exists public.ai_agent_approvals (id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id) on delete cascade, agent_key text not null check (agent_key in ('sales','marketing','finance','support','executive')), title text not null, description text not null, proposed_action jsonb not null default '{}'::jsonb, status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')), requested_by uuid not null default auth.uid() references auth.users(id), reviewed_by uuid references auth.users(id), reviewed_at timestamptz, created_at timestamptz not null default now());
create index if not exists ai_agent_conversations_company_recent on public.ai_agent_conversations(company_id, updated_at desc);
create index if not exists ai_agent_messages_conversation_recent on public.ai_agent_messages(conversation_id, created_at);
create index if not exists ai_agent_approvals_company_status on public.ai_agent_approvals(company_id, status, created_at desc);
alter table public.ai_agent_conversations enable row level security;
alter table public.ai_agent_messages enable row level security;
alter table public.ai_agent_approvals enable row level security;
create policy ai_agent_conversations_read_managers on public.ai_agent_conversations for select to authenticated using (exists(select 1 from public.company_members m where m.company_id=ai_agent_conversations.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_conversations_insert_managers on public.ai_agent_conversations for insert to authenticated with check (created_by=(select auth.uid()) and exists(select 1 from public.company_members m where m.company_id=ai_agent_conversations.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_conversations_update_managers on public.ai_agent_conversations for update to authenticated using (exists(select 1 from public.company_members m where m.company_id=ai_agent_conversations.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))) with check (exists(select 1 from public.company_members m where m.company_id=ai_agent_conversations.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_messages_read_managers on public.ai_agent_messages for select to authenticated using (exists(select 1 from public.company_members m where m.company_id=ai_agent_messages.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_messages_insert_managers on public.ai_agent_messages for insert to authenticated with check ((created_by is null or created_by=(select auth.uid())) and exists(select 1 from public.company_members m where m.company_id=ai_agent_messages.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')) and exists(select 1 from public.ai_agent_conversations c where c.id=ai_agent_messages.conversation_id and c.company_id=ai_agent_messages.company_id));
create policy ai_agent_approvals_read_managers on public.ai_agent_approvals for select to authenticated using (exists(select 1 from public.company_members m where m.company_id=ai_agent_approvals.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_approvals_insert_managers on public.ai_agent_approvals for insert to authenticated with check (requested_by=(select auth.uid()) and exists(select 1 from public.company_members m where m.company_id=ai_agent_approvals.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager')));
create policy ai_agent_approvals_review_managers on public.ai_agent_approvals for update to authenticated using (exists(select 1 from public.company_members m where m.company_id=ai_agent_approvals.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))) with check (exists(select 1 from public.company_members m where m.company_id=ai_agent_approvals.company_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin')));
grant select,insert,update on public.ai_agent_conversations to authenticated;
grant select,insert on public.ai_agent_messages to authenticated;
grant select,insert,update on public.ai_agent_approvals to authenticated;

-- Permit assigned company managers to read their company record.
drop policy if exists companies_select_members on public.companies;
create policy companies_select_members on public.companies for select to authenticated using (
 exists (select 1 from public.company_members m where m.company_id=companies.id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
-- Only the actual company owner can add manager/admin memberships; no self-promotion.
drop policy if exists company_members_insert_manager_by_owner on public.company_members;
create policy company_members_insert_manager_by_owner on public.company_members for insert to authenticated with check (
 role in ('admin','manager') and exists (select 1 from public.companies c where c.id=company_members.company_id and c.owner_id=(select auth.uid()))
);
-- Allow the roles used by the internal AI access policies.
alter table public.company_members drop constraint if exists company_members_role_check;
alter table public.company_members add constraint company_members_role_check check (role in ('owner','admin','manager'));
