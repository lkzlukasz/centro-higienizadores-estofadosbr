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

## 7. Pagamento on-line (quando decidir)
Ainda não há gateway. A estrutura está pronta: a tabela `subscriptions` tem os campos `provider`, `provider_customer_id` e `provider_subscription_id`. Integrar Mercado Pago, Stripe ou Asaas exige: checkout criado no servidor, um webhook (rota de API ou Edge Function com a chave secreta guardada em variável de ambiente do servidor) que atualize `subscriptions` e `profiles.plan_id`.

## 8. Verificação final
- `npm run typecheck && npm run lint && npm test && npm run build`
- Abrir o site no celular e no computador; cadastrar uma conta, confirmar e-mail, criar um orçamento, um lançamento financeiro e um chamado.
- Conferir que um usuário comum **não** acessa `/admin`.
