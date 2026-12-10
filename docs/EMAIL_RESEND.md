# Configurar confirmação de e-mail com Resend

O app usa o Supabase Auth para criar e confirmar contas. O Resend é configurado como servidor SMTP do Supabase; a chave SMTP não deve ser adicionada ao app, ao Vercel ou ao Git.

## Resend

1. No painel do Resend, cadastre um domínio de envio e conclua a verificação dos registros DNS.
2. Crie uma API key SMTP e guarde-a como segredo. Não a envie por mensagem nem a coloque em arquivos do projeto.
3. Defina o remetente com o domínio verificado, por exemplo `Meu Dinheiro <contato@SEU-DOMINIO>`.

O endereço de teste `onboarding@resend.dev` não substitui um domínio verificado para enviar confirmação a todas as pessoas do app.

## Supabase Auth

No projeto Supabase, abra **Authentication → SMTP Settings** e habilite o SMTP personalizado:

| Campo | Valor |
| --- | --- |
| Host | `smtp.resend.com` |
| Porta | `465` |
| Usuário | `resend` |
| Senha | API key SMTP criada no Resend |
| Remetente | O endereço do domínio verificado no Resend |
| Nome do remetente | `Meu Dinheiro` |

Em **Authentication → URL Configuration**, use `https://meudinheiro-felipe.vercel.app` como Site URL e permita estes endereços de retorno:

- `https://meudinheiro-felipe.vercel.app/auth/confirm`
- `http://localhost:3000/auth/confirm`

Em **Authentication → Email Templates → Confirm signup**, use o assunto `Confirme seu e-mail do Meu Dinheiro` e copie o conteúdo de [`../supabase/templates/confirmation.html`](../supabase/templates/confirmation.html). O modelo usa o hash de confirmação para que o token não apareça no endereço enviado ao app.

Depois, em **Authentication → Sign In / Providers → Email**, habilite **Confirm email**. Faça isso somente depois de salvar o SMTP e o modelo de confirmação; assim, o cadastro exige o link enviado pelo Resend e leva a pessoa ao início da configuração da conta.

## Teste

Cadastre uma conta usando um endereço que você possa abrir. O app deve mostrar “Confira seu e-mail”; a mensagem deve chegar com o remetente do domínio verificado e o link deve levar ao onboarding. A tela também permite pedir um novo link.

Localmente, a confirmação é entregue pelo Mailpit. Não é necessário configurar Resend nem adicionar uma chave de e-mail ao `.env.local`.
