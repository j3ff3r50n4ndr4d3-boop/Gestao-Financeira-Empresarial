# Publicação do FINCRO PRO no Cloudflare Workers Static Assets

## O que esta configuração faz
- Publica a interface estática do FINCRO PRO pelo Cloudflare.
- Mantém o Supabase atual como PostgreSQL, autenticação e RLS.
- Não cria banco D1 nem migra dados.
- Não inclui credenciais administrativas do Supabase.

## Publicar pelo Windows
1. Instale Node.js LTS: https://nodejs.org/
2. Extraia esta pasta.
3. Abra o PowerShell dentro da pasta `fincro-pro-cloudflare`.
4. Execute: `npx wrangler login`
5. Confirme a autorização no navegador.
6. Execute: `npx wrangler deploy`
7. Ao terminar, o Wrangler informará o endereço `*.workers.dev`.

O arquivo `wrangler.toml` publica os arquivos desta pasta como assets estáticos. O arquivo `_headers` adiciona cabeçalhos básicos de segurança e evita cache prolongado da página principal e do service worker.

## Publicar via GitHub
Envie o conteúdo desta pasta para a raiz do repositório `j3ff3r50n4ndr4d3-boop/Gest-o-Financeira-Empresarial`. Depois, conecte o repositório ao Cloudflare Workers e configure o deploy usando Wrangler. Não coloque tokens ou chaves administrativas no GitHub.

## Supabase
A aplicação continua usando a URL e a chave publishable já presentes no `index.html`. A chave publishable é própria para uso no cliente, mas a segurança dos dados depende das políticas RLS e das permissões `authenticated` configuradas no Supabase. Nunca substitua essa chave por `service_role`.

## Antes de produção
- Testar login com usuário real.
- Testar isolamento entre duas empresas/usuários.
- Testar OFX real, conciliação e anexos.
- Confirmar as configurações de cadastro público e MFA no Supabase.
- Configurar domínio próprio e monitoramento.
- Definir backup automático e testar restauração.

## Observação
Este pacote prepara a publicação, mas não executa o deploy nem altera o repositório GitHub automaticamente.
