# FINCRO PRO v9 — Relatórios gerenciais revisados

Aplicação web responsiva (desktop e celular), com autenticação Supabase e instalação como PWA.

## Estrutura do projeto

- `index.html`: interface e estilos.
- `config.js`: URL e chave **publishable** do Supabase (chave pública de cliente).
- `app.js`: regras de negócio e acesso aos dados.
- `manifest.json`: metadados da instalação PWA.
- `sw.js`: cache dos arquivos do aplicativo.
- `supabase/migrations/`: migrações de confiabilidade, conciliação, recorrências e lançamento contábil balanceado.
- `AUDITORIA.md`: achados da auditoria e pendências de produção.
- `PUBLICACAO.md`: instruções de conexão, configuração e publicação.

## Supabase conectado

O projeto Fincro Pro foi localizado na organização e está ativo:

- Nome: `Meu Financiero PRO`
- Project ref: `fexzyjcahvnfdtrxshlq`
- Região: `us-east-1`
- Estado observado: `ACTIVE_HEALTHY`
- URL: `https://fexzyjcahvnfdtrxshlq.supabase.co`

A conexão do navegador está em `config.js`. Ela usa apenas a chave `sb_publishable_...`. Nunca coloque `service_role`, `sb_secret_...` ou senha do banco em arquivos públicos.

## Banco de dados

Na auditoria foram encontrados 24 tabelas no schema `public`, todas com RLS habilitado, além de 30 políticas RLS. O projeto contém 1 usuário Auth, 1 empresa, 1 vínculo de membro válido, 1 filial, 6 contas bancárias e 22 categorias; a tabela de lançamentos financeiros está vazia. O projeto contém tabelas de empresas, membros, filiais, contas bancárias, categorias, centros de custo, contatos, lançamentos, extratos OFX, conciliação, orçamentos, recorrências, auditoria, plano de contas, lançamentos contábeis, estoque, folha, obrigações tributárias e anexos.

As migrações `fincro_reliability_reconciliation_recurring` e `fincro_reconciliation_duplicate_guard` foram aplicadas ao projeto. Elas:

- adiciona `last_generated_due_date` às regras recorrentes;
- cria `fincro_reconcile_statement_line`, que valida empresa, conta, natureza e valor e atualiza extrato e título em uma única transação e impede conciliar duas vezes a mesma linha ou reutilizar um título já conciliado;
- cria `fincro_generate_recurring_transaction`, que gera o título e avança a recorrência de forma transacional, recusando uma segunda chamada com a data antiga;
- deixa as funções como `SECURITY INVOKER`, revoga execução de `public` e `anon` e concede execução somente a `authenticated`.

## Executar localmente no Windows

1. Instale Node.js LTS.
2. Extraia a pasta do projeto.
3. Abra o PowerShell dentro da pasta `fincro_pro`.
4. Execute `npx serve .`.
5. Abra o endereço local exibido no terminal.
6. Entre com um usuário criado no Supabase Auth.

Não abra o HTML por `file://` se quiser testar o PWA. Use localhost ou HTTPS.

## Segurança e autenticação

- O navegador usa somente a chave publishable, protegida por RLS.
- O aplicativo não possui cadastro público; o acesso é por e-mail e senha.
- Confirme no painel Supabase que **Allow new users to sign up** está desativado e que anonymous sign-ins está desabilitado.
- A auditoria encontrou o aviso `Leaked Password Protection Disabled`. Ative a proteção contra senhas comprometidas em Authentication > Settings / Password Security.
- Crie ou convide usuários pelo painel Supabase Auth. Não compartilhe a chave administrativa.

## OFX

O parser foi corrigido para aceitar arquivos OFX no formato SGML (sem tags de fechamento em cada `STMTTRN`) e XML, validar data/valor, capturar `FITID` e evitar duplicidades. A importação real ainda deve ser testada com extratos de cada banco utilizado pela empresa antes do uso operacional.

## Escopo disponível na interface

Login; múltiplas empresas; matriz e filiais; dashboard; lançamentos a pagar/receber; liquidação; fluxo de caixa; DRE gerencial; contas bancárias; importação OFX; conciliação; recorrências; clientes e fornecedores; categorias; centros de custo; orçamentos; exportação CSV.

## Contabilidade e relatórios

A tela Contabilidade permite cadastrar contas, inserir lançamentos com uma partida de débito e outra de crédito, validar o equilíbrio e consultar um balanço patrimonial gerencial por data. O botão **Criar plano básico** oferece contas iniciais para personalização. O fluxo de caixa permite agrupar movimentos por dia, mês ou ano. O balanço depende de escrituração contábil completa e saldos iniciais; não deve ser tratado como demonstração oficial sem revisão do contador.

## Limites conhecidos

A interface inclui plano de contas, diário contábil, folha gerencial, estoque e obrigações tributárias. A DFC e a DRE continuam gerenciais; relatórios PDF são gerados pela impressão do navegador. Anexos e automações contábeis/fiscais avançadas ainda exigem desenvolvimento. O balanço gerencial depende de plano de contas, saldos iniciais e lançamentos completos e não substitui demonstrações oficiais.

### DFC gerencial e relatórios

Na tela **Fluxo de caixa**, a DFC gerencial agrupa entradas e saídas liquidadas em atividades operacionais, investimento e financiamento. Na tela **Categorias e custos**, revise a classificação de cada categoria. Categorias novas também podem receber a classificação no cadastro.

Na tela **Relatórios**, selecione a data inicial e final para visualizar o resumo do período. Use **Exportar Excel (.xlsx)** para gerar uma pasta de trabalho, **Exportar CSV** para uma alternativa compatível com planilhas ou **Imprimir / Salvar PDF** para gerar o documento pelo navegador.

A DFC é gerencial e depende da classificação correta das categorias. Não substitui a demonstração contábil oficial. A exportação XLSX utiliza SheetJS via CDN e precisa de conexão com a internet para carregar a biblioteca.


## Módulos de pessoal, estoque e tributos (versão v6)
- **Funcionários:** cadastro, edição, situação, cargo, filial, datas e salário base.
- **Folha:** geração por competência como rascunho, distribuição proporcional de descontos e encargos informados, detalhes e fluxo de aprovação/pagamento. Os valores legais (INSS, FGTS, IRRF, benefícios, adicionais e convenções) precisam ser conferidos e informados conforme a contabilidade; o sistema não declara conformidade legal automática.
- **Estoque:** cadastro de produtos, SKU, unidade, custo/preço, estoque mínimo, entradas, saídas e ajustes positivos. O saldo é calculado pelo histórico de movimentações; saída maior que o saldo é bloqueada no aplicativo.
- **Obrigações tributárias:** cadastro de tributo, competência, vencimento, valor, observações e baixa de pagamento; vencimentos passados aparecem como vencidos.
- Os módulos usam as tabelas existentes `employees`, `payroll_runs`, `payroll_items`, `inventory_products`, `inventory_movements` e `tax_obligations`, sem recriar tabelas nem alterar políticas RLS.
- Limitação: geração de folha e movimentação de estoque são operações de múltiplas chamadas no navegador, não uma única transação de ponta a ponta. Revise os dados após cada operação.

## Integração financeira e recibos (versão v7)
- Ao marcar uma folha aprovada como paga, o sistema cria uma despesa liquidada no financeiro pelo **valor líquido da folha**. Os encargos patronais ficam destacados e não são somados ao pagamento líquido; devem ser lançados quando efetivamente pagos.
- A aprovação recalcula os totais a partir dos itens individuais. Em rascunho, é possível revisar salário bruto, descontos e encargos de cada funcionário.
- A ação **Recibos** abre uma página imprimível com um recibo por funcionário. É um documento gerencial, não substitui holerite oficial nem obrigações do eSocial.
- Ao marcar uma obrigação tributária como paga, o sistema cria uma despesa liquidada no financeiro e atualiza a obrigação.
- As integrações usam referências `FINCRO:PAYROLL:<id>` e `FINCRO:TAX:<id>`. Um índice único parcial em `financial_transactions(company_id, document_number)` impede referências FINCRO duplicadas, sem restringir documentos comuns.
- O estoque ganhou filtro de período e exportação CSV das movimentações.
- A migração `202612170005_fincro_financial_reference_guard.sql` registra o índice aplicado ao Supabase.

**Cuidados:** a integração registra como liquidado porque a ação do usuário confirma que o pagamento já ocorreu. Não clique antes da transferência/pagamento real. A integração financeira e a atualização do status são duas requisições do navegador; se houver falha após a criação da despesa, atualize a tela e tente novamente: a referência única evita duplicar o lançamento. Não há geração automática de encargos patronais nem cálculo legal da folha.


## Ambiente demonstrativo (versão v8)
- O botão **Dados de teste** cria uma empresa separada chamada `FINCRO PRO — EMPRESA DEMONSTRAÇÃO (DADOS FICTÍCIOS)`.
- A empresa demonstrativa recebe exemplos fictícios de lançamentos pagos e em aberto, categorias, conta bancária, contatos, centros de custo, orçamento, funcionários, folha em rascunho, produtos, movimentações de estoque, recorrência, tributos e lançamento contábil.
- A opção **Limpar demonstração** aparece somente quando a empresa demonstrativa está selecionada e exige confirmação pelo nome exato. A rotina segura de limpeza preserva a empresa e o vínculo do proprietário.
- Na tela Importar OFX, **Baixar OFX de exemplo** gera um arquivo fictício para testar leitura, importação e identificação de duplicidades. O arquivo deve ser importado na conta demonstrativa.
- Nenhum dado de demonstração é inserido na empresa real selecionada. A folha e as obrigações tributárias ficam em aberto/rascunho para evitar pagamentos reais involuntários.

### Roteiro rápido para testar a demonstração
1. Entre com seu usuário autorizado e clique em **Dados de teste** no topo.
2. Confirme a criação da empresa separada e verifique Dashboard, Lançamentos, Fluxo de caixa e DRE.
3. Em Lançamentos, liquide um título pendente de teste e observe os indicadores; evite executar essa ação na empresa real.
4. Em Importar OFX, baixe o OFX de exemplo, selecione a conta demonstrativa e importe. Depois abra Conciliação e associe cada linha ao lançamento de mesmo valor e natureza.
5. Em Recorrências, gere o lançamento demonstrativo uma vez e confirme o avanço do próximo vencimento.
6. Em Contabilidade, confira plano de contas, lançamento de abertura e balanço gerencial.
7. Em Funcionários/Folha, revise os itens, aprove a folha de teste, emita recibos e, se desejar testar a integração, registre como paga. Isso apenas grava no sistema demonstrativo; não transfere dinheiro.
8. Em Estoque, faça uma saída menor que o saldo disponível e exporte o relatório CSV. O produto de botões fica abaixo do estoque mínimo para demonstrar o alerta.
9. Em Obrigações fiscais, teste a obrigação vencida e a opção de registrar pagamento. Isso não transmite guia nem paga tributo.
10. Em Relatórios, teste os filtros e exportações CSV, XLSX e PDF.
11. Para começar de novo, selecione a empresa demonstrativa, clique em **Limpar demonstração** e digite o nome completo. Depois clique em **Dados de teste** para recriar os exemplos.

**Importante:** os valores, nomes, funcionários, obrigações e documentos são fictícios. A folha é apenas gerencial; não use os valores demonstrativos para pagamentos, recolhimentos ou declarações oficiais.

## Correção v8.1 — lançamento contábil demonstrativo

Corrigido o fluxo da função `fincro_post_journal_entry`: o cabeçalho é criado inicialmente como rascunho, as partidas são gravadas e somente então o lançamento é marcado como contabilizado. Isso respeita o gatilho `private.assert_journal_entry_balanced`, que valida o equilíbrio no momento da publicação. A alteração mantém `SECURITY INVOKER`, validação de associação à empresa e permissões restritas a `authenticated`. Migration: `202612170006_fincro_post_journal_entry_after_lines.sql`.


## Correção v8.2 — limpeza preservando auditoria
A função `fincro_reset_company_data` não tenta mais excluir linhas de `audit_logs`. O histórico de auditoria é preservado; os dados operacionais da empresa demonstrativa continuam sendo limpos com validação de proprietário e confirmação pelo nome exato. A função permanece `SECURITY INVOKER`; `authenticated` pode executá-la e `anon` não. Migration: `202612170007_fincro_reset_preserve_audit_logs.sql`. A alteração foi aplicada e verificada no Supabase em 17/12/2026.


## Atualização de cache e segurança

A versão de cache do PWA foi atualizada para `fincro-pro-shell-v8-2`, para evitar que o navegador mantenha arquivos antigos após a atualização. Se a interface não refletir a nova versão, use Ctrl+F5 ou feche e reabra a aplicação.

A auditoria de segurança encontrou o aviso `Leaked Password Protection Disabled`. Ative a proteção contra senhas comprometidas em Supabase → Authentication → Settings → Password Security. Não compartilhe senhas ou chaves secretas durante o suporte.

## Estoque com validação transacional (v8.4)


As movimentações de estoque agora são registradas pela RPC `fincro_register_inventory_movement`. A função bloqueia a linha do produto durante a leitura do saldo e a inserção, evitando que duas saídas simultâneas consumam o mesmo saldo. A função é `SECURITY INVOKER`, verifica autenticação e vínculo com a empresa, mantém RLS e aceita apenas entradas, saídas e ajustes positivos. Migration: `202612170008_fincro_atomic_inventory_movement.sql`.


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


### v8.7 — Métodos de pagamento
- Incluído campo **Método de pagamento** nos formulários de novo lançamento e edição.
- Opções: PIX, transferência bancária, dinheiro, cartão de débito, cartão de crédito, boleto, cheque e outro.
- O método selecionado é salvo no campo `financial_transactions.payment_method`.


## Versão 8.8 — Exclusão controlada da empresa temporária de restauração

- Adicionada opção de exclusão permanente apenas para a empresa cujo nome legal e fantasia sejam exatamente “FINCRO PRO — TESTE DE RESTAURAÇÃO — TEMPORÁRIA”.
- A exclusão exige que outra empresa esteja selecionada e confirmação digitando o nome completo.
- A política RLS do Supabase permite DELETE somente ao proprietário autenticado e somente para essa empresa temporária.
- A exclusão em cascata remove os registros relacionados, incluindo logs de auditoria da empresa temporária. Não habilita exclusão das demais empresas.


## Atualizações da versão 9

- DRE classifica lançamentos por grupos explícitos da categoria; grupos desconhecidos ou incompatíveis com a natureza do lançamento são sinalizados como não classificados.
- Investimentos e financiamentos ficam fora do resultado operacional e são apresentados separadamente, com sinal conforme entrada ou saída.
- Fluxo de caixa e DRE validam intervalo de datas para evitar relatórios vazios por período invertido.
- Exportação CSV do balanço inclui totais e conferência patrimonial.
- DRE permanece identificada como gerencial em regime de caixa; não substitui demonstração contábil/fiscal.

## Testes executados nesta revisão

- Verificação de sintaxe JavaScript (`node --check app.js`).
- Testes unitários isolados de classificação DRE para receitas, custos, despesas, investimentos, financiamentos, grupos desconhecidos e natureza incompatível.
- Nenhuma migração ou alteração foi aplicada ao Supabase nesta revisão.
