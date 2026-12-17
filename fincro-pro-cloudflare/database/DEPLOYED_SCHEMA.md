# Inventário do banco FINCRO PRO

Projeto Supabase existente: `meu financeiro PRO`.

## Tabelas públicas verificadas (24)

- `user_finance_data` — estrutura anterior preservada.
- `companies`, `company_members`, `branches` — empresas, propriedade e filiais.
- `bank_accounts`, `bank_imports`, `bank_statement_lines` — contas e importações/conciliação OFX.
- `financial_categories`, `cost_centers`, `contacts`, `financial_transactions` — núcleo financeiro.
- `budgets`, `recurring_rules`, `audit_logs` — planejamento, recorrência e auditoria.
- `chart_of_accounts`, `journal_entries`, `journal_lines` — plano de contas e partidas dobradas.
- `employees`, `payroll_runs`, `payroll_items` — cadastro de funcionários e folha gerencial.
- `tax_obligations` — tributos e obrigações.
- `inventory_products`, `inventory_movements` — produtos e movimentações de estoque.
- `document_attachments` — metadados para futura associação de arquivos privados.

## Segurança aplicada

RLS está habilitado em todas as 24 tabelas públicas verificadas. As tabelas dos módulos empresariais usam a função interna `private.has_company_access(company_id)` e políticas para `authenticated`. A função interna está no schema não exposto `private`; o acesso público foi revogado. O acesso `anon` às tabelas criadas para os módulos empresariais também foi revogado.

Triggers aplicados:

- Atualização automática de `updated_at` em empresas e lançamentos financeiros.
- Validação de empresa em referências de lançamentos, partidas contábeis, folha e estoque.
- Auditoria de inserção, alteração e exclusão de lançamentos financeiros.
- Bloqueio de publicação de partidas contábeis sem débitos e créditos iguais e positivos.
- Conciliação bancária valida valor e natureza e marca o título financeiro como pago/recebido.

## Migrações aplicadas

- `create_private_finance_store` (migração preexistente, preservada).
- `fincro_pro_enterprise_finance_core`.
- `fincro_pro_integrity_audit_triggers`.
- `fincro_pro_accounting_hr_inventory_tax`.
- `fincro_pro_accounting_controls_and_indexes`.
- `fincro_pro_bank_reconciliation_validation`.
- `fincro_pro_revoke_anon_access`.
- `fincro_pro_private_document_storage`.
- `fincro_pro_foreign_key_indexes`.

Este arquivo é um inventário documental; o histórico autoritativo das migrações permanece no projeto Supabase.


## Atualização da interface — relatórios gerenciais

Esta versão ampliou os relatórios no cliente sem adicionar tabelas ou migrações ao banco:

- DFC gerencial direta calculada sobre `financial_transactions` com status `paid`, usando `paid_at` (fallback `due_date`).
- Aging de contas em aberto/atrasadas por faixa de vencimento.
- Exportação CSV e impressão/salvamento em PDF via navegador.

Os relatórios são derivados dos registros financeiros existentes e não constituem demonstrações contábeis oficiais.


## Supabase Storage — documentos privados

- Bucket `fincro-private`, privado (não público), limite de 15 MB por arquivo.
- Tipos permitidos: PDF, JPEG, PNG, WEBP, CSV, XLS e XLSX.
- Políticas de `storage.objects` para `authenticated`: SELECT, INSERT e DELETE condicionados ao primeiro segmento do caminho ser o ID de uma empresa na qual o usuário tem acesso.
- O frontend registra metadados em `document_attachments` e abre arquivos usando URL assinada temporária.
- A homologação de upload/download requer teste autenticado com um usuário real.
