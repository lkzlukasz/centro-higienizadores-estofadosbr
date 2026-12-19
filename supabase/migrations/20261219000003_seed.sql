-- Dados iniciais (catálogos e configurações). Tudo é editável no painel admin.

-- Recursos configuráveis por plano
insert into public.features (key, label, description, kind, sort_order) values
  ('module.dashboard',   'Dashboard',                 'Painel com indicadores do negócio',                    'module', 1),
  ('module.courses',     'Cursos',                    'Acesso à escola digital',                              'module', 2),
  ('module.mentorships', 'Mentorias',                 'Ver mentorias disponíveis',                            'module', 3),
  ('module.calculator',  'Calculadora de orçamentos', 'Criar e salvar orçamentos',                            'module', 4),
  ('module.finance',     'Gestão financeira',         'Lançar entradas e saídas',                             'module', 5),
  ('module.services',    'Serviços realizados',       'Registrar serviços',                                   'module', 6),
  ('module.products',    'Produtos e equipamentos',   'Vitrine de recomendações',                             'module', 7),
  ('module.reviews',     'Avaliações',                'Ver depoimentos',                                      'module', 8),
  ('module.support',     'Central de suporte',        'Abrir chamados',                                       'module', 9),
  ('feature.quote_pdf',            'Orçamento em PDF',          'Gerar PDF do orçamento',                     'feature', 20),
  ('feature.quote_whatsapp',       'Envio pelo WhatsApp',       'Compartilhar orçamento pelo WhatsApp',       'feature', 21),
  ('feature.finance_export',       'Exportar relatórios',       'Exportar relatórios financeiros (CSV)',      'feature', 22),
  ('feature.custom_period',        'Período personalizado',     'Filtro de datas personalizado nos relatórios','feature', 23),
  ('feature.mentorship_request',   'Solicitar mentoria',        'Solicitar e agendar mentorias',              'feature', 24),
  ('feature.review_submit',        'Enviar avaliação',          'Enviar depoimento sobre a plataforma',       'feature', 25),
  ('feature.support_attachments',  'Anexos no suporte',         'Anexar arquivos aos chamados',               'feature', 26),
  ('limit.quotes_per_month',          'Orçamentos por mês',        'Quantidade máxima de orçamentos no mês',  'limit', 40),
  ('limit.clients',                   'Clientes cadastrados',      'Quantidade máxima de clientes',           'limit', 41),
  ('limit.services_per_month',        'Serviços por mês',          'Quantidade máxima de serviços no mês',    'limit', 42),
  ('limit.finance_entries_per_month', 'Lançamentos por mês',       'Quantidade máxima de lançamentos no mês', 'limit', 43)
on conflict (key) do nothing;

-- Planos (sem preço definido: o administrador define no painel)
insert into public.plans (slug, name, description, is_free, is_default, price, billing_period, benefits, sort_order, highlight) values
  ('gratuito', 'Gratuito', 'Comece a organizar seu negócio sem custo.', true, true, null, null,
   array['Calculadora de orçamentos','Controle financeiro básico','Registro de serviços','Aulas de demonstração'], 1, false),
  ('profissional', 'Profissional', 'Acesso completo à escola e às ferramentas de gestão.', false, false, null, 'monthly',
   array['Curso completo','Ferramentas sem limites','Relatórios e exportação','Mentorias','Suporte com anexos'], 2, true)
on conflict (slug) do nothing;

-- Configuração PROPOSTA de recursos (a confirmar pelo administrador)
insert into public.plan_features (plan_id, feature_key, enabled, limit_value)
select p.id, f.key,
       case
         when p.slug = 'profissional' then true
         when f.key in ('feature.finance_export','feature.custom_period','feature.mentorship_request',
                        'feature.review_submit','feature.support_attachments') then false
         else true
       end,
       case
         when p.slug = 'profissional' then null
         when f.key = 'limit.quotes_per_month' then 10
         when f.key = 'limit.clients' then 30
         when f.key = 'limit.services_per_month' then 20
         when f.key = 'limit.finance_entries_per_month' then 60
         else null
       end
  from public.plans p cross join public.features f
on conflict do nothing;

-- Categorias financeiras
insert into public.finance_categories (key, kind, label, sort_order) values
  ('servico',             'income',  'Serviço realizado',     1),
  ('sinal',               'income',  'Sinal de cliente',      2),
  ('outros_recebimentos', 'income',  'Outros recebimentos',   3),
  ('produtos_quimicos',   'expense', 'Produtos químicos',    10),
  ('equipamentos',        'expense', 'Equipamentos',         11),
  ('combustivel',         'expense', 'Combustível',          12),
  ('manutencao',          'expense', 'Manutenção',           13),
  ('marketing',           'expense', 'Marketing',            14),
  ('funcionarios',        'expense', 'Funcionários',         15),
  ('despesas_gerais',     'expense', 'Despesas gerais',      16),
  ('outras_despesas',     'expense', 'Outras despesas',      17)
on conflict (key) do nothing;

-- Tipos de estofado
insert into public.upholstery_types (key, label, sort_order) values
  ('sofa', 'Sofá', 1), ('colchao', 'Colchão', 2), ('cadeira', 'Cadeiras', 3), ('poltrona', 'Poltronas', 4),
  ('carpete', 'Carpetes', 5), ('tapete', 'Tapetes', 6), ('adicional', 'Adicionais', 7), ('outro', 'Outros estofados', 8)
on conflict (key) do nothing;

-- Tabela de preços-base: valores de referência da Aula 3.6 da apostila (dez/2026).
insert into public.pricing_defaults (type_key, label, pricing_mode, base_price, cushion_price, notes, sort_order) values
  ('sofa',     'Sofá de 2 lugares',                   'unit', 140, 0, 'Apostila, Aula 3.6', 1),
  ('sofa',     'Sofá de 3 lugares',                   'unit', 190, 0, 'Apostila, Aula 3.6', 2),
  ('sofa',     'Sofá de 4 lugares',                   'unit', 240, 0, 'Apostila, Aula 3.6', 3),
  ('sofa',     'Sofá retrátil ou de canto (5 lugares)','unit', 265, 0, 'Apostila, Aula 3.6', 4),
  ('sofa',     'Sofá (preço por lugar)',              'seat',  53, 0, 'R$ 53 por lugar em sofás de 5+ lugares', 5),
  ('poltrona', 'Poltrona (avulsa)',                   'unit',  80, 0, 'Apostila, Aula 3.6', 10),
  ('colchao',  'Colchão de casal',                    'unit', 115, 0, 'Apostila, Aula 3.6', 20),
  ('colchao',  'Colchão de solteiro',                 'unit',  90, 0, 'Apostila, Aula 3.6', 21),
  ('cadeira',  'Cadeira estofada (em combo)',         'unit',  15, 0, 'Sem deslocamento, dentro de combo', 30),
  ('carpete',  'Carpete (por m²)',                    'm2',    10, 0, 'Referência de 20 m²', 40),
  ('tapete',   'Tapete (por m²)',                     'm2',    10, 0, 'Ajuste conforme o material', 45),
  ('adicional','Impermeabilização de sofá 3 lugares', 'unit', 105, 0, 'Adicional, produto de R$ 45', 50),
  ('adicional','Manchas pesadas ou antigas',          'unit',  25, 0, 'Meia hora extra', 51),
  ('adicional','Tecido delicado (duas etapas)',       'unit',  25, 0, 'Meia hora extra', 52),
  ('adicional','Urina de pet e odor forte',           'unit',  50, 0, 'Uma hora + enzimático (R$ 50 a 70)', 53),
  ('adicional','Chaise ou retrátil com muitas frestas','unit', 25, 0, 'Meia hora extra', 54),
  ('outro',    'Taxa mínima por visita',              'unit', 115, 0, 'Serviço de até 1,5 h', 60)
on conflict do nothing;

-- Categorias de produtos (vitrine)
insert into public.product_categories (name, slug, sort_order) values
  ('Produtos químicos', 'produtos-quimicos', 1),
  ('Flotadores', 'flotadores', 2),
  ('Sanitizantes', 'sanitizantes', 3),
  ('Extratoras', 'extratoras', 4),
  ('Aspiradores', 'aspiradores', 5),
  ('Pulverizadores', 'pulverizadores', 6),
  ('Escovas', 'escovas', 7),
  ('Acessórios', 'acessorios', 8),
  ('Kits profissionais', 'kits-profissionais', 9),
  ('Equipamentos de proteção', 'epi', 10)
on conflict (slug) do nothing;

-- Configurações gerais da plataforma
insert into public.app_settings (key, value, is_public) values
  ('branding', '{"name":"Centro Profissional de Formação de Higienizadores de Estofados","short_name":"Centro Profissional","seal":"Vivendo de Higienização","support_email":null,"whatsapp":null}', true),
  ('feature_flags', '{"signup_enabled":true,"mentorships_enabled":true,"products_enabled":true,"reviews_enabled":true}', true),
  ('payments', '{"provider":null,"checkout_enabled":false,"contact_message":"Para assinar o plano pago, fale com a nossa equipe pela Central de Suporte."}', true),
  ('product_disclaimer', '{"text":"Recomendações de produtos de terceiros. A plataforma não vende nem mantém estoque: a compra é feita diretamente na loja indicada. Alguns links podem ser de afiliado."}', true)
on conflict (key) do nothing;
