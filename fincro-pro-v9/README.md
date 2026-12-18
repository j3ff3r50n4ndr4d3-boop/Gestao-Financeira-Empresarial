# FINCRO PRO v9

Versão v9 homologação do FINCRO PRO. Aplicação web estática/PWA conectada ao Supabase pelo arquivo `config.js` (URL e chave publishable).

## Publicação
Configure Cloudflare Workers Static Assets apontando para esta pasta (`fincro-pro-v9`) como diretório de arquivos estáticos. Não é necessário build command.

## Segurança
Não adicione chaves `service_role`, `sb_secret`, senhas ou dumps de banco ao repositório. O projeto usa autenticação Supabase e depende das políticas RLS do banco.

## Arquivos
- `index.html`: interface
- `app.js`: lógica da aplicação
- `config.js`: configuração pública do Supabase
- `manifest.json`, `sw.js`, `icons/`: suporte PWA
