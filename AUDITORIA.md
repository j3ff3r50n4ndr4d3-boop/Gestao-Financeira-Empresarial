# Auditoria técnica — Fincro Pro

Data da auditoria: 17/12/2026.

## Resultado da inspeção

### Supabase

- Projeto `Meu Financiero PRO` (`fexzyjcahvnfdtrxshlq`) encontrado e em estado `ACTIVE_HEALTHY`.
- Projeto alternativo `Gestão Financeira Empresarial` (`ucfcparnrvigkaookgib`) também ativo, mas sem tabelas públicas; não foi escolhido como banco do Fincro Pro.
- 24 tabelas no schema `public`; 24/24 com RLS habilitado.
- 30 políticas RLS identificadas.
- Dados encontrados no projeto Fincro: 1 usuário Auth, 1 empresa, 1 vínculo de membro ligado a esse usuário, 1 filial, 6 contas bancárias e 22 categorias. Não foram encontrados lançamentos financeiros na tabela principal.
- As funções de conciliação e recorrência adicionadas são `SECURITY INVOKER`; execução liberada para `authenticated` e negada para `anon`.
- O verificador do Supabase não apontou falhas críticas ou de saúde. Apontou um aviso: proteção contra senhas comprometidas desativada.

### Aplicação

- O HTML continha todo o JavaScript embutido e havia uma cópia separada em `app.js`; isso aumentava o risco de divergência. A aplicação foi reorganizada para carregar `config.js` e `app.js` externamente.
- A conexão anterior já apontava para o projeto `Meu Financiero PRO`; a configuração foi separada em `config.js` para facilitar a troca controlada de projeto.
- A data local foi corrigida para não depender da conversão UTC do navegador.
- Indicadores realizados passaram a usar `paid_at` (com fallback para `due_date`); títulos em aberto continuam usando vencimento.
- O saldo bancário passou a somar saldo inicial e lançamentos liquidados vinculados àquela conta, em vez de somar todos os lançamentos da empresa indistintamente.
- A DRE gerencial passou a classificar custos a partir do grupo DRE da categoria, em vez de depender somente de nomes fixos.
- O parser OFX passou a reconhecer blocos SGML sem fechamento explícito de `STMTTRN` e XML, além de validar data e valor.
- A conciliação passou a exigir valor e natureza compatíveis e a executar o vínculo e a liquidação no banco em uma única transação.
- A geração de recorrência passou a ser transacional e a rejeitar chamadas repetidas com a data de vencimento antiga.
- O cache PWA foi atualizado para incluir `config.js` e `app.js` e limpar a versão anterior.

### Evolução da versão após confirmação de acesso

- Incluída tela Contabilidade no menu desktop e celular.
- Incluídos plano de contas básico opcional, cadastro de contas e lançamento contábil por partidas dobradas.
- Incluída conferência do balanço patrimonial gerencial por data, com resultado acumulado apresentado separadamente.
- Incluída exportação CSV do balanço.
- Fluxo de caixa agora pode agrupar movimentos realizados por dia, mês ou ano.
- Criada a função `fincro_post_journal_entry`, que valida empresa, contas ativas, partidas positivas e igualdade entre débitos e créditos antes de gravar cabeçalho e partidas na mesma transação.

## Verificações executadas

- `node --check app.js`: aprovado.
- `node --check config.js`: aprovado.
- `node --check sw.js`: aprovado.
- Verificação Supabase da função de partidas dobradas: `SECURITY INVOKER`, execução liberada para `authenticated` e negada para `anon`.
- Migração de lançamento contábil balanceado aplicada ao Supabase.
- Teste local do parser com OFX SGML sem fechamento: 2 transações lidas corretamente (débito e crédito).
- Migração Supabase aplicada com sucesso.
- Verificação de privilégios das funções: `authenticated` pode executar; `anon` não pode; ambas são `SECURITY INVOKER`.

## Pendências para liberar produção

1. Confirmar manualmente no painel Auth que signup público e anonymous sign-ins estão desativados.
2. Ativar proteção contra senhas comprometidas.
3. Confirmar o usuário proprietário e testar login real no navegador.
4. Testar CRUD de lançamentos, empresas, filiais, contas, categorias, contatos e orçamento com usuário autenticado.
5. Validar RLS com dois usuários e duas empresas diferentes, inclusive tentativa de acesso cruzado.
6. Testar OFX real de cada banco e conferir estornos, transferências, datas e FITID.
7. Testar conciliação e geração recorrente com dados de teste e confirmar os resultados na interface.
8. Validar em navegador os fluxos completos de folha, recibos, estoque, obrigações tributárias e integração financeira com dados de teste. Anexos e automações contábeis/fiscais avançadas continuam pendentes. O balanço gerencial depende do plano de contas e dos lançamentos contábeis.
9. Executar teste de ponta a ponta em desktop e celular antes de uso financeiro real.

## Conclusão

A conexão com o Supabase existente foi validada e as primeiras correções de confiabilidade foram aplicadas. O Fincro Pro ainda não deve ser considerado pronto para produção até concluir as pendências acima e validar as rotinas com dados reais.

## Etapa 3 — DFC gerencial e relatórios (17/12/2026)

- Adicionada a coluna `financial_categories.cashflow_group`, com valores `operating`, `investing` e `financing`, padrão `operating` e restrição CHECK.
- Implementada DFC gerencial pelo método direto, baseada somente em títulos liquidados e classificados pela categoria.
- Incluída classificação editável das categorias na tela Categorias e custos e no formulário de nova categoria.
- Incluídos relatórios por intervalo de datas, com totais de entradas, saídas, resultado e quantidade de lançamentos.
- Incluída exportação XLSX (SheetJS carregada por CDN) e CSV alternativo; impressão do relatório com opção do navegador Salvar como PDF.
- A migration foi aplicada ao projeto Supabase `fexzyjcahvnfdtrxshlq` e a existência da coluna, tipo, default e NOT NULL foram conferidos por consulta SQL.
- O campo é aditivo; não houve exclusão ou alteração de dados existentes. Categorias antigas recebem classificação operacional por padrão e devem ser revisadas pelo usuário.

Limitações: a DFC é gerencial, não contábil oficial. Ela usa lançamentos financeiros liquidados e não elimina automaticamente transferências entre contas nem reconstrói movimentações de caixa que não tenham sido cadastradas como títulos. O XLSX depende de conexão para carregar a biblioteca SheetJS; se não carregar, o CSV continua disponível. A saída PDF é feita pela impressão do navegador.


## Módulos de pessoal, estoque e tributos (versão v6)
- **Funcionários:** cadastro, edição, situação, cargo, filial, datas e salário base.
- **Folha:** geração por competência como rascunho, distribuição proporcional de descontos e encargos informados, detalhes e fluxo de aprovação/pagamento. Os valores legais (INSS, FGTS, IRRF, benefícios, adicionais e convenções) precisam ser conferidos e informados conforme a contabilidade; o sistema não declara conformidade legal automática.
- **Estoque:** cadastro de produtos, SKU, unidade, custo/preço, estoque mínimo, entradas, saídas e ajustes positivos. O saldo é calculado pelo histórico de movimentações; saída maior que o saldo é bloqueada no aplicativo.
- **Obrigações tributárias:** cadastro de tributo, competência, vencimento, valor, observações e baixa de pagamento; vencimentos passados aparecem como vencidos.
- Os módulos usam as tabelas existentes `employees`, `payroll_runs`, `payroll_items`, `inventory_products`, `inventory_movements` e `tax_obligations`, sem recriar tabelas nem alterar políticas RLS.
- Limitação: geração de folha e movimentação de estoque são operações de múltiplas chamadas no navegador, não uma única transação de ponta a ponta. Revise os dados após cada operação.

## Etapa 4 — Integração financeira, recibos e relatório de estoque (17/12/2026)

- Incluída revisão dos valores individuais dos itens da folha enquanto o processamento permanece em rascunho. A aprovação recalcula os totais do cabeçalho a partir dos itens.
- Incluída impressão de recibos individuais por funcionário, com competência, identificação, remuneração, descontos, encargos informados e valor líquido. O documento é gerencial e não substitui holerite oficial.
- Ao confirmar o pagamento da folha aprovada, o FINCRO registra uma despesa liquidada no valor líquido pago. Encargos patronais não são incluídos nesse lançamento e devem ser registrados separadamente quando pagos.
- Ao confirmar pagamento de obrigação tributária, o FINCRO registra uma despesa liquidada e atualiza a obrigação.
- Criado índice único parcial `financial_transactions_fincro_reference_uidx` para impedir duplicidade de referências internas `FINCRO:%` por empresa. Antes da criação, foi consultada a existência de referências duplicadas; nenhuma foi encontrada. Índice confirmado em `pg_indexes`.
- Mantida a RLS existente; a alteração no banco foi somente um índice, sem desativar políticas ou conceder privilégios adicionais.
- Incluídos filtros de período e exportação CSV das movimentações de estoque.
- Cache PWA atualizado para `fincro-pro-shell-v6`.

### Verificações desta etapa
- `node --check app.js`, `config.js` e `sw.js`: aprovados.
- Índice único parcial consultado e confirmado no PostgreSQL.
- Nenhum lançamento financeiro de folha ou tributo foi criado durante a implantação; as integrações só são acionadas pelo usuário ao confirmar o pagamento na interface.
- Não foi realizado teste ponta a ponta em navegador com sessão autenticada.

### Limitações restantes
- A folha não calcula automaticamente INSS, FGTS, IRRF, férias, 13º, adicionais, benefícios ou convenções.
- A integração de folha registra somente o valor líquido; encargos patronais e outros pagamentos exigem lançamentos próprios quando pagos.
- A criação da despesa e a atualização do status da folha/tributo são operações distintas. A referência única evita despesa duplicada em repetição, mas uma falha entre as etapas pode exigir nova tentativa.
- O controle de saldo do estoque é validado no aplicativo; operações simultâneas de saída ainda precisam de validação transacional no banco para eliminar condição de corrida.
- Recibos são gerenciais e não substituem documentos oficiais da folha.


## Etapa 5 — Ambiente de demonstração isolado (17/12/2026)
- Incluído fluxo para criar uma empresa demonstrativa separada da empresa operacional do usuário.
- Dados fictícios cobrem lançamentos pagos e pendentes, categorias, conta bancária, contatos, centros de custo, orçamento, funcionários, folha em rascunho, estoque, recorrência, tributos e contabilidade.
- Incluída geração de OFX de exemplo para testar importação e deduplicação.
- Limpeza da demonstração exige confirmação textual e usa a RPC existente `fincro_reset_company_data`, que preserva empresa e proprietário.
- Não foi executado o seed no Supabase do usuário durante a preparação do pacote; a criação ocorre somente quando o usuário clicar em Dados de teste após autenticar.
- Testes automatizados de navegador autenticado ainda são necessários para confirmar policies/RLS e compatibilidade de todas as tabelas no projeto remoto.

## Correção v8.1 — lançamento contábil demonstrativo

Corrigido o fluxo da função `fincro_post_journal_entry`: o cabeçalho é criado inicialmente como rascunho, as partidas são gravadas e somente então o lançamento é marcado como contabilizado. Isso respeita o gatilho `private.assert_journal_entry_balanced`, que valida o equilíbrio no momento da publicação. A alteração mantém `SECURITY INVOKER`, validação de associação à empresa e permissões restritas a `authenticated`. Migration: `202612170006_fincro_post_journal_entry_after_lines.sql`.


## Correção v8.2 — limpeza preservando auditoria
A função `fincro_reset_company_data` não tenta mais excluir linhas de `audit_logs`. O histórico de auditoria é preservado; os dados operacionais da empresa demonstrativa continuam sendo limpos com validação de proprietário e confirmação pelo nome exato. A função permanece `SECURITY INVOKER`; `authenticated` pode executá-la e `anon` não. Migration: `202612170007_fincro_reset_preserve_audit_logs.sql`. A alteração foi aplicada e verificada no Supabase em 17/12/2026.


## Continuação da validação — 17/12/2026

- Revisadas as funções `fincro_reset_company_data` e `fincro_post_journal_entry` no Supabase conectado.
- Ambas estão configuradas como `SECURITY INVOKER` (`prosecdef = false`).
- RLS está habilitado nas tabelas verificadas: `audit_logs`, `companies`, `company_members`, `financial_transactions`, `inventory_movements`, `journal_entries` e `journal_lines`.
- A rotina de limpeza não inclui `audit_logs`; os registros de auditoria são preservados.
- Advisor de segurança identificou `Leaked Password Protection Disabled` como aviso. Recomenda-se habilitar a proteção contra senhas comprometidas em Authentication → Settings → Password Security.
- Verificações locais: `node --check` em `app.js`, `config.js` e `sw.js`; 107 IDs HTML sem duplicidade; pacote ZIP íntegro.
- Teste E2E completo com sessão autenticada, navegador desktop/mobile e dados reais ainda não executado nesta etapa.

## Etapa v8.4 — estoque transacional (17/12/2026)


- Substituída a inserção direta de movimentações pela RPC `fincro_register_inventory_movement`.
- A RPC bloqueia a linha de `inventory_products` com `FOR UPDATE`, calcula o saldo e impede saída acima do saldo disponível.
- Confirmado no Supabase: `prosecdef=false`, `authenticated` pode executar e `anon` não pode.
- RLS e políticas existentes foram mantidas.
- Teste funcional autenticado de concorrência ainda pendente; a validação do bloqueio foi confirmada por revisão da função e verificação de privilégios.


## Versão 8.5 — Backup, restauração e limpeza

Foi adicionada a página **Backup e segurança**, acessível pelo menu lateral e pela navegação móvel. Ela reúne:
- Backup JSON de todas as tabelas operacionais listadas em `BACKUP_TABLES`, com paginação.
- Restauração com validação de versão, tabelas permitidas, estrutura dos registros, limite de 50 MB e 100.000 registros, confirmação explícita do nome da empresa de destino e atualização em lotes.
- Limpeza dos dados operacionais da empresa ativa, preservando empresa, proprietário e auditoria.
- Atalho para criar/abrir e limpar a empresa demonstrativa.
- Mensagens de progresso e erro na própria tela.

A restauração é aditiva/atualizadora: não remove registros que existam no destino e não é uma restauração transacional única. Se ocorrer erro no meio, parte dos dados pode ter sido restaurada. Os arquivos binários do Supabase Storage não são incluídos no backup; apenas os metadados de anexos. Cache PWA: `fincro-pro-shell-v8-5`.


## Correção v8.6 — edição de lançamentos financeiros

A listagem de lançamentos agora apresenta o botão **Editar** para todos os estados. O formulário carrega os dados existentes e permite alterar descrição, tipo, valor, vencimento, status, data de liquidação, categoria, filial, conta bancária, contato e observações. A atualização filtra por ID e empresa ativa, verifica se uma linha foi efetivamente atualizada e apresenta mensagem clara quando RLS impede a operação. Alterações de valor/tipo em lançamentos já liquidados exigem confirmação. Cache PWA: `fincro-pro-shell-v8-6`.


## v8.7 — Métodos de pagamento
Incluído seletor de método de pagamento nos formulários de criação e edição de lançamentos. O campo utiliza `financial_transactions.payment_method`, sem alteração de schema ou políticas RLS. Opções disponíveis: PIX, transferência bancária, dinheiro, cartões, boleto, cheque e outro.


## Revisão v9 — 18/12/2026

A classificação da DRE foi alterada para utilizar um mapa explícito de grupos DRE. Grupos desconhecidos e combinações incompatíveis entre grupo e natureza (receita/despesa) passam a ser destacados como não classificados em vez de serem assumidos como despesas operacionais. Investimentos e financiamentos são apresentados fora do resultado operacional, com sinal de entrada/saída. Os filtros de DRE e fluxo de caixa validam a ordem das datas. O CSV do balanço inclui totais e valor de conferência.

Validações executadas: sintaxe JavaScript aprovada e 9 testes unitários de classificação DRE aprovados. Não houve alteração de schema, dados ou políticas no Supabase. Testes de navegador, autenticação real e homologação contábil permanecem pendentes.
