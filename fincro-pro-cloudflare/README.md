# FINCRO PRO — Gestão Empresarial e Financeira

Aplicação web responsiva (desktop e celular) com Supabase/PostgreSQL persistente, preparada para múltiplas empresas e filiais com isolamento por usuário autenticado.

## Estado da implantação

- Projeto Supabase conectado: `meu financeiro PRO` (`fexzyjcahvnfdtrxshlq`).
- Banco PostgreSQL ativo.
- 24 tabelas públicas verificadas; RLS habilitado em todas as 24.
- Migrações aplicadas: núcleo financeiro, auditoria/validação, contabilidade/folha/estoque/fiscal, regras de integridade contábil, conciliação bancária, revogação de acesso `anon`, Storage privado e índices para chaves estrangeiras.
- Aplicação cliente usa somente a chave publishable. A chave administrativa/service role não está no navegador.
- Login por usuário existente; a interface não oferece cadastro público.

## Módulos na interface

1. Dashboard financeiro e indicadores.
2. Contas a pagar e receber, liquidação e filtros.
3. Fluxo de caixa e projeções.
4. DRE gerencial em regime de caixa.
5. Contas bancárias.
6. Importação OFX/QFX, pré-visualização e detecção de duplicidade por FITID/assinatura do arquivo.
7. Conciliação bancária com validação de valor e natureza; ao conciliar, liquida o título associado.
8. Recorrências com geração manual do próximo título.
9. Empresas, matriz e filiais.
10. Clientes e fornecedores.
11. Categorias e centros de custo.
12. Orçamentos mensais.
13. Plano de contas e lançamentos contábeis em partida dobrada.
14. Balanço gerencial calculado a partir de lançamentos contábeis publicados.
15. Cadastro de funcionários e folha gerencial estimada.
16. Obrigações tributárias e vencimentos.
17. Produtos, entradas, saídas e alertas de estoque mínimo.
18. Exportação CSV compatível com Excel.
19. DFC gerencial pelo método direto, com entradas e saídas liquidadas por data efetiva de pagamento/recebimento, geração líquida e acumulado do recorte de 12 meses.
20. Aging de contas a pagar e receber, com faixas de vencimento e identificação dos valores vencidos.
21. Relatório gerencial para impressão ou salvamento em PDF pelo navegador.
22. Exportação individual da DFC, posição de contas e lançamentos detalhados para CSV.
23. Anexos privados por lançamento financeiro: upload de PDF, imagens e planilhas até 15 MB, com URL temporária assinada para visualização.
24. Backup manual JSON dos registros da empresa ativa, incluindo cadastros, transações, extratos, contabilidade, folha, tributos e estoque.
23. Anexos privados por lançamento financeiro: upload de PDF, imagens e planilhas até 15 MB, com URL temporária assinada para visualização.
24. Backup manual JSON dos registros da empresa ativa, incluindo cadastros, transações, extratos, contabilidade, folha, tributos e estoque.

## Segurança e limitações importantes

- RLS por empresa/usuário em todas as tabelas públicas verificadas.
- Acesso de `anon` revogado nas tabelas dos módulos adicionados; políticas de leitura/escrita destinadas a `authenticated`.
- Triggers validam vínculos entre cadastros da mesma empresa, registram auditoria de transações e impedem publicar partidas contábeis desbalanceadas.
- **Ação ainda necessária no painel Supabase:** em Authentication → Settings / General configuration, desligar `Allow new users to sign up` e manter `Allow anonymous sign-ins` desligado. A ferramenta disponível nesta sessão não permite alterar essas opções de Auth.
- O diagnóstico de segurança apontou `Leaked Password Protection Disabled`; habilite a proteção contra senhas vazadas em Auth → Security and Protection / Password Security.
- Exigir confirmação de e-mail e configurar MFA conforme a política da empresa.
- A folha é estimativa gerencial: não calcula oficialmente INSS, IRRF, FGTS, eSocial, convenções ou regras de sindicato.
- A DRE é gerencial e depende da correta classificação dos lançamentos. A DFC gerencial considera a data de liquidação (`paid_at`, usando a data de vencimento como fallback quando não informada); seu acumulado representa somente o recorte móvel de 12 meses, não o saldo histórico total de caixa. O balanço depende de partidas dobradas completas, saldos iniciais e plano de contas revisado pelo contador.
- O estoque atualiza saldo por movimentos; não integra automaticamente compras, vendas, OPs ou custo médio contábil.
- Importação OFX foi testada com amostra sintética com e sem fechamento de bloco STMTTRN. Antes de uso, validar arquivos reais dos bancos utilizados pela empresa.
- O armazenamento privado de anexos está configurado com políticas RLS por empresa; o upload/abertura ainda precisa ser homologado com uma sessão real de usuário. O backup JSON não inclui o conteúdo binário dos anexos, que permanece no Storage.
- Não há ainda backup operacional automatizado, recuperação testada nem integração fiscal/bancária via API.

## Iniciar no Windows

1. Extraia `fincro_pro.zip` para uma pasta local.
2. Abra o Prompt de Comando ou PowerShell nessa pasta.
3. Execute `py -m http.server 8080`.
4. Abra `http://localhost:8080` no Edge ou Chrome.
5. Entre com um usuário já existente no Supabase Auth.
6. Se ainda não houver empresa vinculada, cadastre razão social, nome fantasia, CNPJ e matriz. O app cria categorias iniciais, conta bancária principal e contas contábeis de grupo.

Para uso pela internet, publique a pasta como site estático em HTTPS. Não use a chave `service_role` no cliente.

## Configuração Supabase

- URL do projeto e chave publishable já estão no `index.html`.
- Não altere nem compartilhe credenciais administrativas.
- O usuário precisa existir no Auth antes do primeiro login. Não há cadastro pela interface.
- Consulte `database/DEPLOYED_SCHEMA.md` para inventário das tabelas e migrações aplicadas.

## Testes executados nesta entrega

- Validação sintática do JavaScript embutido após a atualização de relatórios: aprovada.
- Revisão estática dos identificadores HTML usados pelos novos relatórios: aprovada.
- Parser OFX com duas transações sintéticas (débito/crédito, FITID, formato OFX sem fechamento explícito): aprovado.
- Inventário Supabase: 24 tabelas públicas e RLS habilitado nas 24.
- Histórico de migrações consultado após implantação.

## Ainda não considerado pronto para produção

Concluir as configurações de Auth descritas acima; executar testes de isolamento com duas contas de usuário distintas; revisar plano de contas e regras fiscais com contador; validar OFX reais; configurar domínio/HTTPS, política de backup e restauração; testar em dispositivos móveis e realizar homologação com dados reais antes de operar.

## Atualização desta versão

- Dashboard, fluxo de caixa e DRE passam a considerar a data efetiva de liquidação para os valores realizados.
- Gráfico de receitas e despesas usa competência de liquidação.
- Relatórios exibem valores em aberto, atrasos, DFC gerencial de 12 meses e aging por faixa de vencimento.
- Relatórios podem ser impressos/salvos em PDF pelo navegador e exportados para CSV.
- O service worker usa cache versionado para evitar manter a versão antiga da interface.
- Bucket privado `fincro-private` criado no Supabase Storage, com limite de 15 MB e tipos de arquivo autorizados. Uploads usam caminhos com o ID da empresa e políticas de Storage que verificam acesso à empresa.
- Bucket privado `fincro-private` criado no Supabase Storage, com limite de 15 MB e tipos de arquivo autorizados. Uploads usam caminhos com o ID da empresa e políticas de Storage que verificam acesso à empresa.

### Atalho de inicialização

Depois de extrair a pasta, dê dois cliques em `INICIAR-FINCRO-PRO.bat`. Ele abre o navegador e inicia o servidor local. Mantenha a janela preta aberta enquanto utilizar o sistema. Se o comando `py` não for reconhecido, instale o Python para Windows ou use `python -m http.server 8080` no terminal.
