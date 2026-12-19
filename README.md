# Centro Profissional de Formação de Higienizadores de Estofados

Plataforma SaaS: escola digital, gestão do negócio (orçamentos, serviços, financeiro), vitrine de produtos, suporte, avaliações e planos freemium.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Recharts.

## Executar localmente
1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha com os dados do seu projeto Supabase.
3. Aplique as migrações em `supabase/migrations/` na ordem (SQL Editor do Supabase ou `supabase db push`).
4. `npm run dev` e acesse http://localhost:3000
5. Cadastre-se e promova sua conta a administrador:
   ```sql
   update public.profiles set role = 'admin' where email = 'seu@email.com';
   ```

## Publicação
Veja o passo a passo completo em [DEPLOY.md](DEPLOY.md) (hospedagem, variáveis, Auth, SMTP, backups, vídeos).

## Supabase Auth
Em Authentication > URL Configuration, defina o **Site URL** e adicione `https://SEU-DOMINIO/auth/callback` em Redirect URLs.

## Estrutura
- `src/app/(auth)`: login, cadastro, recuperação de senha
- `src/app/(app)`: área logada (menu lateral)
- `src/lib/supabase`: clientes browser/servidor/middleware
- `supabase/migrations`: esquema, RLS, Storage e dados iniciais
- `supabase/tests`: testes de RLS e regras de negócio (Postgres local)

## Testes do banco
```bash
PGHOST=/tmp PGPORT=54329 PGUSER=postgres ./supabase/tests/run.sh
```

## Segurança
- Todas as tabelas com RLS; dados financeiros, clientes, orçamentos e serviços visíveis apenas ao dono.
- Papéis: `admin`, `support`, `user`. Limites de plano verificados no banco (`assert_limit`).
- Cálculos de orçamento e saldo feitos no banco (fonte única da verdade).
- Nenhuma chave secreta no frontend.

## Planos e pagamentos
- Planos, preços, benefícios, recursos, limites e cursos liberados são editados em **Admin → Planos e limites**, sem mexer no código. Sem preço preenchido, o plano aparece como "Valor sob consulta".
- **Ainda não há gateway de pagamento configurado.** O botão "Quero assinar" abre um chamado de categoria *Assinaturas e pagamentos* (`request_plan_upgrade`). A equipe combina o pagamento e ativa o plano em **Admin → Usuários → Alterar plano**, o que registra uma assinatura manual.
- Estrutura já pronta para um gateway (Mercado Pago, Stripe, Asaas…):
  - `subscriptions.source = 'gateway'`, `provider`, `provider_customer_id`, `provider_subscription_id`, `current_period_end`;
  - o gatilho `subscriptions_sync` libera o plano quando a assinatura fica `active`/`trialing` e devolve o usuário ao plano padrão quando fica `canceled`/`expired`;
  - `app_settings.payments` (`provider`, `checkout_enabled`, `contact_message`).
- Para integrar: criar o checkout no provedor escolhido e um endpoint de webhook no servidor (rota `app/api/...` ou Edge Function) que valide a assinatura do provedor e grave em `subscriptions` usando a chave `service_role`, **somente no servidor**.

## Suporte e avaliações
- Chamados com número, histórico, anexos (bucket privado `ticket-attachments`, pasta `<usuário>/<chamado>/`) e status automáticos: resposta da equipe → *Aguardando resposta*; nova mensagem do aluno → *Aberto*.
- Avaliações entram como *Em análise* e só aparecem depois de aprovadas em **Admin → Avaliações**. O público lê pela função `list_public_reviews`, que não expõe dados internos.
