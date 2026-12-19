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
