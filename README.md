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
- Planos, preços, benefícios, recursos, limites e cursos liberados são editados em **Admin → Planos e limites**, sem mexer no código.
- **Pagamento on-line:** assinatura recorrente pelo **Mercado Pago** (ou Stripe, como alternativa). Configuração em [DEPLOY.md](DEPLOY.md#7-pagamento-on-line-mercado-pago-assinatura-mensal).
  - Rotas: `/api/assinatura/checkout`, `/api/assinatura/cancelar`, `/api/mercadopago/webhook` (e `/api/stripe/*`).
  - O webhook verificado chama `apply_gateway_subscription` (só `service_role`); o gatilho `subscriptions_sync` libera o plano em `active`/`trialing` e devolve ao plano padrão em `canceled`/`expired`.
- Sem as chaves configuradas, "Quero assinar" abre um chamado (*Assinaturas e pagamentos*) e a equipe libera o plano em **Admin → Usuários → Alterar plano**.

## Assistente com IA
- Botão flutuante em todas as telas logadas: **Dúvidas frequentes** (tabela `faq_items`, editada em **Admin → Assistente**) e **Perguntar** (Claude Haiku 5.5 pela rota `/api/assistente`, resposta em streaming).
- A rota consome o limite mensal em `consume_ai_question` (recurso `limit.ai_questions_per_month`) e busca trechos da apostila em `search_lessons`, que respeita o RLS das aulas (plano gratuito recebe só aulas de demonstração).
- A conversa fica só no navegador (`sessionStorage`) e é apagada ao sair. Na Vercel a IA passa pelo AI Gateway (token OIDC do deploy, sem chave); `ANTHROPIC_API_KEY` válida usa a Anthropic direto; credenciais só no servidor; configuração em [DEPLOY.md](DEPLOY.md#8-assistente-com-ia-botão-no-canto-da-tela).

## Suporte e avaliações
- Chamados com número, histórico, anexos (bucket privado `ticket-attachments`, pasta `<usuário>/<chamado>/`) e status automáticos: resposta da equipe → *Aguardando resposta*; nova mensagem do aluno → *Aberto*.
- Avaliações entram como *Em análise* e só aparecem depois de aprovadas em **Admin → Avaliações**. O público lê pela função `list_public_reviews`, que não expõe dados internos.
