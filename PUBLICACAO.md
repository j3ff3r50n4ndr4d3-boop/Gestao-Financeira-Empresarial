# Conexão Supabase e publicação do Fincro Pro

## 1. Conferir o projeto Supabase

Abra o projeto **Meu Financiero PRO** no painel Supabase e confirme o Project ref `fexzyjcahvnfdtrxshlq`.

O projeto já está conectado em `config.js`:

```js
window.FINCRO_CONFIG = {
  url: 'https://fexzyjcahvnfdtrxshlq.supabase.co',
  publishableKey: 'sb_publishable_NDKtEzZIJi4clKSCw-43Sw_mOSSazlU'
};
```

A chave publishable é destinada ao cliente. Não substitua por chave `secret` ou `service_role`.

Se decidir usar outro projeto no futuro, altere apenas URL e publishable key em `config.js`, e aplique primeiro todas as migrações necessárias nesse novo banco.

## 2. Segurança do Auth

No painel Supabase:

1. Abra Authentication > Settings (ou Auth > General configuration).
2. Desative **Allow new users to sign up**.
3. Desative anonymous sign-ins.
4. Em Password Security, habilite leaked password protection.
5. Em URL Configuration, configure a Site URL e os Redirect URLs do domínio publicado e do endereço local de teste.
6. Em Authentication > Users, confirme/crie o usuário proprietário autorizado.

O aplicativo não tem tela de cadastro público. O usuário deve ser criado no painel administrativo.

## 3. Executar no Windows

Instale Node.js LTS e abra PowerShell na pasta do projeto:

```powershell
npx serve .
```

Acesse o endereço localhost mostrado pelo comando. Entre com o e-mail e a senha de um usuário existente no Supabase.

## 4. Publicar no Cloudflare Pages

1. Envie a pasta do projeto para um repositório GitHub privado ou público, conforme sua preferência.
2. No Cloudflare Dashboard, abra Workers & Pages > Create > Pages > Connect to Git.
3. Selecione o repositório.
4. Como é um site estático, deixe o comando de build vazio e defina o diretório de saída como `/` (raiz do projeto).
5. Conclua o deploy.
6. Adicione o domínio publicado aos Redirect URLs permitidos no Supabase Auth.
7. Abra o site e teste login, criação de um lançamento, importação OFX e atualização dos indicadores.

Não publique arquivos `.env`, chaves secretas, senhas ou dumps de banco. `config.js` contém apenas URL e chave publishable.

## 5. Publicar no GitHub Pages (alternativa)

1. Envie os arquivos da pasta para a branch principal do repositório.
2. Em Settings > Pages, escolha Deploy from a branch.
3. Selecione a branch principal e a pasta raiz (`/`).
4. Salve e aguarde a publicação.
5. Adicione a URL `https://<usuario>.github.io/<repositorio>/` aos Redirect URLs do Supabase.

## 6. Teste pós-publicação

- Login e logout.
- Criar empresa de teste (se a conta não tiver uma empresa vinculada).
- Criar categoria e conta bancária de teste.
- Criar receita e despesa, liquidar e conferir saldo.
- Importar OFX de teste e confirmar duplicidades.
- Conciliar uma linha com lançamento do mesmo valor e natureza.
- Gerar uma recorrência uma vez e verificar se o próximo vencimento avançou.
- Abrir em celular e instalar como aplicativo.

Use dados de teste até concluir a validação com o responsável financeiro/contador.


## Atualização contábil desta versão

A migração `202612170003_fincro_balanced_journal_entry_posting.sql` adiciona a função transacional `fincro_post_journal_entry`. Ela grava cabeçalho e partidas contábeis em uma única transação, valida empresa/contas e exige igualdade entre débitos e créditos. A migração já foi aplicada ao projeto Supabase conectado. A tela Contabilidade inclui cadastro de contas, plano básico opcional, lançamentos contábeis e balanço gerencial.

Após atualizar os arquivos no serviço de hospedagem, faça uma recarga forçada (Ctrl+F5). Se o PWA estiver instalado, feche e abra novamente para carregar o cache `fincro-pro-shell-v6`.

### Atualização da etapa DFC e relatórios

A migration `202612170004_add_cashflow_group_to_financial_categories.sql` já foi aplicada no Supabase conectado. Ao publicar os arquivos atualizados, substitua `index.html`, `app.js`, `sw.js`, a pasta `supabase/migrations` e os documentos. Faça uma atualização forçada do navegador (Ctrl+F5) para renovar o cache PWA. Revise as categorias na tela **Categorias e custos** e classifique investimento e financiamento antes de interpretar a DFC.


## Módulos de pessoal, estoque e tributos (versão v6)
- **Funcionários:** cadastro, edição, situação, cargo, filial, datas e salário base.
- **Folha:** geração por competência como rascunho, distribuição proporcional de descontos e encargos informados, detalhes e fluxo de aprovação/pagamento. Os valores legais (INSS, FGTS, IRRF, benefícios, adicionais e convenções) precisam ser conferidos e informados conforme a contabilidade; o sistema não declara conformidade legal automática.
- **Estoque:** cadastro de produtos, SKU, unidade, custo/preço, estoque mínimo, entradas, saídas e ajustes positivos. O saldo é calculado pelo histórico de movimentações; saída maior que o saldo é bloqueada no aplicativo.
- **Obrigações tributárias:** cadastro de tributo, competência, vencimento, valor, observações e baixa de pagamento; vencimentos passados aparecem como vencidos.
- Os módulos usam as tabelas existentes `employees`, `payroll_runs`, `payroll_items`, `inventory_products`, `inventory_movements` e `tax_obligations`, sem recriar tabelas nem alterar políticas RLS.
- Limitação: geração de folha e movimentação de estoque são operações de múltiplas chamadas no navegador, não uma única transação de ponta a ponta. Revise os dados após cada operação.

### Atualização da etapa v7 — integração financeira e recibos
Substitua `index.html`, `app.js`, `sw.js`, a pasta `supabase/migrations` e a documentação pelos arquivos desta versão. A migration `202612170005_fincro_financial_reference_guard.sql` corresponde ao índice único parcial já aplicado ao projeto Supabase. Após publicar, faça Ctrl+F5 e reabra o PWA para carregar o cache `fincro-pro-shell-v6`.

Teste com dados controlados: gere uma folha de teste, revise um item, aprove, emita recibo e confirme um pagamento de teste. Confira se aparece uma única despesa com referência `FINCRO:PAYROLL:<id>`. Faça o mesmo com uma obrigação tributária e confira `FINCRO:TAX:<id>`. Não marque como pago algo que ainda não foi efetivamente pago.


## Versão v8 — demonstração isolada
- O botão Dados de teste cria uma empresa de demonstração separada com registros fictícios em vários módulos.
- A limpeza é restrita à empresa de demonstração e requer digitação do nome completo.
- O módulo OFX disponibiliza um arquivo fictício para testar importação e duplicidades.
- Cache PWA atualizado para `fincro-pro-shell-v7`.

## Correção v8.1 — lançamento contábil demonstrativo

Corrigido o fluxo da função `fincro_post_journal_entry`: o cabeçalho é criado inicialmente como rascunho, as partidas são gravadas e somente então o lançamento é marcado como contabilizado. Isso respeita o gatilho `private.assert_journal_entry_balanced`, que valida o equilíbrio no momento da publicação. A alteração mantém `SECURITY INVOKER`, validação de associação à empresa e permissões restritas a `authenticated`. Migration: `202612170006_fincro_post_journal_entry_after_lines.sql`.


## Correção v8.2 — limpeza preservando auditoria
A função `fincro_reset_company_data` não tenta mais excluir linhas de `audit_logs`. O histórico de auditoria é preservado; os dados operacionais da empresa demonstrativa continuam sendo limpos com validação de proprietário e confirmação pelo nome exato. A função permanece `SECURITY INVOKER`; `authenticated` pode executá-la e `anon` não. Migration: `202612170007_fincro_reset_preserve_audit_logs.sql`. A alteração foi aplicada e verificada no Supabase em 17/12/2026.

## Versão 8.4 — estoque transacional


Aplicar a migration `202612170008_fincro_atomic_inventory_movement.sql` (já aplicada ao projeto Supabase conectado) e publicar `app.js`/`sw.js` da versão 8.4. O cache PWA foi atualizado para `fincro-pro-shell-v8-4`.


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


## Versão 8.8 — Exclusão controlada da empresa temporária de restauração

- Adicionada opção de exclusão permanente apenas para a empresa cujo nome legal e fantasia sejam exatamente “FINCRO PRO — TESTE DE RESTAURAÇÃO — TEMPORÁRIA”.
- A exclusão exige que outra empresa esteja selecionada e confirmação digitando o nome completo.
- A política RLS do Supabase permite DELETE somente ao proprietário autenticado e somente para essa empresa temporária.
- A exclusão em cascata remove os registros relacionados, incluindo logs de auditoria da empresa temporária. Não habilita exclusão das demais empresas.
