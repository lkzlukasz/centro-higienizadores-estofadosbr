# Publicação em produção

Checklist para colocar a plataforma no ar. O banco (projeto Supabase) já está com todas as migrações aplicadas; os passos abaixo cuidam da hospedagem do app, do login por e-mail e dos ajustes finais.

## 1. Hospedagem do app (Vercel recomendado)
1. Envie o código para o GitHub.
2. Em vercel.com → *Add New Project* → importe o repositório (framework: Next.js, sem mudar comandos).
3. Em *Settings → Environment Variables*, cadastre:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | a chave **publishable/anon** (Project Settings → API) |
   | `NEXT_PUBLIC_SITE_URL` | o endereço final, ex.: `https://www.seudominio.com.br` |

   **Nunca** cadastre a `service_role` / secret key no app. Ela só é usada em scripts de terminal (`scripts/upload-apostila.mjs`).
4. *Deploy*. Depois, em *Settings → Domains*, conecte seu domínio.

Outras hospedagens que rodem Node 20+ funcionam com `npm ci && npm run build && npm start`.

## 2. Supabase Auth
Em **Authentication → URL Configuration**:
- **Site URL:** `https://www.seudominio.com.br`
- **Redirect URLs:** `https://www.seudominio.com.br/auth/callback` (e `http://localhost:3000/auth/callback` para testes locais)

Em **Authentication → Emails (Templates)**, traduza os e-mails de *Confirm signup*, *Reset password* e *Change email* para português. Mantenha a variável `{{ .ConfirmationURL }}` no link.

**SMTP próprio (obrigatório para produção):** o envio padrão do Supabase tem limite muito baixo de e-mails por hora e serve só para testes. Configure em **Authentication → Emails → SMTP Settings** um provedor (Resend, Brevo, Amazon SES, Zoho…), com um remetente do seu domínio, ex.: `nao-responda@seudominio.com.br`.

Recomendado em **Authentication → Providers → Email**: manter *Confirm email* ligado e senha mínima de 8 caracteres. Em **Attack Protection**, ligue a proteção contra senhas vazadas (planos pagos) e, se quiser, o CAPTCHA.

## 3. Primeiro administrador
Cadastre-se pelo site, confirme o e-mail e rode no **SQL Editor**:
```sql
update public.profiles set role = 'admin' where email = 'seu@email.com';
```
Depois disso, novos administradores e a equipe de suporte são definidos em **Admin → Usuários**.

## 4. Conteúdo inicial pelo painel
- **Admin → Configurações:** nome da marca, e-mail e WhatsApp de contato, padrões do orçamento.
- **Admin → Planos e limites:** preço e benefícios do plano pago (sem preço, aparece "Valor sob consulta").
- **Admin → Cursos:** envie a apostila em PDF e, aos poucos, os vídeos e MP3 das aulas.
- **Admin → Produtos:** fotos, preços opcionais e links (de afiliado, se houver).
- **Admin → Mentorias:** mentor, descrição e condições.

## 5. Armazenamento de vídeos
Vídeos e MP3 ficam no Supabase Storage (bucket privado `course-media`, com links temporários assinados). Antes de subir vídeos:
- confira em **Storage → Settings** o *limite por arquivo* do seu plano (no plano gratuito é baixo) e aumente-o no plano Pro;
- acompanhe o espaço usado e a transferência mensal em **Usage**: vídeo consome muito tráfego. Se o volume crescer, dá para hospedar vídeos no Vimeo/YouTube não listado e colar o link na aula.

## 6. Backups e monitoramento
- O plano Pro do Supabase faz backup diário automático; para recuperação ponto a ponto, ative o *PITR*.
- No plano gratuito, exporte o banco periodicamente: `supabase db dump -f backup.sql` (CLI) ou **Database → Backups**.
- O plano gratuito pausa projetos sem uso por 7 dias: para produção use o plano Pro.
- Verifique **Advisors → Security/Performance** após mudanças no banco.

## 7. Pagamento on-line (Mercado Pago, assinatura mensal)
O plano pago é cobrado automaticamente no cartão pelo Mercado Pago. O serviço ativo é definido em `app_settings.payments` (`provider`: `mercadopago` ou `stripe`; `checkout_enabled`). Sem as variáveis abaixo, o botão continua abrindo um chamado no suporte.

1. **Credenciais:** em mercadopago.com.br/developers → *Suas integrações* → crie uma aplicação (produto: *Assinaturas*). Em *Credenciais de produção* (ou de teste), copie o **Access Token** (`APP_USR-...`).
2. **Webhook:** na mesma aplicação → *Webhooks* → *Configurar notificações*:
   - URL de produção: `https://SEU-DOMINIO/api/mercadopago/webhook`
   - Eventos: **Planos e assinaturas** (`subscription_preapproval`) e **Pagamentos de assinaturas** (`subscription_authorized_payment`).
   - Salve e copie a **assinatura secreta**.
3. **Vercel → Environment Variables** (Production, nunca `NEXT_PUBLIC_`):

   | Variável | Valor |
   |---|---|
   | `MP_ACCESS_TOKEN` | Access Token do Mercado Pago |
   | `MP_WEBHOOK_SECRET` | (opcional) assinatura secreta do webhook, proteção extra |
   | `APP_SUPABASE_SERVICE_KEY` | chave **service_role** do projeto Supabase (Project Settings → API Keys) |

   Se a integração Supabase da Vercel estiver ligada ao **mesmo** projeto do site, `APP_SUPABASE_SERVICE_KEY` é dispensável: o servidor usa `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` da integração.

4. **Redeploy.** O botão "Assinar agora" aparece na página de planos.

Como funciona: o aluno confirma o e-mail da conta Mercado Pago, cadastra o cartão no Mercado Pago e a cobrança se repete todo mês. O webhook (e, de reserva, a volta do aluno para a página de planos) consulta a assinatura no próprio Mercado Pago, grava e libera o plano; cancelamento ou pausa devolve ao plano gratuito. O aluno cancela pela própria página de planos.

**Stripe (alternativa):** defina `provider` = `stripe` e as variáveis `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e `APP_SUPABASE_SERVICE_KEY`; webhook em `/api/stripe/webhook` com `checkout.session.completed` e `customer.subscription.*`; ative o *Customer portal*.

## 8. Assistente com IA (botão no canto da tela)
**Padrão: Vercel AI Gateway (sem chave para copiar).** Na Vercel, o site chama a IA pelo AI Gateway usando o token OIDC do próprio deploy (já ativo no projeto) e o modelo `anthropic/claude-haiku-5.5`. A cobrança vai para os créditos de AI Gateway da equipe na Vercel.
1. Na Vercel → **AI Gateway**, cadastre um cartão (necessário até para os créditos gratuitos) e, se quiser, coloque créditos e um limite de gasto (budget).
2. Pronto: não há variável para cadastrar. Os pedidos aparecem em **AI Gateway → Logs**.

**Alternativa: chave própria da Anthropic.** Se `ANTHROPIC_API_KEY` tiver uma chave válida (começa com `sk-ant-`), o site usa a Anthropic direto e cobra dos créditos de lá. Chave inválida é ignorada e o site volta ao AI Gateway. Fora da Vercel, use `AI_GATEWAY_API_KEY` ou `ANTHROPIC_API_KEY`. Nunca use `NEXT_PUBLIC_` nem cole chaves no chat.

Fora da Vercel e sem nenhuma chave, o botão mostra só as dúvidas frequentes e avisa que a IA ainda não está ativa.
- Modelo: Claude Haiku 5.5, esforço baixo. Custo aproximado: R$ 0,01 por pergunta (cada pergunta leva o guia da plataforma e até 4 trechos da apostila).
- Limites por mês: **Admin → Planos e limites → "Perguntas à IA por mês"** (padrão: Gratuito 10, Profissional 100; equipe sem limite). As dúvidas frequentes não contam.
- Dúvidas frequentes: **Admin → Assistente**.
- O guia que a IA usa sobre as telas fica em `src/lib/assistant-guide.ts`; atualize quando uma tela mudar.

## 9. Verificação final
- `npm run typecheck && npm run lint && npm test && npm run build`
- Abrir o site no celular e no computador; cadastrar uma conta, confirmar e-mail, criar um orçamento, um lançamento financeiro e um chamado.
- Conferir que um usuário comum **não** acessa `/admin`.
