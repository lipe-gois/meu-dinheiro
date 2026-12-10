# Meu Dinheiro

Aplicativo mobile-first de finanças pessoais. A Fase 1 inclui autenticação por e-mail, onboarding, lançamento por formulário ou descrição com prévia editável, extrato, metas, relatórios, exportação CSV e exclusão de conta. O processamento de descrições usa regras locais no servidor.

## Executar com dados fictícios

Pré-requisitos: Node.js 22.12 ou superior, npm e um ambiente Docker ativo. No Windows, use `npm.cmd` caso o PowerShell bloqueie `npm.ps1`.

```sh
npm ci
npx supabase start -x realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```

Copie `.env.example` para `.env.local` e preencha usando os valores da stack local. Consulte `npx supabase status -o env` no seu terminal e mantenha a saída no ambiente local.

| Variável | Conteúdo |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL da API local, indicada por `API_URL` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` ou `ANON_KEY` da stack local |
| `SUPABASE_SECRET_KEY` | Chave privilegiada `SECRET_KEY` ou `SERVICE_ROLE_KEY`, usada somente no servidor para cadastro, confirmação e exclusão de contas |
| `RESEND_API_KEY` | Chave do Resend, somente no servidor, para enviar códigos de confirmação |
| `RESEND_FROM_EMAIL` | Endereço remetente verificado no Resend |
| `APP_URL` | Origem do app, `http://localhost:3000` no desenvolvimento |

```sh
npm run dev
```

Abra [Meu Dinheiro local](http://localhost:3000). O cadastro abre a preparação da conta diretamente. Os e-mails de recuperação ficam no [Mailpit local](http://localhost:54324). A migration cria as categorias padrão e deixa os extratos vazios.

## Regras implementadas

- Entradas, despesas e saldo do período usam a data de ocorrência. Transferências internas, aplicações e resgates ficam no extrato e não afetam esses totais.
- O saldo inicial é opcional e fica no perfil junto com a data-base, para salvar o onboarding em uma única operação. O saldo calculado considera as movimentações a partir do início da data-base até o dia atual no fuso cadastrado.
- Os valores individuais em reais vão até R$ 9.999.999.999,99. A aplicação e o banco trabalham em centavos inteiros. Os totais chegam como texto inteiro e são formatados com `BigInt`.
- Metas são únicas por categoria de despesa e competência. O aviso começa em 80% do limite. O extrato é paginado e a exportação usa um snapshot das movimentações da sessão autenticada.
- Em **Descrever**, experimente `Gastei R$ 35,90 no almoço ontem` ou `Recebi R$ 50 em 20/11/2026`. Datas sem ano, múltiplos valores e tipos incertos exigem revisão. A gravação ocorre ao selecionar **Confirmar lançamento**.
- O CSV usa UTF-8 com BOM, separador ponto e vírgula e formato decimal brasileiro. O exportador protege campos textuais contra interpretação como fórmulas de planilha.
- Excluir a conta exige a senha atual e a palavra `EXCLUIR`. A remoção de `auth.users` exclui os registros ativos associados por cascata. A política de retenção dos backups é responsabilidade do ambiente.

## Verificar

```sh
npm run lint
npm run typecheck
npm run build
npm test
npm run test:db
npx playwright install chromium
npm run test:e2e
```

`npm test` executa unidades e a migration completa em PostgreSQL embarcado. `npm run test:db` usa a stack local e pgTAP. O Playwright inicia seu próprio servidor Next.js na porta 3000, então encerre o processo de `npm run dev` antes de rodar a suíte. Os testes autenticados se limitam ao Supabase local na porta 54321 e usam e-mails fictícios, Mailpit e dados descartáveis. Para validar só a navegação pública, use `npm run test:e2e -- --project publico`.

## Preparar um ambiente de homologação

Para um banco existente em que o perfil usa `terms_version`, `opening_cents` e `opening_date`, use a migration `20261209192602_lipe_schema_compatibility.sql` e configure `SUPABASE_PROFILE_SCHEMA=legacy` no ambiente hospedado. A migration inicial serve para bancos vazios.

1. Crie um projeto Supabase de homologação e revise as migrations em `supabase/migrations/`. Confira as migrations pendentes com `npx supabase db push --remote=<ref-da-homologacao> --dry-run` antes de aplicar. RLS e privilégios explícitos estão versionados na migration.
2. Aplique as migrations pendentes no projeto de homologação. Configure no Supabase Auth a URL do app e o redirecionamento `/auth/callback?fluxo=recuperacao`. Mantenha **Confirm email** ativado para impedir acesso a contas não confirmadas. O cadastro do app usa um código de 4 dígitos enviado pelo Resend; o Auth padrão do Supabase pode continuar usando seu próprio OTP de 6 dígitos em outros fluxos. Configure SMTP para recuperação e outras mensagens do Auth.
3. Importe o código como projeto Next.js na Vercel e configure as variáveis do exemplo, incluindo `SUPABASE_SECRET_KEY`, `RESEND_API_KEY` e `RESEND_FROM_EMAIL`, nos ambientes de homologação. Teste cadastro, recuperação, exportação e exclusão com contas fictícias.
4. Antes de disponibilizar publicamente, revise os termos e a política do piloto em português, incluindo responsável pelo tratamento, canal de contato, retenção e regras aplicáveis a adolescentes. Verifique a política de backups do plano, teste a restauração e valide o isolamento com duas contas.

O modelo de recuperação usa um token de uso único e a origem configurada no Supabase. Fontes técnicas: [Auth SSR](https://supabase.com/docs/guides/auth/server-side), [modelos de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e [testes do Supabase](https://supabase.com/docs/guides/local-development/testing/overview).
