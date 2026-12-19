-- Conteúdo do curso gerado por scripts/build_course_seed.py a partir da apostila. Idempotente.
do $seed$
declare v_course uuid; v_mod uuid;
begin
  if exists (select 1 from public.courses where slug = 'higienizacao-de-estofados-e-gestao') then return; end if;
  insert into public.courses (slug, title, subtitle, description, cover_url, level, status, sort_order) values ('higienizacao-de-estofados-e-gestao', 'Profissional de higienização de estofados e gestão de negócios', $c$Do primeiro serviço à empresa organizada: técnica, preço, clientes, anúncios, atendimento e gestão.$c$, $c$Este curso leva você do zero ao primeiro cliente pagante e, depois, a uma operação organizada de higienização de estofados, com preço certo, agenda cheia e anúncios que geram conversas no WhatsApp. São sete módulos com aulas numeradas, exemplos em reais (R$), exercícios e um entregável que você produz para a sua própria empresa.$c$, '/images/modulo-1.jpg', 'Do iniciante ao gestor', 'published', 1) returning id into v_course;
  insert into public.plan_courses (plan_id, course_id) select id, v_course from public.plans where slug = 'profissional' on conflict do nothing;
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Comece aqui$c$, $c$Como o curso funciona, como estudar e o plano de 12 semanas.$c$, null, 0) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Boas-vindas: como este curso funciona$c$, $c$Este curso leva você do zero ao primeiro cliente pagante e, depois, a uma operação organizada de higienização de estofados, com preço certo, agenda cheia e anúncios que geram conversas no WhatsApp. $c$, $c$Este curso leva você do zero ao primeiro cliente pagante e, depois, a uma operação organizada de higienização de estofados, com preço certo, agenda cheia e anúncios que geram conversas no WhatsApp. 

São sete módulos. Os cinco primeiros formam o programa base (técnica, equipamentos, precificação, captação de clientes e tráfego pago). Os módulos 6 e 7 completam o ciclo da empresa: atendimento, agenda, pós-venda, finanças e crescimento. Cada módulo tem aulas numeradas, exemplos em reais (R$), exercícios e um entregável que você produz para a sua própria empresa.

## Grade do curso

|Módulo|O que você aprende|Entregável|
|---|---|---|
|1. Fundamentos da higienização|Tecidos, químicos, diluições, processo completo e segurança|Ficha técnica de tecidos e checklist de serviço|
|2. Equipamentos e investimento inicial|Kits em três níveis, fornecedores e cálculo do investimento|Planilha de investimento inicial|
|3. Precificação dos serviços|Custo real, lucro líquido, tabela de preços, deslocamento e promoções|Tabela de preços da sua cidade|
|4. Como conseguir clientes|Canais gratuitos, parcerias, ofertas e fechamento de orçamentos|Plano de captação dos primeiros 100 clientes|
|5. Tráfego pago e anúncios|Conta de anúncios, campanhas para WhatsApp, testes e escala|Primeira campanha publicada|
|6. Atendimento, agenda e pós-venda|Roteiro de atendimento, agenda, avaliação e recompra|Scripts e modelo de agenda|
|7. Administração e crescimento|Formalização, caixa, metas, equipe e expansão|Painel financeiro mensal|

Além dos módulos, a apostila traz no final os **Materiais de apoio** : checklists, modelos de orçamento, termo de ciência e contrato, planilha financeira, plano de 90 dias e glossário. [Os prompts para gerar imagens e vídeos ficam em um documento separado: Prompts do](https://claude.ai/artifact/2dRkGjiGNjStdd75jTBJEL) [curso: imagens e vídeo.](https://claude.ai/artifact/2dRkGjiGNjStdd75jTBJEL)

## Como estudar

- Leia uma aula por vez e faça o exercício antes de seguir para a próxima. 

- Pratique em estofados de teste: sofás antigos de familiares, cadeiras de brechó ou retalhos de tecido comprados em lojas de tecidos. 

- Registre cada prática com fotos de antes e depois, produto usado, diluição e tempo. Esse caderno vira seu portfólio e sua base de decisões. 

- Só atenda clientes pagantes depois de concluir os módulos 1 e 2 e de repetir o processo completo pelo menos três vezes em estofados de teste.

## Plano de estudo em 12 semanas

|Semanas|Foco|Meta ao final|
|---|---|---|
|1 a 2|Módulos 1 e 2|Equipamento básico comprado e 3 práticas completas registradas|
|3|Módulo 3|Tabela de preços pronta e testada em 5 cenários|
|4 a 5|Módulos 4 e 6|Perfis, WhatsApp Business e scripts prontos; primeiros orçamentos enviados|
|6 a 8|Módulo 5|Primeira campanha rodando com orçamento pequeno|
|9 a 12|Módulo 7|Empresa formalizada, controle financeiro e metas do trimestre|

## Avisos importantes

- Os valores em R$ são exemplos de cálculo com referência de dezembro de 2026. Preços de produtos, combustível e serviços variam por região: refaça as contas com os seus números. 

- O curso não promete faturamento. Resultado depende de execução, qualidade do serviço, região e investimento em divulgação. 

- Regras de MEI, vigilância sanitária e plataformas de anúncios mudam. Confirme nas fontes oficiais citadas em cada módulo antes de agir. 

- Teste sempre em área escondida do estofado antes de aplicar qualquer produto.$c$, 4, true, 0);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 1: Fundamentos da higienização$c$, $c$Quem domina tecido, produto e processo entrega resultado consistente e evita o maior custo do negócio: pagar por um estofado danificado. Este módulo ensina a técnica completa, do diagnóstico do tecido à vistoria final, com segurança.$c$, '/images/modulo-1.jpg', 1) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.1: O mercado de higienização$c$, $c$Higienização de estofados é o serviço de remover sujeira, manchas, ácaros e odores de sofás, colchões, cadeiras, poltronas e carpetes usando produtos específicos e extração por injeção de solução e sucção a vácuo. O serviço é feito na casa $c$, $c$Higienização de estofados é o serviço de remover sujeira, manchas, ácaros e odores de sofás, colchões, cadeiras, poltronas e carpetes usando produtos específicos e extração por injeção de solução e sucção a vácuo. O serviço é feito na casa ou na empresa do cliente, com equipamento portátil. 

#### **Quem contrata**

- Famílias: pós-mudança, bebês, pets, alergias respiratórias, manchas de uso. 

- Imobiliárias e proprietários: entrega e preparação de imóveis para locação ou venda. 

- Hospedagem por temporada: limpeza entre hóspedes e manutenção periódica. 

- Empresas: escritórios, clínicas, consultórios, salões e lojas de móveis. 

- Mercado automotivo: bancos e carpetes de carros, como serviço complementar. 

#### **Por que é um bom negócio e quais os desafios**

|Pontos fortes|Pontos de atenção|
|---|---|
|Investimento inicial baixo comparado a outros negócios de serviço|Trabalho físico: exige preparo e ergonomia|
|Serviço feito no local do cliente, sem ponto comercial|Risco de dano ao estofado se a técnica falhar|
|Recompra natural a cada 6 a 12 meses|Demanda varia com clima e época do ano|
|Margem alta quando o preço é calculado corretamente|Concorrência por preço baixo em canais como Marketplace|

#### **Fontes de receita**

1. Higienização residencial (sofás, colchões, poltronas, cadeiras, carpetes). 

2. Contratos recorrentes com imobiliárias, hospedagens e empresas. 

3. Serviços adicionais: impermeabilização, tratamento antiácaros, neutralização de odores. 

4. Higienização automotiva. 

5. Higienização pós-obra e pós-mudança. 

**Exercício 1.1: mapa de mercado.** Liste 10 concorrentes da sua cidade (Instagram, Google Maps, Marketplace). Para cada um, anote serviços, preços divulgados, quantidade e nota das avaliações e o diferencial que ele comunica. Ao final, escreva em duas linhas onde existe espaço para você se destacar.$c$, 3, true, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.2: Tipos de tecidos e estofados$c$, $c$O tecido define o produto, a temperatura da água, a quantidade de umidade e a forma de secar. Antes de qualquer serviço você precisa reconhecer o material e saber o que ele tolera. $c$, $c$O tecido define o produto, a temperatura da água, a quantidade de umidade e a forma de secar. Antes de qualquer serviço você precisa reconhecer o material e saber o que ele tolera. 

|Material|Como reconhecer|Risco principal|Cuidado-chave|
|---|---|---|---|
|Poliéster liso, sarja e tecidos|Trama regular, sem pelo, toque seco|Manchas de gordura e auréolas|Tolera água e detergentes|
|sintéticos planos|||neutros ou alcalinos fracos; teste de cor mesmo assim|
|Suede (camurça sintética)|Pelo curto e macio, muda de tom ao passar a mão|Marcas de esfregação e pelo deitado|Pouca água, escovar no sentido do pelo, sem atrito forte|
|Veludo|Pelo denso e brilho que muda com a luz|Marcas de pressão e desbotamento|Extração suave, sem esfregar; secar com pelo ajeitado|
|Chenille|Fios grossos e felpudos em relevo|Fios que puxam e soltam, sujeira entre os fios|Escova macia, extração lenta|
|Jacquard|Desenho tecido, trama complexa|Cores que migram|Teste de cor obrigatório|
|Microfibra|Fio muito fino, toque aveludado|Auréolas e manchas de água|Pouca água; usar água destilada no enxágue final ajuda a evitar auréolas|
|Linho, algodão e|Trama irregular,|Encolhimento,|Água fria ou morna,|
|fibras naturais|fibras absorventes|desbotamento, amarelamento|pouco volume, secagem rápida; avise o cliente do risco|
|Bouclé e texturizados|Fio em laço ou nó|Laços que soltam ou puxam|Escova macia, sem agitação forte|
|Couro legítimo|Poros irregulares, cheiro característico, toque quente|Ressecamento e manchas de tintura|Produto próprio para couro, pano úmido, hidratação ao final; nada de extração com muita água|
|Couro sintético (courino, PU, PVC)|Superfície uniforme, sem poros naturais|Descascamento, ressecamento por solvente|Detergente neutro diluído e pano; sem solventes|
|Seda, lã, viscose e tecidos laminados|Brilho intenso ou toque muito macio|Dano permanente com água e químicos comuns|Recuse ou encaminhe a um especialista em tecidos delicados|

**Por dentro do estofado.** O tecido cobre uma manta, uma espuma, uma estrutura de madeira ou metal e, em alguns modelos, molas. A espuma retém líquido por horas: água em excesso é a causa número um de odor de mofo, manchas que voltam e secagem lenta.$c$, 3, true, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.3: Como identificar cada tipo de tecido$c$, $c$Identifique o tecido em cinco passos, sempre numa área escondida (atrás do encosto, embaixo do assento, dobra lateral). $c$, $c$Identifique o tecido em cinco passos, sempre numa área escondida (atrás do encosto, embaixo do assento, dobra lateral). 

1. **Etiqueta de limpeza.** Procure embaixo das almofadas ou atrás do assento. Ela traz um código de uma letra (tabela abaixo). 

2. **Olhar e tocar.** Veja se há pelo, brilho, relevo e direção da trama. Passe a mão em dois sentidos e observe se a cor muda. 

3. **Teste da gota.** Pingue uma gota de água. Se a gota é absorvida em segundos, o tecido é absorvente (fibras naturais ou sem tratamento). Se fica em forma de gota, há impermeabilizante ou o material é sintético ou couro. 

4. **Teste de cor.** Umedeça um pano branco com a solução que vai usar, pressione 30 segundos e veja se tingiu. Se tingiu, a cor migra: limpe com baixa umidade ou recuse o serviço. 

5. **Teste do produto.** Aplique a solução numa área pequena, aguarde o tempo de ação, extraia e espere secar. Confira cor, toque e deformação antes de seguir. 

#### **Código da etiqueta**

|Código|Significado|O que fazer|
|---|---|---|
|W|Pode ser limpo com produtos à base de água|Extração e detergentes aquosos|
|S|Apenas solventes (limpeza a seco)|Produto à base de solvente em pano; sem extração com água|
|WS|Aceita água ou solvente|Escolha o método mais seguro para a mancha|
|X|Apenas aspiração e escovação|Não aplique líquidos; oriente o cliente|

Muitos estofados brasileiros não têm etiqueta. Nesse caso, a decisão vem dos passos 2 a 5. Na dúvida, escolha o método mais suave e comunique o risco ao cliente antes de começar. 

**Exercício 1.3: ficha de tecidos.** Monte uma tabela com 5 tecidos de casa (sofá, capa de almofada, cortina, roupa de cama, cadeira). Para cada um, anote aparência, teste da gota, teste de cor e o método que você escolheria. Fotografe tudo.$c$, 3, true, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.4: Equipamentos necessários$c$, $c$Cinco grupos de equipamento formam a base do trabalho. A compra, os modelos e os preços ficam no Módulo 2; aqui você aprende a função de cada um. $c$, $c$Cinco grupos de equipamento formam a base do trabalho. A compra, os modelos e os preços ficam no Módulo 2; aqui você aprende a função de cada um. 

|Equipamento|Função||Dica de|uso|
|---|---|---|---|---|
|Extratora (injeção e sucçã|o) Injeta solução e as suja|pira a água|Principa escolha sucção e tanque|l ferramenta; pela potência de pela capacidade do|
|Aspirador de pó (de preferência com filtro HEPA)|Remove sujeira se de molhar|ca antes|Aspirar sujeira n|bem reduz a lama de a extração|
|Pulverizador (borrifador)|Aplica pré-tratame solução limpadora uniforme|nto e de forma|Manten identific|ha um por produto, ado|
|Escovas macia, média e rotativa|Agitação mecânica soltar a sujeira|para|Escovas carpete resisten|ásperas só em s e tecidos tes|
|Panos de microfibra, lona, calços e EPIs|Acabamento, prot piso e segurança|eção do|Leve se uma lon|mpre panos extras e a maior que o sofá|
|ula 1.5: Produtos quím ada produto resolve um t esperdício. A escala de p calino. Quanto mais alcal Produto|icos e suas funções ipo de sujeira, e usar o H vai de 0 a 14: abaixo ino, mais forte para go Função|produto er de 7 é ácido, rdura e mai Onde usar|rado caus 7 é neutr s agressiv |a dano ou o e acima de 7 é o para fibras e core Cuidado|
|Detergente neutro (pH próximo de 7)|Limpeza geral leve|Tecidos de couro sint acabamen|licados, ético, to|Pouco poder contra gordura pesada|
|Detergente alcalino desengordurante|Remove gordura e sujeira pesada|Sintéticos resistente carpetes, de carro| s, bancos|Pode desbotar, endurecer fibras; exige enxágue|$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.5: Produtos químicos e suas funções$c$, $c$Cada produto resolve um tipo de sujeira, e usar o produto errado causa dano ou desperdício. A escala de pH vai de 0 a 14: abaixo de 7 é ácido, 7 é neutro e acima de 7 é alcalino. Quanto mais alcalino, mais forte para gordura e mais agressiv$c$, $c$Cada produto resolve um tipo de sujeira, e usar o produto errado causa dano ou desperdício. A escala de pH vai de 0 a 14: abaixo de 7 é ácido, 7 é neutro e acima de 7 é alcalino. Quanto mais alcalino, mais forte para gordura e mais agressivo para fibras e cores. 

|Produto|Função|Onde usar|Cuidado|
|---|---|---|---|
|Neutralizador ácido (pH baixo)|Neutraliza resíduos alcalinos e ajuda a evitar rigidez e amarelamento|Enxágue final em tecidos que receberam alcalino|Siga o rótulo; não misture com outros produtos|
|Enzimático|Quebra urina, vômito, leite, sangue e outros resíduos orgânicos|Manchas e odores de origem orgânica|Precisa de umidade e tempo; evite água muito quente|
|Removedor à base de solvente|Dissolve óleo, graxa, tinta, esmalte e cola|Manchas localizadas|Inflamável; aplique no pano, nunca despeje; não use em couro sintético|
|Oxidante (percarbonato ou peróxido de hidrogênio)|Manchas de vinho, café, chá e suco|Tecidos claros e firmes|Pode clarear; teste obrigatório|
|Neutralizador de odores|Atua sobre moléculas de odor|Cigarro, mofo e pets, depois de remover a fonte|Não cobre cheiro: elimine a causa primeiro|
|Sanitizante|Reduz|Etapa final em|Use só produto|
|(quaternário de amônio ou similar)|microrganismos na superfície|colchões, estofados de saúde e hospedagem|regularizado na Anvisa e respeite o tempo de contato do rótulo|
|Antiespumante|Evita espuma no tanque de recuperação|Dentro da extratora|Protege o motor de aspiração|
|Impermeabilizante|Cria barreira contra líquidos|Após secagem completa, em tecido compatível|Siga o rótulo; teste antes; não é garantia contra manchas|

#### **Regras de ouro dos produtos**

- Compre apenas produtos regularizados na Anvisa, com rótulo completo e FDS (ficha de dados de segurança) do fabricante. 

- Prefira o produto mais suave que resolve o problema. 

- Nunca prometa "eliminação total" de ácaros ou bactérias: descreva o que o produto faz conforme o rótulo.$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.6: Diluições e cuidados$c$, $c$A diluição indicada no rótulo é a regra: mais produto não limpa mais e deixa resíduo que atrai sujeira, endurece o tecido e gera espuma. A notação “1:N” costuma significar 1 parte de produto para N partes de água. Quando o rótulo usar outra$c$, $c$A diluição indicada no rótulo é a regra: mais produto não limpa mais e deixa resíduo que atrai sujeira, endurece o tecido e gera espuma. A notação “1:N” costuma significar 1 parte de produto para N partes de água. Quando o rótulo usar outra convenção, o rótulo vale. 

V_{produto} = \frac{V_{total}}{1 + N} 

**Exemplo.** O tanque da extratora tem 8 litros e o rótulo pede 1:20. Produto = 8.000 ml ÷ 21 ≈ 380 ml, completando com água até 8 litros. 

|Proporção|1 litro de solução|5 litros|10 litros|20 litros|
|---|---|---|---|---|
|1:10|91 ml|455 ml|909 ml|1.818 ml|
|1:20|48 ml|238 ml|476 ml|952 ml|
|1:30|32 ml|161 ml|323 ml|645 ml|
|1:50|20 ml|98 ml|196 ml|392 ml|

As proporções acima são só para praticar o cálculo. Use a do fabricante de cada produto. 

#### **Cuidados no preparo**

- Meça com copo graduado ou seringa dosadora; nunca “no olho”. 

- Coloque primeiro a água e depois o produto, para reduzir espuma e respingos. 

- Identifique cada frasco com nome do produto, diluição e data de preparo. 

- Nunca reaproveite embalagens de alimentos ou bebidas. 

- Nunca misture produtos diferentes no mesmo recipiente (veja a Aula 1.11). 

- Anote na ficha do serviço o produto, a diluição e o tempo de ação usados. 

**Exercício 1.6.** Calcule as quantidades para 3 diluições diferentes em tanques de 6, 8 e 12 litros e confira com uma colher dosadora de verdade.$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.7: Como evitar manchas e danos$c$, $c$A maioria dos danos vem de quatro erros: excesso de água, produto errado, falta de teste e secagem lenta. A tabela mostra os problemas mais comuns e como agir. $c$, $c$A maioria dos danos vem de quatro erros: excesso de água, produto errado, falta de teste e secagem lenta. A tabela mostra os problemas mais comuns e como agir. 

|Problema|Causa provável|Como evitar|Se acontecer|
|---|---|---|---|
|Desbotamento ou perda de cor|Produto alcalino ou oxidante em tinta instável|Teste de cor antes; produto mais suave|Registre com foto e comunique na hora|
|Encolhimento ou deformação|Água quente e excesso de água em fibra natural|Água fria ou morna, pouco volume, secagem rápida|Avise o cliente; não tente esticar o tecido|
|Auréola (anel de|Secagem irregular|Limpar o painel inteiro,|Reumedeça o painel|
|água)|com sujeira migrando para a borda|de costura a costura, e extrair bem|todo e extraia; seque com ventilador|
|Mancha que volta|Sujeira da espuma|Menos água, mais|Nova extração a|
|(retorno de mancha)|sobe ao secar|extração, secagem rápida|seco; neutralizador leve; oriente o cliente|
|Tecido áspero ou duro|Resíduo de produto sem enxágue|Enxágue com água limpa ou neutralizador ácido|Novo enxágue e extração|
|Cheiro de mofo|Estofado encharcado e secagem lenta|Nunca encharcar; ventilação e desumidificador|Nova extração, secagem forçada, neutralizador de odor|
|Transferência de cor|Corante instável|Perguntar ao cliente;|Tratamento|
|de roupas (jeans, bolsas)|em tecido claro|teste prévio|localizado e aviso de risco|
|Pelo deitado ou|Atrito ou escova|Escovar no sentido do|Escovação leve com|
|marcas em veludo e suede|dura|pelo, sem pressão|o tecido úmido e secagem alinhada|
|Couro ressecado ou|Solvente ou|Produto próprio para|Hidratação; avalie|
|manchado|alcalino forte|couro e hidratação|com especialista|

#### **Proteja-se antes de começar**

- Fotografe o estofado inteiro e cada defeito existente (rasgos, queimaduras, manchas antigas, desbotamento). 

- Explique manchas que podem não sair por completo: tinta, óleo antigo, queimaduras, desbotamento por sol e manchas de urina antigas. 

- Prometa melhora visível, nunca resultado “zero mancha”. 

- Peça ciência do cliente em um termo simples (modelo nos Materiais de apoio).$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.8: Processo completo de higienização de sofás$c$, $c$O processo tem 15 etapas e, para um sofá de 3 lugares, leva em média de 2h30 a 3h30 (estimativa: cronometre seus serviços para ter o seu tempo real). $c$, $c$O processo tem 15 etapas e, para um sofá de 3 lugares, leva em média de 2h30 a 3h30 (estimativa: cronometre seus serviços para ter o seu tempo real). 

1. **Chegada e vistoria (10 min).** Cumprimente, examine o estofado, identifique o tecido, fotografe defeitos e confirme preço, escopo e tempo de secagem. 

2. **Proteção do ambiente (5 min).** Forre o piso com lona, afaste o sofá da parede, retire almofadas e cubra tomadas e móveis próximos. 

3. **Aspiração a seco (10 a 15 min).** Aspire frestas, costuras, laterais, fundo e almofadas, com escova macia. 

4. **Testes (5 a 10 min).** Teste da gota, de cor e do produto em área escondida. 

5. **Pré-tratamento de manchas (10 a 20 min).** Trate as manchas com o produto adequado e deixe agir pelo tempo do rótulo, sem secar. 

6. **Aplicação da solução limpadora (5 min).** Pulverize de forma uniforme, em seções (braço, assento, encosto), sem encharcar. 

7. **Tempo de ação (5 a 10 min).** Mantenha a superfície úmida, nunca deixe secar. 

8. **Agitação mecânica (5 a 10 min).** Use escova macia ou média, no sentido do tecido, com pressão leve. 

9. **Extração com injeção (30 a 45 min).** Passadas lentas e sobrepostas, em linhas retas; observe a cor da água que retorna. 

10. **Enxágue ou neutralização (10 min).** Passe água limpa ou solução ácida leve (conforme o rótulo) e extraia. 

11. **Extração de secagem (10 min).** Passadas apenas de sucção, até sair o mínimo de água. 

12. **Tratamentos opcionais (10 min).** Neutralizador de odor, sanitizante, antiácaros ou impermeabilizante, nesta ordem e conforme os rótulos. 

13. **Acabamento (10 min).** Escove o tecido no sentido correto, ajuste almofadas e limpe pés, madeiras e rodapé; recolha a lona. 

14. **Secagem acelerada.** Ventilador, janelas abertas e almofadas em pé. A secagem completa leva em geral de 4 a 12 horas, conforme tecido, espuma e clima. 

15. **Vistoria final e orientações (10 min).** Mostre o resultado, tire fotos de depois, oriente o cliente a não sentar até secar, receba o pagamento e peça avaliação e indicação. 

**Regra das passadas.** Em cada seção, faça 1 passada com injeção e 2 ou 3 passadas só de sucção. Trabalhe de cima para baixo e do fundo para a frente, para não pisar nem molhar o que já foi limpo. 

![Secagem forçada com sopradores](/images/processo-sofa.jpg)

Exemplo de secagem forçada (passo 14): ventiladores apontados para o assento e o encosto, com a almofada aberta para o ar circular.$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.9: Colchões, cadeiras, poltronas e carpetes$c$, $c$Cada tipo de peça pede ajuste de umidade, ferramenta e tempo. A tabela resume as referências e os parágrafos abaixo explicam os detalhes. $c$, $c$Cada tipo de peça pede ajuste de umidade, ferramenta e tempo. A tabela resume as referências e os parágrafos abaixo explicam os detalhes. 

|Peça|Tempo médio (estimativa)|Ponto crítico|
|---|---|---|
|Colchão de casal|1h a 1h30|Secagem: a espuma retém água|
|Poltrona|30 a 50 min|Tecidos delicados e mecanismos|
|Cadeira estofada de jantar|10 a 15 min|Poucas costuras e secagem rápida|
|Cadeira de escritório|15 a 25 min|Não molhar mecanismos e rodízios|
|Carpete|5 a 10 min por m²|Cola, tingimento e secagem|

**Colchões.** Aspire os dois lados com bico de frestas (de preferência com filtro HEPA) e trate as manchas. Pulverize pouca solução, extraia com bastante sucção e termine com sanitizante ou tratamento antiácaros regularizado, se contratado. Colchões de espuma e látex retêm água: use o mínimo de líquido, ventile bem e oriente o cliente a só colocar lençol e protetor depois de seco por completo. Para urina, use enzimático, deixe agir pelo tempo do rótulo e extraia. 

**Cadeiras.** Nas de jantar, trate o assento com técnica de baixa umidade. Nas de escritório, proteja o mecanismo e os rodízios e evite molhar a base. Peças de plástico, madeira e metal recebem apenas pano úmido. 

**Poltronas.** Siga o processo de sofá em escala menor. Poltronas reclináveis com mecanismo elétrico exigem atenção: nunca molhe motores, fios e controles. Pergunte sempre se a peça é herança, pois tecidos antigos são mais frágeis. 

#### **Carpetes.**

- Aspire a seco com força e em duas direções; a sujeira seca é a maior parte do problema. 

- Faça pré-spray, agite com escova ou vassoura de carpete, extraia, enxágue e extraia novamente. 

- Em carpete colado ao piso, reduza muito a umidade: água em excesso solta a cola e faz a mancha subir. 

- Use calços de plástico ou madeira sob os pés dos móveis para evitar ferrugem e marcas durante a secagem. 

- Penteie o pelo no final e ventile o ambiente. 

- Tapetes finos, antigos ou de fibras naturais (sisal, juta, seda) exigem avaliação à parte: recuse ou encaminhe a um especialista.$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.10: Extração, enxágue e finalização$c$, $c$A extração decide a qualidade do serviço: quem extrai bem seca rápido, evita auréolas e entrega o estofado macio. A extratora injeta solução limpa e aspira a água suja por um bico ligado a um tubo de vácuo. $c$, $c$A extração decide a qualidade do serviço: quem extrai bem seca rápido, evita auréolas e entrega o estofado macio. A extratora injeta solução limpa e aspira a água suja por um bico ligado a um tubo de vácuo. 

#### **Técnica de extração**

- Mantenha o bico em contato com o tecido e puxe de forma lenta e contínua, em linha reta. 

- Sobreponha cada passada em cerca de metade da largura do bico. 

- Aperte o gatilho de injeção apenas na passada de ida; a volta é só sucção. 

- Água de referência: morna, entre 40 °C e 60 °C em sintéticos; mais fria em suede, veludo e fibras naturais. Siga o manual da extratora e o rótulo do produto. 

- Pare quando a água que sai do bico estiver clara e o tecido só estiver levemente úmido. 

#### **Enxágue**

- Passe água limpa (ou a solução neutralizadora indicada no rótulo) e extraia. 

- Teste com fita de pH: o ideal é a água de retorno próxima do neutro. Se estiver muito alcalina, repita o enxágue. 

- Troque a água do tanque limpo sempre que ela ficar turva. 

#### **Finalização**

- Escove o tecido no sentido correto e ajeite costuras e almofadas. 

- Aplique, se contratado, neutralizador de odor, sanitizante ou impermeabilizante após a extração final e conforme o tempo de cura do rótulo. 

- Acelere a secagem com ventilador, janelas abertas ou desumidificador. 

- Limpe tanques, mangueiras e bicos ao fim do dia e deixe os tanques abertos para secar.$c$, 3, false, 9);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 1.11: Segurança no trabalho$c$, $c$Sua saúde e a do cliente vêm antes de qualquer serviço: um acidente com químicos, eletricidade ou coluna pode parar o seu negócio. Estas regras valem para todos os serviços. $c$, $c$Sua saúde e a do cliente vêm antes de qualquer serviço: um acidente com químicos, eletricidade ou coluna pode parar o seu negócio. Estas regras valem para todos os serviços. 

#### **Equipamentos de proteção (EPIs)**

|EPI|Para que serve|Quando usar|
|---|---|---|
|Luvas nitrílicas|Protegem a pele de químicos|Em todo preparo e aplicação|
|Óculos de proteção|Protegem de respingos|Ao diluir, pulverizar e usar ácidos ou alcalinos|
|Máscara PFF2|Protege de poeira ao aspirar|Aspiração de estofados e colchões empoeirados|
|Respirador com filtro para vapores orgânicos|Protege de vapores de solventes|Uso de solventes em ambientes fechados|
|Calçado fechado e antiderrapante|Evita quedas em piso molhado|Sempre|
|Avental impermeável e joelheiras|Protegem roupa e articulações|Serviços longos e carpetes|

#### **Eletricidade**

- Confirme a tensão do equipamento (127 V ou 220 V) e da tomada antes de ligar. 

- Use extensão com cabo de bitola compatível com a potência; para extratoras de 1.600 W em 127 V, a bitola de 2,5 mm² costuma ser o mínimo. Confira no manual. 

- Mantenha cabos e tomadas longe da água e nunca puxe o equipamento pelo cabo. 

- Prefira circuitos com DR (dispositivo diferencial residual) e verifique o estado dos cabos antes de cada serviço. 

#### **Nunca misture estes produtos**

|Mistura|Resultado perigoso|
|---|---|
|Água sanitária e vinagre ou outros ácidos|Libera gás cloro, tóxico|
|Água sanitária e amônia|Forma cloraminas, tóxicas|
|Água sanitária e álcool ou acetona|Forma compostos tóxicos|
|Peróxido de hidrogênio e vinagre|Forma ácido peracético, corrosivo|
|Alcalino forte e ácido forte|Reação com calor e respingos|

Não use água sanitária em estofados: ela danifica fibras e cores. 

#### **Armazenamento, ergonomia e primeiros socorros**

- Guarde produtos em local fresco, trancado e fora do alcance de crianças e animais, em frascos originais ou bem identificados. 

- Mantenha as FDS (fichas de dados de segurança) dos produtos acessíveis. 

- Levante equipamentos com as pernas, não com a coluna; use carrinho de transporte; alterne posições e faça pausas. 

- Olhos: lave com água corrente por 15 minutos. Pele: lave com água e sabão. Ingestão: não provoque vômito; ligue para o Disque-Intoxicação (0800 722 6001) e leve o rótulo. 

- Emergência: SAMU 192 e Bombeiros 193. 

- Considere um seguro de responsabilidade civil para cobrir danos a bens de clientes.$c$, 3, false, 10);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios finais e autoavaliação do Módulo 1$c$, $c$Exercícios práticos$c$, $c$#### **Exercícios práticos**

Faça o mapa de mercado da sua cidade (Aula 1.1). 

Monte a ficha de 5 tecidos com testes (Aula 1.3). 

- Calcule 3 diluições em tanques diferentes (Aula 1.6). 

- Faça uma higienização completa em um sofá de teste, com fotos, tempo cronometrado, produtos e custo anotados (Aula 1.8). 

- Preencha um termo de ciência fictício para um cliente imaginário, listando defeitos pré-existentes (Aula 1.7). 

#### **Autoavaliação** (se errar mais de uma, releia a aula indicada)

1. O que significa o código X na etiqueta? Resposta: limpar só com aspiração e escovação, sem líquidos (Aula 1.3). 

2. Como preparar 5 litros de solução 1:20? Resposta: cerca de 238 ml de produto completados com água até 5 litros (Aula 1.6). 

3. Por que a mancha pode voltar depois de secar? Resposta: a sujeira da espuma sobe com a umidade; evita-se com menos água, mais extração e secagem rápida (Aula 1.7). 

4. Qual é a regra das passadas? Resposta: 1 com injeção e 2 ou 3 só de sucção (Aula 1.8). 

5. Cite uma mistura perigosa. Resposta: água sanitária com vinagre libera gás cloro (Aula 1.11).$c$, 3, false, 11);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 2: Equipamentos e investimento inicial$c$, $c$É possível começar com cerca de R$ 1.100 a R$ 2.500 em equipamento e produtos, e crescer a cada etapa com o dinheiro que o próprio negócio gera. Este módulo mostra o que comprar primeiro, como escolher cada item e como calcular o investimento total antes de gastar. 

Os preços em R$ são estimativas de planejamento. Os modelos de extratora têm faixas observadas em lojas online brasileiras em 2026 (fontes ao final); o restante é estimativa. Peça sempre 3 orçamentos antes de comprar.$c$, '/images/modulo-2.jpg', 2) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.1: Como começar com pouco dinheiro$c$, $c$Comece com o kit mínimo que entrega um serviço bem feito e use a receita dos primeiros clientes para subir de nível. Comprar equipamento profissional antes do primeiro cliente é o erro mais comum de quem está começando. $c$, $c$Comece com o kit mínimo que entrega um serviço bem feito e use a receita dos primeiros clientes para subir de nível. Comprar equipamento profissional antes do primeiro cliente é o erro mais comum de quem está começando. 

- **Comece pelo kit iniciante** (Aula 2.6) e defina um gatilho de upgrade, por exemplo: ao completar 20 serviços pagos, compre a extratora de tanque maior. 

- **Parcele sem juros.** Lojas online brasileiras oferecem extratoras em 10 a 12 parcelas sem juros, o que mantém o caixa livre para produtos e divulgação. 

- **Reaproveite o que já tem:** aspirador de pó, balde, panos, extensão e escovas domésticas servem no início. 

- **Compre usado só com teste.** Peça para ligar, injetar e aspirar na hora; verifique mangueiras, vedação do tanque e estado do motor. 

- **Compre produtos em pequenas quantidades** até saber o consumo real por serviço, e depois migre para embalagens maiores, que saem mais baratas por litro. 

- **Separe uma reserva** para dois meses de despesas fixas e para o primeiro mês de divulgação. 

**Limite do kit iniciante.** Extratoras portáteis de entrada têm tanque pequeno e sucção menor: o serviço fica mais lento e a secagem, mais demorada. Para sofás grandes, colchões e carpetes, o ideal é migrar para uma extratora de 16 a 30 litros.$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.2: Quais equipamentos comprar primeiro$c$, $c$Compre na ordem em que cada item muda o resultado do serviço. A ordem abaixo prioriza qualidade da limpeza e segurança. $c$, $c$Compre na ordem em que cada item muda o resultado do serviço. A ordem abaixo prioriza qualidade da limpeza e segurança. 

1. **Extratora.** É o equipamento que define a qualidade do serviço. 

2. **Aspirador de pó.** Remove a sujeira seca antes de molhar; de preferência com filtro HEPA. 

3. **Produtos básicos:** detergente neutro, desengordurante alcalino, enzimático, neutralizador de odor e removedor de manchas. 

4. **EPIs:** luvas nitrílicas, óculos, máscara PFF2 e calçado antiderrapante. 

5. **Pulverizadores e escovas** para pré-tratamento e agitação. 

6. **Panos de microfibra, lona, copo dosador e fita de pH.** 

7. **Ventilador ou turbo de secagem,** que reduz o tempo de espera e o risco de mofo. 

8. **Transporte organizado:** caixas com tampa, carrinho e extensão de bitola adequada.$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.3: Extratoras, aspiradores e borrifadores$c$, $c$Ao escolher uma extratora, compare cinco critérios: potência de sucção (vácuo), capacidade dos tanques, qualidade do bico e das mangueiras, assistência técnica com peças e a tensão do equipamento (127 V ou 220 V). A maioria dos modelos de e$c$, $c$Ao escolher uma extratora, compare cinco critérios: potência de sucção (vácuo), capacidade dos tanques, qualidade do bico e das mangueiras, assistência técnica com peças e a tensão do equipamento (127 V ou 220 V). A maioria dos modelos de entrada e intermediários não aquece a água: encha o tanque com água morna. 

#### **Extratoras: faixas observadas em lojas online brasileiras em 2026**

|Modelo|Perfil|Faixa de preço observada (R$)|Para quem serve|
|---|---|---|---|
|Vonder ELV 1500|Entrada|460 a 580|Cadeiras, poltronas,|
|(portátil)|||manchas e carros|
|Wap Spot Cleaner W3|Entrada|540 a 800|Manchas e peças|
|(portátil, tanque de 1,1 L)|||pequenas|
|Worker 25 L, 1.400 W, tanque inox|Intermediário|920 a 980|Primeiros sofás e colchões|
|Kärcher Puzzi 4/16 Classic (16 L, 1.600 W, 170 mbar)|Intermediário|1.295 a 1.680|Sofás, colchões e carpetes pequenos|
|Kärcher Puzzi 4/20 Classic (20 L, 1.700 W)|Intermediário|1.500 a 1.750|Rotina de serviços diários|
|Kärcher Puzzi 4/30 Classic (30 L, 1.700 W)|Intermediário superior|1.660 a 1.860 (algumas lojas, até 2.279)|Carpetes e serviços longos|
|IPC EA135 (35 L)|Profissional|3.700 a 5.280|Alta demanda e contratos comerciais|

Preços variam entre lojas, parcelamento e promoções. Confira garantia, assistência técnica na sua região e disponibilidade de peças (anéis de vedação, mangueiras e bicos). 

**Aspiradores.** Escolha um aspirador de pó (ou de pó e água) com bocal de frestas e, de preferência, filtro HEPA. Estimativa de referência: R$ 300 a R$ 900 para modelos de uso intenso. Mantenha-o separado da extratora: um serve ao seco, o outro ao molhado. 

#### **Borrifadores (pulverizadores).**

- Tenha um por produto, identificado com nome e diluição. 

- Prefira pulverizadores de pressão acumulada de 1 a 2 litros para solução de prétratamento (estimativa de R$ 20 a R$ 60 cada). 

- Teste a névoa: ela deve ser fina e uniforme, sem escorrer em fios. 

- Lave os bicos ao fim do dia para evitar entupimento.$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.4: Produtos essenciais$c$, $c$Trabalhe com poucos produtos bem escolhidos e aprenda o rendimento de cada um. A tabela mostra o kit mínimo, com faixas de preço estimadas. $c$, $c$Trabalhe com poucos produtos bem escolhidos e aprenda o rendimento de cada um. A tabela mostra o kit mínimo, com faixas de preço estimadas. 

|Produto|Função|Embalagem|Preço|
|---|---|---|---|
|||típica|estimado (R$)|
|Detergente neutro|Limpeza geral e tecidos delicados|Galão de 5 L|70 a 160|

|Produto|Função|Embalagem típica|Preço estimado (R$)|
|---|---|---|---|
|Desengordurante alcalino|Gordura e sujeira pesada em sintéticos|Galão de 5 L|80 a 180|
|Enzimático|Urina, vômito, leite e sangue|1 a 5 L|60 a 200|
|Neutralizador de odor|Pet, cigarro e mofo|1 a 5 L|50 a 150|
|Removedor de manchas (solvente)|Óleo, tinta e cola|500 ml a 1 L|40 a 120|
|Neutralizador ácido|Enxágue final e controle de resíduo|1 a 5 L|40 a 120|
|Antiespumante|Protege o motor da extratora|500 ml|20 a 60|
|Sanitizante regularizado na Anvisa|Etapa final em colchões e hospedagem|1 a 5 L|50 a 150|

**Exemplo de rendimento.** Um galão de 5 litros de detergente a 1:20 rende 105 litros de solução (5 L × 21). Com 4 litros de solução por sofá de 3 lugares, o galão atende cerca de 26 sofás. Se o galão custa R$ 130, a parte do detergente fica em cerca de R$ 5 por sofá. 

Seus produtos devem ser regularizados na Anvisa e vir com rótulo completo e FDS. Teste um produto novo em estofados de teste antes de usá-lo no cliente.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.5: Equipamentos profissionais$c$, $c$Upgrade se justifica quando a demanda ou o tipo de serviço exige mais produtividade. Sinais de que é hora de subir de nível: agenda cheia por 3 semanas, contratos com imobiliárias ou hospedagens, serviços de carpete e colchão em volume ou r$c$, $c$Upgrade se justifica quando a demanda ou o tipo de serviço exige mais produtividade. Sinais de que é hora de subir de nível: agenda cheia por 3 semanas, contratos com imobiliárias ou hospedagens, serviços de carpete e colchão em volume ou reclamações de secagem lenta. 

- **Extratora profissional de maior capacidade (35 L ou mais) ou com aquecimento:** mais produtividade e secagem mais rápida. 

- **Ventiladores de secagem (turbos ou air movers):** dois ou três ao redor do estofado, como na foto da Aula 1.8, reduzem muito o tempo de secagem. 

- **Escova rotativa e ferramentas de carpete:** ganho de tempo em áreas grandes. 

- **Segunda extratora portátil:** reserva para falhas e para manchas durante o serviço principal. 

- **Medidor de umidade:** ajuda a saber quando o estofado está seco. 

- **Veículo organizado:** prateleiras, caixas fixas e gerador ou ponto de energia confiável.$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.6: Como calcular o investimento inicial$c$, $c$O investimento inicial é a soma de equipamentos, produtos, EPIs, formalização, divulgação de lançamento e reserva de caixa. $c$, $c$O investimento inicial é a soma de equipamentos, produtos, EPIs, formalização, divulgação de lançamento e reserva de caixa. 

Investimento = Equipamentos + Produtos + EPIs + Formalização + Lançamento + Reserva 

**Três kits de referência** (estimativas de planejamento) 

|Item|Kit iniciante (R$)|Kit intermediário (R$)|Kit avançado (R$)|
|---|---|---|---|
|Extratora|500 a 800|1.300 a 1.900|3.500 a 5.500|
|Aspirador|0 a 400|400 a 900|800 a 2.000|
|Pulverizadores, escovas e ferramentas|110 a 220|150 a 300|400 a 900|
|Panos, lona e calços|100 a 200|150 a 300|Incluso em ferramentas|
|Produtos|250 a 500|500 a 900|900 a 1.800|
|EPIs|80 a 150|150 a 300|500 a 1.000 (com organização e transporte)|
|Ventiladores de secagem|Não incluso|250 a 600|600 a 1.800|
|Apoio (extensão, carrinho, fita de pH, medidores)|100 a 200|200 a 400|500 a 800 (segunda extratora)|
|**Total estimado**|**1.140 a** **2.470**|**3.100 a 5.600**|**7.200 a 13.800**|

#### **Exemplo de cálculo com o kit intermediário** (ponto médio de R$ 4.350)

|Componente|Valor (R$)|
|---|---|
|Equipamentos, produtos e EPIs (kit intermediário,|4.350|
|ponto médio)||
|Formalização como MEI (abertura gratuita)|0|
|Lançamento: cartões, panfletos e primeira|600|
|campanha||
|Reserva de caixa para 2 meses|1.000|
|**Investimento total**|**5.950**|

No Módulo 3 você calcula o lucro por serviço e descobre em quantos serviços esse investimento se paga.$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 2.7: Como escolher fornecedores$c$, $c$Bom fornecedor entrega produto regularizado, tira dúvidas técnicas e cumpre prazo. Compare pelo menos três antes de fechar. $c$, $c$Bom fornecedor entrega produto regularizado, tira dúvidas técnicas e cumpre prazo. Compare pelo menos três antes de fechar. 

|Critério|O que verificar|
|---|---|
|Regularização|CNPJ ativo, produtos com registro ou notificação na Anvisa, rótulo completo e FDS disponível|
|Preço por litro rendido|Compare pelo custo da solução diluída, não pelo preço do galão|
|Suporte técnico|Orientação de uso, diluição e teste de tecidos; treinamento|
|Assistência e peças|Oficina autorizada, prazo de conserto e reposição de vedações e mangueiras|
|Entrega e frete|Prazo, custo e política de troca|
|Nota fiscal|Emissão obrigatória em toda compra|
|Reputação|Avaliações recentes, tempo de mercado e referências de outros higienizadores|

Alertas: preço muito abaixo do mercado, produto sem rótulo ou sem registro, recusa em emitir nota fiscal e promessas de “resultado garantido em qualquer tecido”.$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 2$c$, $c$- Monte a planilha de investimento inicial com os três kits e escolha o seu nível de partida. $c$, $c$- Monte a planilha de investimento inicial com os três kits e escolha o seu nível de partida. 

- Peça 3 orçamentos de extratora (2 lojas online e 1 loja física) e compare preço, garantia e assistência. 

Calcule o custo de produto por sofá para dois dos seus produtos, usando a diluição do rótulo. 

Defina o gatilho de upgrade do seu negócio (por exemplo, 20 serviços pagos). 

#### **Autoavaliação**

1. Qual é a ordem de prioridade dos três primeiros itens a comprar? Resposta: extratora, aspirador e produtos básicos. 

2. Quantos litros de solução rende um galão de 5 L a 1:20? Resposta: 105 litros. 

3. Por que comparar fornecedores pelo preço por litro rendido? Resposta: porque o preço do galão não considera a diluição. 

**Fontes consultadas (preços de dezembro de 2026, sujeitos a variação):** [Magazine Luiza:](https://www.magazineluiza.com.br/busca/extratora+puzzi/) [extratoras Puzzi,](https://www.magazineluiza.com.br/busca/extratora+puzzi/) [Magazine Luiza: extratoras profissionais,](https://www.magazineluiza.com.br/busca/extratora+pro+lite/) [Loja do Mecânico: Puzzi 4/16](https://www.lojadomecanico.com.br/produto/618967/22/247/lavadora-de-estofados-profissional-puzzi-416-classic-170-mbar-1600w-220v-karcher-11002700) [Classic.](https://www.lojadomecanico.com.br/produto/618967/22/247/lavadora-de-estofados-profissional-puzzi-416-classic-170-mbar-1600w-220v-karcher-11002700)$c$, 3, false, 7);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 3: Precificação dos serviços$c$, $c$O preço certo cobre o seu tempo, os produtos, o deslocamento e as taxas, e ainda deixa lucro líquido. No exemplo deste módulo, um sofá de 3 lugares sai por R$ 190 com 16% de lucro depois de pagar a sua retirada de R$ 4.000 por mês. 

Todos os valores são exemplos de cálculo com premissas declaradas em cada aula (tarifa de energia, combustível, horas de trabalho). Refaça as contas com os seus números. As referências de mercado são de reportagens e sites de 2026 (fontes ao final).$c$, '/images/modulo-3.jpg', 3) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.1: Como o preço é formado$c$, $c$O preço de um serviço é o custo direto dividido pela parte do preço que sobra depois das taxas e da margem de lucro. A sequência é sempre a mesma. $c$, $c$O preço de um serviço é o custo direto dividido pela parte do preço que sobra depois das taxas e da margem de lucro. A sequência é sempre a mesma. 

1. Calcule os **custos fixos** mensais e defina a sua **retirada** (o quanto você quer ganhar por mês). 

2. Divida os dois pelas horas que você realmente passa com clientes e no deslocamento: é o **valor da hora** . 

3. Some os **custos variáveis** por hora (produtos, água, energia e desgaste do equipamento). 

4. Some o **deslocamento** (combustível, desgaste do carro e tempo). 

5. Divida o custo direto por (1 menos margem de lucro menos taxas de pagamento). 

Lucro líquido é o que sobra para a empresa depois de pagar todos os custos, incluindo a sua retirada. Se o seu tempo não está dentro do custo, o preço está errado.$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.2: Custos fixos e valor da hora$c$, $c$Custos fixos são os que existem mesmo sem nenhum cliente no mês. Some todos e divida pelas suas horas de trabalho com clientes. $c$, $c$Custos fixos são os que existem mesmo sem nenhum cliente no mês. Some todos e divida pelas suas horas de trabalho com clientes. 

|Custo fixo mensal|Valor (R$)|
|---|---|
|DAS-MEI de prestação de serviços (R$ 86,05 em|86|
|2026, arredondado)||
|Telefone e internet|100|
|Anúncios e divulgação recorrente|300|
|Contador, seguro de responsabilidade civil e imprevistos|114|
|**Total de custos fixos**|**600**|

#### **Premissas do exemplo**

- Retirada desejada: R$ 4.000 por mês. 

- Horas ocupadas com clientes (serviço e deslocamento): 140 por mês, ou 35 horas por semana. O restante da semana vai para orçamentos, redes sociais, compras e manutenção. 

Valor\ da\ hora = \frac{Retirada + Custos\ fixos}{Horas\ ocupadas} = \frac{4.000 + 600}{140} \approx 32{,}86 

O valor da hora do exemplo é de R$ 32,86. Ele já inclui o seu salário e os custos fixos.$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.3: Custos variáveis: produtos, energia e equipamento$c$, $c$Custos variáveis aumentam a cada hora de serviço. Use médias e atualize conforme o seu consumo real, medido nas práticas do Módulo 1. $c$, $c$Custos variáveis aumentam a cada hora de serviço. Use médias e atualize conforme o seu consumo real, medido nas práticas do Módulo 1. 

|Custo variável por hora de|Valor|Como calcular|
|---|---|---|
|serviço|(R$)||
|Produtos|4,00|Consumo médio de solução e produtos de manchas (Aula 2.4: detergente em torno de R$ 5 por sofá de 3 lugares, mais os demais)|
|Água e energia|1,70|Extratora de 1.700 W a R$ 0,90 por kWh = R$ 1,53, mais R$ 0,17 de água|
|Reserva de equipamento|2,00|Desgaste e manutenção: vedações, mangueiras e filtros|
|**Total por hora**|**7,70**||

Custo-hora de serviço = valor da hora (R$ 32,86) + custos variáveis (R$ 7,70) = **R$ 40,56 por hora de trabalho no cliente** .$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.4: Deslocamento e combustível$c$, $c$O deslocamento tem dois custos: o carro (combustível e desgaste) e o seu tempo parado no trânsito. Ambos entram no preço. $c$, $c$O deslocamento tem dois custos: o carro (combustível e desgaste) e o seu tempo parado no trânsito. Ambos entram no preço. 

- **Carro:** exemplo com gasolina a R$ 6,50 por litro e consumo de 10 km por litro: R$ 0,65 por km. Some R$ 0,35 por km de pneus, óleo e manutenção. Total: R$ 1,00 por km rodado. 

- **Tempo:** no trânsito urbano a 30 km/h, cada km leva 2 minutos. O custo do tempo é R$ 32,86 ÷ 30 ≈ R$ 1,10 por km. 

- **Custo total do km rodado:** cerca de R$ 2,10. 

**Visita padrão do exemplo:** 15 km rodados (ida e volta) em 30 minutos. Custo embutido em cada serviço: R$ 15,00 de carro mais R$ 16,43 de tempo, ou **R$ 31,43** . Atualize o preço do combustível e o consumo do seu carro.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.5: Lucro líquido e a fórmula do preço$c$, $c$O preço é o custo direto dividido por um fator que reserva a margem de lucro e as taxas de pagamento. $c$, $c$O preço é o custo direto dividido por um fator que reserva a margem de lucro e as taxas de pagamento. 

Preço = \frac{Custo\ direto}{1 - Margem - Taxas} 

O exemplo usa margem de lucro líquido de 15% e taxas médias de 3% (cartão e maquininha; Pix costuma sair mais barato). O divisor é 1 − 0,15 − 0,03 = 0,82. 

#### **Exemplo completo: sofá de 3 lugares (3 horas de serviço)**

|Componente|Cálculo|Valor (R$)|
|---|---|---|
|Sua mão de obra e custos fixos|3 h × 32,86|98,58|
|Produtos|3 h × 4,00|12,00|
|Água e energia|3 h × 1,70|5,10|
|Reserva de equipamento|3 h × 2,00|6,00|
|Deslocamento (15 km)|15,00 + 0,5 h × 32,86|31,43|
|**Custo direto**||**153,11**|
|Preço calculado|153,11 ÷ 0,82|186,72|
|**Preço de tabela**(arredondado para cima, múltiplo de R$ 5)||**190,00**|
|Taxas de pagamento (3%)|190 × 0,03|5,70|
|**Lucro líquido**|190,00 − 5,70 − 153,11|**31,19 (16,4%)**|

No preço de R$ 190 você já recebeu o seu valor da hora. O lucro líquido de R$ 31,19 é a sobra da empresa, que paga o crescimento do negócio. 

**Exercício 3.5.** Refaça a tabela acima com a sua retirada, as suas horas e o seu custo de combustível. Anote o preço calculado do sofá de 3 lugares.$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.6: Tabela de preços$c$, $c$Aplique a fórmula a cada serviço. O custo direto é horas × R$ 40,56, mais R$ 31,43 de deslocamento quando o serviço é feito em visita avulsa. $c$, $c$Aplique a fórmula a cada serviço. O custo direto é horas × R$ 40,56, mais R$ 31,43 de deslocamento quando o serviço é feito em visita avulsa. 

|Serviço|Horas|Custo|Preço|Preço de|
|---|---|---|---|---|
|||direto (R$)|calculado (R$)|tabela (R$)|
|Sofá de 2 lugares|2,0|112,55|137,26|140|
|Sofá de 3 lugares|3,0|153,11|186,72|190|

|Serviço|Horas|Custo direto (R$)|Preço calculado (R$)|Preço de tabela (R$)|
|---|---|---|---|---|
|Sofá de 4 lugares|4,0|193,67|236,18|240|
|Sofá retrátil ou de canto (5 lugares)|4,5|213,95|260,91|265|
|Poltrona (avulsa)|0,75|61,85|75,43|80|
|Colchão de casal|1,5|92,27|112,52|115|
|Colchão de solteiro|1,0|71,99|87,79|90|
|Cadeira estofada (dentro de combo, sem deslocamento)|0,25|10,14|12,37|15|
|Carpete por m² (referência de 20 m²)|0,15|7,66|9,34|10 por m²|
|Impermeabilização de sofá de 3 lugares (adicional, produto de R$ 45)|1,0|85,56|104,34|105|
|Taxa mínima por visita (serviço de 1,5 h)|1,5|92,27|112,52|115|

**Como cobrar por tamanho e por lugares.** Cobre por peça e por lugares, não por hora: o cliente compara preço de serviço, não o seu relógio. O preço por lugar cai conforme o sofá cresce porque o deslocamento e a preparação são divididos: R$ 70 por lugar no sofá de 2, R$ 63 no de 3, R$ 60 no de 4 e R$ 53 no de 5. 

**Adicionais por complexidade.** Cada hora extra de trabalho custa R$ 40,56 ÷ 0,82 ≈ R$ 50. Use esse valor para tabelar: 

- Manchas pesadas ou antigas (meia hora): R$ 25. 

- Tecido delicado, com extração em duas etapas (meia hora): R$ 25. 

- Urina de pet e odor forte (uma hora, mais enzimático): R$ 50 a R$ 70. 

- Chaise ou retrátil com muitas frestas (meia hora): R$ 25. 

**Referências de mercado em 2026** (para comparar com o seu cálculo, nunca para copiar) 

|Referência|Sofá de 2 lugares|Sofá de 3 lugares|Outros|
|---|---|---|---|
|Revista Oeste (abr. 2026)|R$ 120 a R$ 250|R$ 150 a R$ 350|Retrátil ou maior: R$ 200 a R$ 500; antiácaros: adicional de R$ 50 a R$ 150|
|GetNinjas|R$ 179|R$ 209|4 lugares: R$ 239;|
|(lavagem a seco)|||impermeabilização de 3 lugares: R$ 309|
|DecorFácil|R$ 170 a R$ 250 (2 ou 3 lugares)|||
|Catraca Livre|||Impermeabilização de 3 lugares:|
|(2026)|||R$ 180 a R$ 400|

O sofá de 3 lugares a R$ 190 do exemplo está dentro dessas faixas. Se o seu mercado paga mais, o preço de tabela pode subir: a fórmula é o seu piso, não o teto.$c$, 4, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.7: Como cobrar deslocamento$c$, $c$Inclua um raio de atendimento no preço e cobre à parte o que passar dele. No exemplo, o raio incluso é de 15 km rodados (cerca de 7 km de ida). $c$, $c$Inclua um raio de atendimento no preço e cobre à parte o que passar dele. No exemplo, o raio incluso é de 15 km rodados (cerca de 7 km de ida). 

- **Custo do km rodado:** R$ 1,00 de carro mais R$ 1,10 de tempo, ou cerca de R$ 2,10. 

- **Preço do km excedente:** R$ 2,10 ÷ 0,82 ≈ R$ 2,60 por km rodado. 

- **Exemplo:** cliente a 20 km de distância (40 km rodados). Excedente: 25 km × R$ 2,60 = **R$ 65,00** . 

Estratégias para reduzir o custo do deslocamento: 

1. Agrupe clientes por região no mesmo dia (“dia de rota”). 

2. Ofereça horários diferentes para clientes do mesmo bairro. 

3. Defina uma distância máxima e informe na primeira mensagem. 

4. Cobre a taxa mínima por visita (R$ 115) em serviços muito pequenos.$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.8: Promoções sem perder dinheiro$c$, $c$Todo desconto sai direto do lucro. Antes de anunciar, calcule até onde dá para descer. A tabela usa o sofá de 3 lugares (custo direto R$ 153,11, taxas de 3%). $c$, $c$Todo desconto sai direto do lucro. Antes de anunciar, calcule até onde dá para descer. A tabela usa o sofá de 3 lugares (custo direto R$ 153,11, taxas de 3%). 

|Desconto|Preço final (R$)|Lucro líquido (R$)|Margem|
|---|---|---|---|
|0%|190,00|31,19|16,4%|
|5%|180,50|21,98|12,2%|
|10%|171,00|12,76|7,5%|
|15%|161,50|3,55|2,2%|
|20%|152,00|−5,67|−3,7%|

Acima de cerca de 17% de desconto você passa a ganhar menos do que a sua retiradaalvo. Prefira estas alternativas: 

- **Combo no lugar de desconto.** Mais itens na mesma visita dividem o deslocamento (veja a Aula 3.9). 

- **Bônus no lugar de preço.** Ofereça tratamento antiácaros ou higienização de almofadas como brinde. O cliente enxerga R$ 50 de valor e o seu custo é de cerca de R$ 20 (R$ 8 de produto e 0,3 h × R$ 40,56). 

- **Horário ocioso.** Desconto de até 10% em horários que seriam vagos, como terça e quarta de manhã. 

- **Indicação.** R$ 20 de crédito para quem indica e para quem é indicado, só após o serviço pago. 

- **Prazo e vagas limitadas.** “Até 10 vagas neste mês” gera urgência sem reduzir o preço de tabela.$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.9: Como aumentar o ticket médio$c$, $c$Ticket médio é o valor médio por cliente atendido. Vender mais itens na mesma visita é a forma mais barata de aumentá-lo, porque o deslocamento já foi pago. $c$, $c$Ticket médio é o valor médio por cliente atendido. Vender mais itens na mesma visita é a forma mais barata de aumentá-lo, porque o deslocamento já foi pago. 

**Exemplo: Combo Família** (sofá de 3 lugares, 2 poltronas e 4 cadeiras) 

|Item|Preço avulso (R$)|
|---|---|
|Sofá de 3 lugares|190|
|2 poltronas (2 × 80)|160|
|4 cadeiras (4 × 15)|60|
|**Soma avulsa**|**410**|

No combo, o tempo total é de 5,5 horas e só há um deslocamento. Custo direto: 5,5 × 40,56 + 31,43 = R$ 254,51. Preço calculado: 254,51 ÷ 0,82 ≈ R$ 310. Preço de tabela do combo: **R$ 315** , com lucro líquido de R$ 51,04 (16,2%). O cliente economiza R$ 95 (23%) e o seu ticket médio sobe de R$ 190 para R$ 315. 

#### **Outras técnicas**

1. **Três opções no orçamento.** Básico (higienização), completo (higienização mais antiácaros) e premium (mais impermeabilização). 

2. **Adicionais na hora do orçamento.** Pergunte por colchões, poltronas e cadeiras antes de confirmar. 

3. **Pacote de manutenção.** Revisão semestral com condição especial para quem contrata o plano. 

4. **Serviços de maior valor.** Impermeabilização, tratamento de odor de pet e higienização pós-mudança. 

5. **Preço de valor.** Em serviços com alta percepção de ganho (urina, odor de cigarro), cobre acima do piso calculado.$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 3.10: Cenários mensais, ponto de equilíbrio e retorno$c$, $c$Simule o mês antes de se comprometer com metas. A tabela usa apenas sofás de 3 lugares a R$ 190. A contribuição de cada serviço é 190 − 5,70 (taxas) − 23,10 (custos variáveis de 3 h) − 15,00 (combustível e desgaste) = R$ 146,20 . $c$, $c$Simule o mês antes de se comprometer com metas. A tabela usa apenas sofás de 3 lugares a R$ 190. A contribuição de cada serviço é 190 − 5,70 (taxas) − 23,10 (custos variáveis de 3 h) − 15,00 (combustível e desgaste) = **R$ 146,20** . 

|Serviços por mês|20|30|40|
|---|---|---|---|
|Faturamento (R$)|3.800|5.700|7.600|
|Contribuição total (R$)|2.924|4.386|5.848|
|Menos custos fixos de R$ 600|2.324|3.786|5.248|
|Diferença em relação à retirada de R$ 4.000|−1.676|−214|+1.248|

- **Ponto de equilíbrio da meta:** (4.000 + 600) ÷ 146,20 ≈ 31,5, ou **32 serviços por mês** . 

- **Lucro líquido com 40 serviços:** R$ 1.248 por mês, que equivale a 40 × R$ 31,19. 

- **Retorno do investimento:** com os R$ 5.950 do kit intermediário (Módulo 2) e 40 serviços por mês, o investimento volta em cerca de 5 meses (5.950 ÷ 1.248 ≈ 4,8). 

- **Atenção ao limite do MEI:** o teto é de R$ 81.000 por ano, média de R$ 6.750 por mês. Com 32 serviços (R$ 6.080) você cabe; com 40 (R$ 7.600) ultrapassa. O Módulo 7 explica como planejar a migração.$c$, 3, false, 9);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 3$c$, $c$- Calcule o seu valor da hora com a sua retirada, os seus custos fixos e as suas horas. $c$, $c$- Calcule o seu valor da hora com a sua retirada, os seus custos fixos e as suas horas. 

- Monte a tabela de preços completa da sua cidade com a fórmula e compare com 3 concorrentes. 

- Calcule a taxa de deslocamento para 3 bairros diferentes. 

- Simule 3 promoções e escreva a margem de cada uma. 

- Monte um combo e confira o lucro líquido. 

#### **Autoavaliação**

1. Qual é a diferença entre retirada e lucro líquido? Resposta: a retirada é o que você ganha pelo seu tempo, já dentro do custo; o lucro líquido é o que sobra depois disso. 

2. Qual é o preço de um custo direto de R$ 100 com 15% de margem e 3% de taxas? Resposta: 100 ÷ 0,82 ≈ R$ 122. 

3. Por que o combo mantém o lucro com preço menor? Resposta: porque o deslocamento é pago uma vez só. 

4. Qual é o desconto máximo antes de ganhar menos que a sua retirada, no exemplo? Resposta: cerca de 17%. 

**Fontes das referências de mercado e do DAS:** [Revista Oeste, abril de 2026,](https://revistaoeste.com/oestegeral/2026/04/15/quanto-custa-limpar-um-sofa-com-profissional-e-evitar-cheiro-e-manchas-dificeis/) [GetNinjas,](https://www.getninjas.com.br/reformas-e-reparos/tapeceiro/limpeza) [DecorFácil,](https://www.decorfacil.com/higienizacao-de-sofa) [Catraca Livre,](https://catracalivre.com.br/noticias/quanto-custa-impermeabilizar-um-sofa-de-3-lugares-em-2026/) [Agência Brasil (DAS-MEI 2026),](https://agenciabrasil.ebc.com.br/economia/noticia/2026-01/recolhimento-do-mei-sobe-para-r-8105-em-2026) [Contábeis (DAS de serviços).](https://www.contabeis.com.br/noticias/74842/mei-em-2026-veja-o-que-muda-no-das-nota-fiscal-e-regras/)$c$, 3, false, 10);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 4: Como conseguir clientes$c$, $c$Os primeiros clientes vêm de canais gratuitos e de pessoas que já conhecem você, e os próximos vêm de parcerias, indicação e anúncios. Este módulo entrega um plano semana a semana para chegar a 10, 50 e 100 clientes, com scripts prontos de venda e de acompanhamento.$c$, '/images/modulo-4.jpg', 4) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.1: Prepare a base antes de divulgar$c$, $c$Sem perfil organizado e portfólio mínimo, qualquer divulgação desperdiça contatos. Faça estas cinco coisas antes de postar ou imprimir qualquer coisa. $c$, $c$Sem perfil organizado e portfólio mínimo, qualquer divulgação desperdiça contatos. Faça estas cinco coisas antes de postar ou imprimir qualquer coisa. 

1. **Nome e identidade simples.** Escolha um nome fácil de falar e de buscar, com a cidade no perfil (por exemplo, “Nome + Higienização de Estofados + cidade”). 

2. **WhatsApp Business** com perfil completo (aula 4.4). 

3. **Perfil no Instagram** com bio clara: o que faz, onde atende, horário e link do WhatsApp. 

4. **Perfil gratuito no Google Meu Negócio** (aula 4.3). 

5. **Portfólio com fotos reais.** Faça 3 a 5 serviços em casas de conhecidos, com autorização para fotos de antes e depois. 

**Regra de ouro das imagens.** Use fotos reais dos seus serviços. Imagens geradas por inteligência artificial servem para ilustrar ideias (capas, fundos, dicas), nunca para mostrar um resultado que você não entregou. Antes e depois falsos enganam o cliente, violam as políticas de anúncios da Meta e podem configurar propaganda enganosa.$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.2: Facebook: grupos locais e Marketplace$c$, $c$Grupos locais de bairro e cidade são ótimos para os primeiros clientes, desde que você participe e não apenas poste anúncios. Leia as regras de cada grupo e fale com os administradores antes de divulgar. $c$, $c$Grupos locais de bairro e cidade são ótimos para os primeiros clientes, desde que você participe e não apenas poste anúncios. Leia as regras de cada grupo e fale com os administradores antes de divulgar. 

- **Participe primeiro.** Responda perguntas sobre limpeza, manchas e cuidados com estofados com dicas curtas e úteis. 

- **Divulgue conforme a regra do grupo.** Muitos grupos têm um dia ou post fixo para divulgação de serviços. 

- **Publique uma oferta com foto real e preço de lançamento,** com prazo (por exemplo, “vagas desta semana”). 

- **Responda no WhatsApp,** não nos comentários, para manter o preço e a conversa organizados. 

**Atenção ao Marketplace.** Segundo as políticas de comércio da Meta, descritas por fontes de 2026, o Marketplace é feito para bens físicos e serviços não são permitidos como anúncios padrão. Anunciar serviço ali pode derrubar a publicação e colocar a conta em 

risco. A forma segura de aparecer no Marketplace é pelo Gerenciador de Anúncios da Meta, como posicionamento pago (Módulo 5). Confira a política atual da Meta antes de publicar.$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.3: Instagram e Google Meu Negócio$c$, $c$O Instagram constrói confiança com prova visual, e o Google traz quem já está procurando o serviço. Use os dois. $c$, $c$O Instagram constrói confiança com prova visual, e o Google traz quem já está procurando o serviço. Use os dois. 

#### **Instagram: o que postar**

|Dia|Conteúdo|Objetivo|
|---|---|---|
|Segunda|Reel do processo (aspirar, aplicar, extrair)|Mostrar a técnica|
|Terça|Antes e depois de um serviço real, com autorização|Prova de resultado|
|Quarta|Dica rápida (como tirar mancha de café, quando higienizar)|Autoridade|
|Quinta|Stories com bastidores e enquete|Engajamento|
|Sexta|Depoimento de cliente (print ou vídeo)|Prova social|
|Sábado|Oferta da semana com vagas limitadas|Gerar mensagens|

- Destaque no perfil: serviços, preços (a partir de), depoimentos, perguntas frequentes e como agendar. 

- Use legenda com chamada para ação: “Chame no WhatsApp para um orçamento”. 

- Responda comentários e mensagens no mesmo dia. 

#### **Google Meu Negócio (perfil da empresa no Google)**

1. Crie o perfil gratuito, com nome, categoria (“serviço de limpeza de estofados” ou similar), área de atendimento, telefone e horário. 

2. Adicione fotos reais de serviços e da equipe. 

3. Peça avaliação a cada cliente satisfeito, com o link direto (modelo na Aula 6.5). 

4. Responda todas as avaliações com educação, inclusive as negativas.$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.4: WhatsApp Business$c$, $c$O WhatsApp Business é o seu balcão de vendas: tudo converge para ele. Configure os recursos abaixo antes do primeiro anúncio. $c$, $c$O WhatsApp Business é o seu balcão de vendas: tudo converge para ele. Configure os recursos abaixo antes do primeiro anúncio. 

- **Perfil comercial** com nome, descrição, endereço de atuação, horário e e-mail. 

- **Mensagem de saudação** e **mensagem de ausência** automáticas fora do horário. 

- **Respostas rápidas** para perguntas frequentes (preço, secagem, formas de pagamento, área atendida). 

- **Etiquetas** para organizar contatos: novo, orçamento enviado, agendado, concluído, pediu para retornar. 

- **Catálogo** com serviços e preços “a partir de”. 

- **Link curto e QR code** do WhatsApp para panfletos, cartões e perfil. 

Nunca envie mensagens em massa para pessoas que não pediram contato: além de desagradável, contas podem ser limitadas pelo WhatsApp.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.5: Indicações, panfletagem e parcerias$c$, $c$Indicações$c$, $c$#### **Indicações**

- Peça indicação no momento em que o cliente elogia: “Fico feliz que gostou. Quem mais você conhece que precisaria?” 

- Dê um benefício claro, como R$ 20 de crédito para quem indica e para quem é indicado, após o serviço pago (calculado na Aula 3.8). 

- Entregue um cartão ou imagem com o link do WhatsApp para o cliente encaminhar. 

#### **Panfletagem inteligente**

1. Foque em condomínios (com autorização do síndico), lojas de móveis, colchões e decoração, e murais de comércio. 

2. Coloque no panfleto: oferta com prazo, 2 fotos reais, o preço “a partir de” e o QR code do WhatsApp com mensagem pronta (“Oi, vim pelo panfleto do condomínio X”). 

3. Use um código diferente por local de entrega para saber o que funciona. 

4. Respeite as regras de cada condomínio e do município. 

#### **Parcerias que trazem clientes recorrentes**

|Parceiro|Por que funciona|Proposta|
|---|---|---|
|Lojas de móveis e colchões|O cliente acabou de comprar e quer proteger o estofado|Cartão no pedido, com crédito para quem contratar; comissão por serviço fechado|
|Imobiliárias e|Preparam imóveis para|Preço de parceiro por volume|
|administradoras|entrega e locação|e prazo de atendimento|
|Gestores de hospedagem|Precisam de higienização|Contrato mensal com agenda|
|por temporada|entre hóspedes|fixa|
|Pet shops e clínicas veterinárias|Clientes com pelos e odores|Cartão no balcão e indicação mútua|
|Empresas de mudança e diaristas|Atendem o cliente em momento de troca ou limpeza|Indicação com comissão ou troca de indicações|
|Condomínios e síndicos|Reúnem muitos clientes no mesmo local|“Dia do condomínio” com preço especial e rota agrupada|
|Escritórios, consultórios e salões|Muitas cadeiras e estofados|Contrato recorrente a cada 3 a 6 meses|

#### **Mensagem de abordagem a parceiros (modelo)**

Olá, [Nome]! Sou o [Seu nome], da [Empresa], higienização de estofados em [cidade]. 

Atendo clientes de [tipo de parceiro] e tenho uma proposta simples de parceria: 

[benefício: comissão, preço de parceiro ou indicação mútua]. 

Posso passar rapidamente na sua loja/empresa para mostrar nosso trabalho?$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.6: Plano para os primeiros 10, 50 e 100 clientes$c$, $c$O número de contatos que você precisa depende da sua taxa de fechamento: quantos orçamentos viram serviço. Use a conta abaixo e meça a sua. $c$, $c$O número de contatos que você precisa depende da sua taxa de fechamento: quantos orçamentos viram serviço. Use a conta abaixo e meça a sua. 

Orçamentos\ necessários = \frac{Clientes\ desejados}{Taxa\ de\ fechamento} 

No exemplo, a taxa de fechamento é de 30% (o seu número real pode ser maior ou menor). 

|Meta|Orçamentos necessários (30%)|Ações principais|Prazo de referência|
|---|---|---|---|
|10|cerca de 33|30 mensagens a conhecidos, 3 a 5|2 a 4 semanas|
|clientes||serviços de portfólio com preço de lançamento, depoimentos e fotos||
|50 clientes|cerca de 167|Google Meu Negócio, Instagram constante, grupos de bairro, panfletos com QR code, 3 parcerias, programa de indicação|2 a 3 meses|

|Meta|Orçamentos|Ações principais|Prazo de|
|---|---|---|---|
||necessários (30%)||referência|
|100|cerca de 333|Anúncios no Facebook e|4 a 6 meses|
|clientes||Instagram (Módulo 5), parcerias recorrentes, revisões semestrais, combos||

#### **Plano da primeira semana**

1. Dia 1: crie e complete WhatsApp Business, Instagram e Google Meu Negócio. 

2. Dia 2: liste 30 conhecidos e envie a mensagem de lançamento (modelo na Aula 6.2). 

3. Dia 3: faça o primeiro serviço de portfólio, com fotos e vídeo curto. 

4. Dia 4: publique o antes e depois, com autorização, e peça indicação. 

5. Dia 5: entre em 3 grupos locais, participe e publique a oferta onde for permitido. 

6. Dia 6: imprima os primeiros panfletos e visite 2 lojas parceiras. 

7. Dia 7: revise os números: contatos, orçamentos, serviços fechados e fotos obtidas.$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.7: Ofertas que chamam atenção$c$, $c$Uma boa oferta combina promessa clara, prova, prazo e garantia. Evite promessas impossíveis (“mancha sai 100%”). $c$, $c$Uma boa oferta combina promessa clara, prova, prazo e garantia. Evite promessas impossíveis (“mancha sai 100%”). 

|Elemento|Exemplo|
|---|---|
|Promessa|Sofá limpo e livre de odores antes das festas|
|Prova|Fotos reais de antes e depois e avaliações no Google|
|Prazo e escassez|Vagas limitadas nesta semana|
|Bônus|Tratamento antiácaros de brinde na higienização de sofá de 3 lugares|
|Garantia|Se uma mancha tratada voltar em 7 dias, voltamos sem custo para reavaliar|

#### **Calendário de campanhas ao longo do ano**

|Período|Gancho|
|---|---|
|Janeiro e fevereiro|Pós-festas e preparação para a volta às aulas|
|Março e abril|Rotina de volta: alergias e mofo pós-verão|
|Maio|Dia das Mães: presentear com sofá limpo|
|Junho a agosto|Inverno: mais tempo em casa; atenção à secagem lenta|
|Setembro a outubro|Primavera, faxina e Dia das Crianças|
|Novembro|Pré-festas e promoções da época|
|Dezembro|Festas, visitas e mudanças|$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.8: Como transformar orçamentos em vendas$c$, $c$O orçamento rápido, claro e organizado vende mais que o mais barato. Responda em até 15 minutos em horário comercial. $c$, $c$O orçamento rápido, claro e organizado vende mais que o mais barato. Responda em até 15 minutos em horário comercial. 

#### **Passo a passo do orçamento**

1. **Qualifique.** Pergunte: tipo de peça, número de lugares, tecido, manchas, pets, bairro e urgência. Peça 2 a 3 fotos. 

2. **Confirme o preço.** Use a tabela do Módulo 3, com adicionais e deslocamento. 

3. **Envie 3 opções:** básico, completo e premium. 

4. **Dê prazo de validade** e ofereça 2 horários. 

5. **Peça a confirmação** e envie um resumo. 

**Orçamento por escrito.** O Código de Defesa do Consumidor (art. 40) obriga a entregar orçamento prévio com o valor da mão de obra, os materiais e equipamentos, as condições de pagamento e as datas de início e término. O valor orçado vale por 10 dias, salvo estipulação em contrário. Este curso não substitui um advogado: confirme os detalhes com um profissional. 

Orçamento nº [__]  |  Cliente: [nome]  |  Data: [__]  |  Validade: 10 dias 

Sofá de 3 lugares (tecido: [__]) - Higienização completa com extração ............ R$ 190 - Tratamento antiácaros (opcional) ............... R$ 50 Total: R$ [__]  |  Pagamento: Pix, cartão ou dinheiro Data e horário: [__]  |  Duração prevista: [__] h Secagem: de 4 a 12 horas, conforme tecido e clima. Observações: manchas antigas podem não sair por completo. 

#### **Respostas às objeções mais comuns**

|Objeção|Resposta|
|---|---|
|“Está caro.”|“Entendo. O valor inclui [produtos, extratora profissional, secagem acelerada e garantia]. Posso ajustar o pacote para caber no seu orçamento.”|
|“Vou pensar.”|“Claro. Qual dúvida posso esclarecer para ajudar? Tenho vaga na [dia], posso reservar até [horário] sem compromisso.”|
|“Achei mais barato.”|“O valor depende do que está incluso. Posso explicar o nosso processo e a garantia para você comparar com segurança.”|
|“Tenho medo de estragar.”|“Faço sempre um teste em área escondida antes de começar e explico o risco de cada tecido. Posso mostrar fotos de serviços parecidos.”|
|“Vou falar com meu marido ou esposa.”|“Perfeito. Quer que eu envie um resumo com fotos e valores para facilitar a conversa?”|$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 4.9: Acompanhamento de quem não fechou$c$, $c$Muitos clientes que não fecham de imediato fecham depois de um lembrete educado. Defina uma sequência e registre com etiquetas no WhatsApp. $c$, $c$Muitos clientes que não fecham de imediato fecham depois de um lembrete educado. Defina uma sequência e registre com etiquetas no WhatsApp. 

|Quando|Mensagem|
|---|---|
|1 dia depois|“Oi, [Nome]! Ficou alguma dúvida sobre o orçamento do [item]? Posso ajudar.”|
|3 dias depois|“Tenho vaga na [dia]. Se quiser reservar, mantenho o valor combinado.”|
|7 dias depois|“Separei duas dicas para conservar o seu [estofado] até o serviço. Quer receber?”|
|15 dias depois|“Estamos com uma condição especial neste mês: [oferta]. Posso reservar o seu horário?”|
|30 dias depois|“Último aviso: o orçamento perdeu a validade, mas posso atualizar sem compromisso.”|

Pare a sequência quando o cliente disser que não quer mais. Respeite o pedido e agradeça.$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 4$c$, $c$- Configure WhatsApp Business, Instagram e Google Meu Negócio. $c$, $c$- Configure WhatsApp Business, Instagram e Google Meu Negócio. 

- Liste 30 conhecidos e envie a mensagem de lançamento. 

- Escreva a sua oferta com promessa, prova, prazo, bônus e garantia. 

- Monte o modelo de orçamento com 3 opções. 

- Defina a sua cadência de acompanhamento e crie as respostas rápidas no WhatsApp Business. 

Apresente a proposta de parceria a 3 negócios da sua região. 

#### **Autoavaliação**

1. Por que não anunciar serviço no Marketplace? Resposta: serviços não são permitidos como anúncios padrão, e a conta pode ser penalizada. 

2. Quantos orçamentos preciso para 10 clientes com 30% de fechamento? Resposta: cerca de 33. 

3. O que um orçamento por escrito deve conter? Resposta: valor, materiais e equipamentos, forma de pagamento, datas de início e término e validade. 

**Fontes:** [Meta: anúncios de clique para o WhatsApp e Nuvemshop: o que não pode ser](https://whatsappbusiness.com/pt-br/products/ads-that-click-to-whatsapp/) [publicado no Marketplace. As informações das plataformas mudam com frequência:](https://www.nuvemshop.com.br/blog/marketplace-facebook/) confirme as regras atuais no Centro de Ajuda da Meta.$c$, 3, false, 9);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 5: Tráfego pago e anúncios$c$, $c$Anunciar no Facebook e no Instagram mostra o seu serviço para quem mora na sua cidade e leva a pessoa direto para uma conversa no WhatsApp. Este módulo ensina a abrir a conta, montar a primeira campanha, testar anúncios, ler os números e escalar sem perder dinheiro. 

**Antes de começar.** As telas da Meta mudam com frequência (em outubro de 2026 ela anunciou novos recursos de IA para o Gerenciador de Anúncios e para o direcionamento detalhado). Os passos seguem a estrutura em vigor: portfólio empresarial → conta de anúncios → campanha → conjunto de anúncios → anúncio. Se o nome de um botão es$c$, '/images/modulo-5.jpg', 5) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.1: Como o tráfego pago funciona e quanto vale a pena$c$, $c$A Meta entrega o seu anúncio, em um leilão, para as pessoas com maior chance de fazer a ação que você escolheu (por exemplo, iniciar uma conversa no WhatsApp). Você paga pela entrega, não pelo cliente: quem transforma conversa em cliente é $c$, $c$A Meta entrega o seu anúncio, em um leilão, para as pessoas com maior chance de fazer a ação que você escolheu (por exemplo, iniciar uma conversa no WhatsApp). Você paga pela entrega, não pelo cliente: quem transforma conversa em cliente é o seu atendimento. 

#### **Funil de um mês de anúncios (exemplo hipotético com números redondos)**

|Etapa|Número|Como chegou|
|---|---|---|
|Investimento|R$ 900|R$ 30 por dia durante 30 dias|
|Impressões|30.000|CPM de R$ 30 (custo de mil impressões)|
|Cliques no anúncio|360|CTR de 1,2%|
|Conversas iniciadas no WhatsApp|108|30% dos cliques viram mensagem|
|Conversas qualificadas (pediram orçamento, mandaram fotos)|54|50% das conversas|
|Clientes fechados|16|30% dos orçamentos|
|Custo por conversa|R$ 8,33|900 ÷ 108|
|**Custo por cliente (CAC)**|**R$** **56,25**|900 ÷ 16|
|Faturamento|R$ 3.040|16 × R$ 190 (sofá de 3 lugares)|
|ROAS (faturamento ÷ investimento)|3,4|3.040 ÷ 900|

Com a contribuição de R$ 146,20 por sofá calculada no Módulo 3, os 16 clientes geram R$ 2.339. Depois de pagar os R$ 900 de anúncios, sobram R$ 1.439 para cobrir custos fixos e a sua retirada. A conta fecha mais fácil quando entram clientes de indicação e de recompra, que não têm custo de anúncio. 

**Quanto você pode pagar por um cliente.** Defina o custo máximo por cliente a partir da contribuição, e daí o custo máximo por conversa. 

CAC_{máx} = Contribuição\ por\ serviço \times Percentual\ aceito 

Custo\ máx\ por\ conversa = CAC_{máx} \times Taxa\ conversa\ \to\ cliente 

No exemplo: 146,20 × 40% = R$ 58,48 por cliente. Com 15% das conversas virando cliente (50% × 30%), o custo máximo por conversa é 58,48 × 15% ≈ R$ 8,77. Se as suas conversas custarem mais que isso, o anúncio só se paga com recompra e indicação. 

Observação sobre o Módulo 3: o exemplo de preço já reserva R$ 300 por mês de divulgação nos custos fixos. Se você investir mais que isso, trate o excedente como custo de aquisição de cliente, como nesta aula.$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.2: O que preparar antes de anunciar$c$, $c$ItemO que fazer$c$, $c$|Item|O que fazer|
|---|---|
|Perfil pessoal do Facebook|Real, antigo e seguro, com autenticação em dois fatores. Ele é a porta de entrada para o portfólio empresarial|
|Página do Facebook da empresa|Nome, foto, capa, categoria, descrição, cidade atendida e WhatsApp|
|Instagram profissional|Conta comercial vinculada à Página, com bio, link do WhatsApp e pelo menos 9 publicações reais|
|WhatsApp Business|Perfil completo, saudação, ausência, respostas rápidas e etiquetas (Aula 4.4)|
|Material real|3 a 5 fotos e 2 a 3 vídeos curtos de serviços feitos por você, com autorização dos clientes|
|Forma de pagamento|Cartão com limite compatível com o orçamento do mês|
|Preços e oferta|Tabela do Módulo 3 e uma oferta clara (Aula 4.7)|

**Regras de conteúdo (resumo).** Confira sempre as Políticas de Publicidade da Meta antes de publicar. 

- Use fotos e vídeos reais dos seus serviços. Antes e depois deve ser verdadeiro, no mesmo ângulo e na mesma luz. 

- Não prometa resultado absoluto (“elimina 100% das bactérias”, “mancha nenhuma”). 

- Não sugira que você sabe algo sobre a saúde ou a condição pessoal de quem vê o anúncio (por exemplo, “você sofre com alergia?”). Fale do serviço, não da pessoa. 

- Não use músicas, marcas ou imagens de terceiros sem direito de uso. 

- Serviços não são permitidos como anúncios comuns no Marketplace: a forma correta de aparecer ali é como posicionamento do anúncio pago no Gerenciador (Aula 4.2).$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.3: Passo a passo: conta de anúncios e Gerenciador de Negócios$c$, $c$1. Crie a Página do Facebook. No Facebook: Páginas → Criar nova Página. Preencha nome, categoria, descrição, foto, capa, cidade e WhatsApp. $c$, $c$1. **Crie a Página do Facebook.** No Facebook: Páginas → Criar nova Página. Preencha nome, categoria, descrição, foto, capa, cidade e WhatsApp. 

2. **Transforme o Instagram em conta profissional.** No app: Configurações → Tipo de conta e ferramentas → Mudar para conta profissional → Empresa. Vincule à Página criada. 

3. **Crie o portfólio empresarial (antigo Business Manager).** Acesse o Meta Business Suite com o seu perfil pessoal. Se for a primeira vez, ele pede para criar o portfólio: informe o nome da empresa (o mesmo do CNPJ, quando houver), o seu nome e o e- mail comercial, e confirme o e-mail. 

4. **Adicione os ativos ao portfólio.** Em Configurações do negócio → Contas, adicione a Página, a conta do Instagram e a conta do WhatsApp Business. Isso evita que o acesso dependa de uma única pessoa. 

5. **Crie a conta de anúncios.** Em Configurações do negócio → Contas → Contas de anúncios → Adicionar → Criar uma nova conta de anúncios. Dê um nome claro (por exemplo, “Higienização: Nome da empresa”). **Escolha com cuidado moeda (R$) e fuso horário (horário de Brasília): depois de criadas, não podem ser mudados.** Contas novas costumam ter limite de quantidade de contas de anúncios por portfólio. 

6. **Defina quem acessa.** Adicione você como administrador. Se tiver sócio ou gestor de confiança, adicione-o com a permissão mínima necessária. Nunca entregue a sua senha. 

7. **Configure o pagamento.** Em Configurações de pagamento, cadastre cartão de crédito ou débito. Dependendo da conta, a Meta também oferece saldo pré-pago por outros meios, como Pix ou boleto. Defina o limite de gasto da conta para o valor do orçamento do mês, para não ter surpresa. 

8. **Ative a verificação em duas etapas** para todos os usuários do portfólio. Se a Meta pedir verificação de identidade ou de empresa (CNPJ), faça logo: sem ela, a conta pode ficar limitada. 

9. **Pixel e site são opcionais.** Para anúncios que levam ao WhatsApp você não precisa de pixel. Se criar uma página de contato depois, instale o pixel nela. 

**Evite:** criar várias contas de anúncios e várias contas pessoais, usar perfil falso, usar o botão “Impulsionar publicação” (tem menos controle que o Gerenciador de Anúncios) e cadastrar cartão com limite muito baixo, que derruba o anúncio no meio do mês.$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.4: Estrutura da campanha e escolha do objetivo$c$, $c$A Meta organiza o anúncio em três níveis, e cada nível controla uma decisão diferente. $c$, $c$A Meta organiza o anúncio em três níveis, e cada nível controla uma decisão diferente. 

|Nível|O que você define|
|---|---|
|Campanha|O objetivo (o que a Meta vai tentar conseguir)|
|Conjunto de anúncios|Onde a pessoa converte (WhatsApp), o público e a região, o orçamento, o período e os posicionamentos|
|Anúncio|Imagem ou vídeo, texto, botão e mensagem inicial do WhatsApp|

#### **Objetivos de campanha**

|Objetivo|Quando usar|Serve para a higienização?|
|---|---|---|
|Reconhecimento|Fazer a marca ser vista por muita gente|Não, no começo|
|Tráfego|Levar para um site ou perfil|Só se houver site|
|Engajamento|Curtidas, comentários, vídeos e **mensagens**|Sim, com destino em mensagens (WhatsApp)|
|Leads|Coletar contatos por formulário ou conversa|Sim, com destino em mensagens (WhatsApp)|
|Promoção do app|Instalações de aplicativo|Não|
|Vendas|Compras no site|Não, no começo|

Para anúncios que abrem uma conversa no WhatsApp, a Meta oferece caminhos pelos objetivos Engajamento, Leads ou Vendas, escolhendo “Apps de mensagens” como local de conversão e WhatsApp como destino. Em materiais da própria Meta e de empresas parceiras, anúncios otimizados para leads aparecem com custo por lead menor, em média, que os otimizados para conversas, mas o resultado muda de negócio para negócio. 

**Recomendação:** comece pelo caminho que levar ao destino WhatsApp com a meta de desempenho “Conversas” (ou “Maximizar o número de conversas”). Depois de algumas semanas, faça um teste separado com a meta “Leads” e compare o custo por cliente fechado, não o custo por conversa. 

**Não escolha:** curtidas na Página, alcance e “impulsionar” se a sua meta é receber pedidos de orçamento. Esses objetivos geram números bonitos e poucos clientes.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.5: Público e segmentação local$c$, $c$Para um serviço presencial, o filtro mais importante é a localização . A idade e os interesses ajudam, mas a Meta, com bons anúncios, encontra sozinha quem tem maior chance de responder. $c$, $c$Para um serviço presencial, o filtro mais importante é a **localização** . A idade e os interesses ajudam, mas a Meta, com bons anúncios, encontra sozinha quem tem maior chance de responder. 

#### **Como anunciar para uma cidade ou região específica**

1. No conjunto de anúncios, em Público → Localizações, digite a cidade (ou os bairros/regiões) que você atende. 

2. Escolha “Pessoas que moram neste local”, para não gastar com turistas e quem só passou. 

3. Para atender em raio, solte um alfinete na sua base e defina o raio em quilômetros. Evite raios muito pequenos: o Instagram estima a localização da pessoa por IP, o que é preciso até o nível de cidade na maioria dos casos, mas pouco confiável em escala de bairro. 

4. Use “Excluir” para tirar regiões fora do seu raio de atendimento ou onde a taxa de deslocamento não compensa (Aula 3.7). 

5. Conferência: a Meta mostra o tamanho estimado do público. Em cidades pequenas ele será menor que o recomendado para campanhas nacionais (2 a 10 milhões de pessoas), e isso é normal; só fique atento à frequência (Aula 5.10). 

**Idade, gênero e idioma.** Para serviços domésticos, os moradores que decidem a contratação costumam estar na faixa de 25 a 65 anos. Deixe gênero em “todos” e idioma em português. Nos modelos atuais, localização, idioma e idade mínima funcionam como limites; interesses e comportamentos funcionam como sugestões para a IA. 

**Quem tem maior potencial de contratar higienização.** Use estas ideias como sugestões de público, não como filtros rígidos: 

|Perfil|Por que tem potencial|Sugestão de interesse ou comportamento (se disponível)|
|---|---|---|
|Famílias com crianças pequenas|Derrames, alergias e preocupação com higiene|Pais, crianças, produtos para bebês|
|Donos de pets|Pelos, odores e urina|Cachorros, gatos, produtos para animais|
|Quem mudou ou vai mudar|Quer o estofado limpo antes de acomodar|Mudou recentemente, aluguel e compra de imóveis|
|Quem reforma e decora a casa|Cuida da casa e valoriza o resultado|Decoração de interiores, móveis, reforma|
|Proprietários e gestores de imóveis para locação|Preparam imóveis para novos moradores e hóspedes|Imóveis, locação, hospedagem por temporada|
|Donos de pequenos negócios|Cadeiras e estofados de uso diário|Pequenas empresas, escritórios, clínicas|

**Como testar.** Crie dois públicos e compare o custo por conversa e o custo por cliente fechado: 

- **Público A (recomendado para começar):** Advantage+ público com a localização como limite e as sugestões acima. É o modo padrão atual da Meta e costuma funcionar melhor com bons criativos. 

- **Público B:** manual, com os interesses da tabela. Use em um segundo conjunto, depois que o A tiver dados. 

**Posicionamentos.** Comece com posicionamentos automáticos (Feed, Stories, Reels e demais). Os anúncios para WhatsApp podem rodar no Facebook e no Instagram, inclusive no Marketplace. Depois de 2 semanas, veja qual posicionamento gera conversa mais barata e ajuste. 

**Horário.** Anuncie apenas quando conseguir responder rápido. Defina o horário de atendimento no WhatsApp Business e use a mensagem de ausência fora dele.$c$, 4, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.6: Orçamento diário$c$, $c$O orçamento diário é uma média: a Meta pode gastar um pouco mais em dias com boas oportunidades (em geral até 75% acima do valor), compensando ao longo da semana. Você pode usar orçamento diário (mais simples e previsível) ou vitalício (um $c$, $c$O orçamento diário é uma média: a Meta pode gastar um pouco mais em dias com boas oportunidades (em geral até 75% acima do valor), compensando ao longo da semana. Você pode usar orçamento diário (mais simples e previsível) ou vitalício (um valor para um período). 

**Quanto investir.** A Meta recomenda que um conjunto de anúncios gere cerca de 50 eventos de otimização em 7 dias para sair da fase de aprendizado, em que o desempenho é instável. A conta é: 

Orçamento\ diário\ ideal = \frac{Custo\ por\ resultado\ alvo \times 50}{7} 

Com custo por conversa de R$ 8,33, o ideal seria cerca de R$ 59 por dia (R$ 8,33 × 50 ÷ 7). A maioria dos pequenos negócios começa abaixo disso. É possível, mas o aprendizado é mais lento e os resultados oscilam mais. Por isso, comece com **um conjunto de anúncios só** e poucos anúncios nele. 

|Orçamento por|Investimento em 30|Conversas (R$ 8,33|Clientes (15% das|
|---|---|---|---|
|dia|dias|cada)|conversas)|
|R$ 20|R$ 600|72|11|
|R$ 30|R$ 900|108|16|
|R$ 50|R$ 1.500|180|27|
|R$ 80|R$ 2.400|288|43|

A tabela supõe custo constante por conversa, o que é uma simplificação: em geral o custo sobe quando o orçamento sobe. 

#### **Regras práticas**

- Comece com R$ 25 a R$ 40 por dia, em um conjunto, por 7 a 14 dias. Não mexa no anúncio nos primeiros 3 a 5 dias. 

- Só aumente o orçamento quando o custo por cliente estiver abaixo do máximo calculado na Aula 5.1 (aumento de até 20% a cada 48 a 72 horas é uma prática comum para não reiniciar o aprendizado). 

- Não invista mais do que consegue atender (Aula 5.13). 

- Cheque a fatura: a Meta pode acrescentar tributos sobre o valor investido, e isso entra no seu custo. 

- Cada edição significativa de um conjunto de anúncios pode reiniciar a fase de aprendizado.$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.7: Passo a passo: criar a campanha para o WhatsApp$c$, $c$Faça a primeira campanha com calma e confira cada campo. Nomes e posições dos botões podem variar na sua tela. $c$, $c$Faça a primeira campanha com calma e confira cada campo. Nomes e posições dos botões podem variar na sua tela. 

1. **Criar campanha.** No Gerenciador de Anúncios, clique em Criar. Escolha o objetivo que leva a mensagens (Aula 5.4). Nomeie de forma que você entenda daqui a 3 meses: HIG | WhatsApp | Sofá | Cidade | 2026-12 . 

2. **Conjunto de anúncios: local de conversão.** Em Conversões, escolha **Apps de mensagens** e depois **WhatsApp** . O número do WhatsApp Business precisa estar conectado ao portfólio empresarial; se o WhatsApp não aparecer como opção, revise a Aula 5.3. 

3. **Meta de desempenho.** Escolha maximizar o número de conversas (ou a opção de leads, em um teste futuro). 

4. **Orçamento e programação.** Orçamento diário de R$ 25 a R$ 40 (Aula 5.6). Início imediato e sem data final, para você pausar manualmente quando decidir. 

5. **Público.** Localização como na Aula 5.5, idade de 25 a 65 ou mais, gênero e idioma em “todos” e “português”. Deixe o Advantage+ público ligado. 

6. **Posicionamentos.** Automáticos (Advantage+). 

7. **Anúncio: identidade.** Selecione a Página do Facebook e o perfil do Instagram da empresa. 

8. **Anúncio: formato.** Imagem única ou vídeo (Aula 5.8). Suba o arquivo no tamanho certo para Stories e Reels, feed e quadrado. 

9. **Texto do anúncio.** Texto principal, título e botão (por exemplo, “Enviar mensagem” ou “Fale conosco no WhatsApp”). 

10. **Mensagem inicial.** Configure o modelo de boas-vindas e a mensagem pré-preenchida que o cliente envia ao clicar. Modelo: “Olá! Vi o anúncio de higienização de estofados e gostaria de um orçamento.” Se a Meta permitir perguntas rápidas, use: “Qual peça você quer higienizar?” e “Quantos lugares?”. 

11. **Revisar e publicar.** O anúncio entra em análise e costuma ser aprovado em até um dia. Se for recusado, leia o motivo e corrija (em geral, promessa exagerada ou texto que fala sobre a pessoa). 

**Teste obrigatório depois de publicar.** Abra o anúncio em outro celular, clique no botão e confirme que a conversa chega ao seu WhatsApp Business, que a saudação automática funciona e que você consegue responder em menos de 5 minutos. 

#### **Checklist antes de gastar o primeiro real**

Pagamento e limite de gasto configurados 

- Localização com “pessoas que moram neste local” 

- Destino WhatsApp testado 

- Mensagem de saudação e respostas rápidas prontas 

- Tabela de preços e agenda abertas para os próximos 7 dias 

- Foto ou vídeo real do seu serviço$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.8: Criativos: imagens e vídeos que geram conversas$c$, $c$O criativo é a maior alavanca do custo por conversa. A pessoa decide em 2 ou 3 segundos se continua olhando: mostre o problema e a solução logo no início. $c$, $c$O criativo é a maior alavanca do custo por conversa. A pessoa decide em 2 ou 3 segundos se continua olhando: mostre o problema e a solução logo no início. 

#### **Formatos e tamanhos mais usados**

|Formato|Proporção e tamanho de referência|Onde aparece|Uso|
|---|---|---|---|
|Vertical|9:16, 1080 × 1920 px|Stories e Reels|Vídeo curto de processo ou antes e depois|
|Retrato|4:5, 1080 × 1350 px|Feed do Instagram e|Imagem com a oferta ou|
|||do Facebook|vídeo|
|Quadrado|1:1, 1080 × 1080 px|Feed|Reserva de formato|

Mantenha o texto importante no centro da imagem: Stories e Reels cobrem as bordas com botões e legendas. 

#### **Roteiro de vídeo de 20 segundos (Reels ou Stories)**

|Tempo|Cena|Texto na tela|
|---|---|---|
|0 a 3 s|Close na mancha ou na sujeira sendo extraída|“Seu sofá está assim?”|
|3 a 10 s|Extratora passando e a água suja saindo|“Higienização profissional na sua casa”|
|10 a 15 s|Antes e depois lado a lado, com a mesma luz|“Resultado real em [cidade]”|
|15 a 20 s|Você falando ou o botão do WhatsApp|“Peça seu orçamento pelo WhatsApp”|

#### **Ângulos de anúncio para testar**

1. **Problema e solução:** mancha, cheiro de pet, sofá com aparência cansada. 

2. **Antes e depois real:** a mesma peça e a mesma luz; ele precisa ser verdadeiro. 

3. **Oferta com prazo:** “Vagas limitadas nesta semana”, “bônus antiácaros na higienização de sofá de 3 lugares”. 

4. **Bastidores e confiança:** teste de tecido, produtos regularizados, extração e secagem. 

5. **Depoimento:** vídeo ou print de avaliação real do Google. 

6. **Ocasião:** pós-mudança, festas, visita chegando, volta às aulas. 

#### **Modelo de texto do anúncio**

Texto principal: Sofá com mancha, cheiro ou aparência cansada? Fazemos higienização profissional em [cidade], com extratora e secagem acelerada, na sua casa. Vagas limitadas nesta semana. Toque em “Enviar mensagem” e receba o seu orçamento pelo WhatsApp. 

Título: Higienização de sofá em [cidade] Descrição: Atendimento no seu endereço Botão: Enviar mensagem 

#### **Regras de qualidade e de segurança**

- Imagem nítida, vertical ou em 4:5, com a peça no centro e pouco texto sobre ela. 

- Legendas no vídeo: muita gente assiste sem som. 

- Mostre a sua marca com discrição (logo pequena) e não cubra o resultado com texto. 

- Use apenas antes e depois reais. Imagem gerada por inteligência artificial pode ilustrar um conceito (por exemplo, um fundo ou uma capa), mas não pode mostrar um resultado que você não entregou. Veja os prompts de apoio no documento separado [Prompts do curso: imagens e vídeo.](https://claude.ai/artifact/2dRkGjiGNjStdd75jTBJEL) 

- Não use a foto de um cliente sem autorização por escrito. Se o rosto de alguém aparecer, peça autorização específica. 

- Troque ou acrescente criativos novos a cada 2 ou 3 semanas, para evitar cansaço do público.$c$, 4, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.9: Como testar anúncios diferentes$c$, $c$Teste uma mudança por vez, com dados suficientes, e escolha o vencedor pelo custo por cliente fechado, não pelo número de curtidas. $c$, $c$Teste uma mudança por vez, com dados suficientes, e escolha o vencedor pelo custo por cliente fechado, não pelo número de curtidas. 

#### **Estrutura simples de teste para começar**

- **Um conjunto de anúncios** com 3 anúncios (por exemplo, vídeo de processo, antes e depois real e imagem com oferta). 

- Mesmo público, mesmo orçamento, mesmo texto base. Só o criativo muda. 

- A Meta distribui a entrega conforme o desempenho. Deixe correr de 5 a 7 dias antes de decidir. 

#### **Ordem recomendada de testes**

|Rodada|O que testar|Exemplo|
|---|---|---|
|1|Criativo (imagem ou vídeo)|Vídeo de processo × antes e depois × oferta|
|2|Oferta|Bônus antiácaros × combo com desconto × vaga limitada|
|3|Texto e título|Foco em mancha × foco em cheiro de pet|
|4|Público|Advantage+ público × interesses manuais|
|5|Região|Cidade inteira × raio de 15 km da sua base|

**Regra de decisão (exemplo, ajuste à sua realidade).** Considere um anúncio perdedor quando ele já gastou o equivalente a pelo menos 2 vezes o custo máximo por cliente (cerca de R$ 120 no exemplo) sem fechar nenhum serviço, ou quando o custo por conversa ficar mais de 50% acima do melhor anúncio do conjunto depois de 5 a 7 dias. Pause o perdedor, mantenha o vencedor e crie uma variação do vencedor. 

#### **Cuidados**

- Não edite anúncio que está funcionando: duplique e altere a cópia. 

- Não conclua com menos de 3 dias ou muito poucas conversas: a amostra pequena engana. 

- Registre cada teste em uma planilha: data, o que mudou, gasto, conversas, clientes fechados e decisão. 

- A Meta também oferece uma ferramenta de testes A/B no Gerenciador. Ela divide o público de forma controlada, mas exige mais orçamento; depois de algumas semanas de dados, vale experimentá-la. 

#### **Registro de testes (modelo)**

|Data|Teste|Variação A|Variação B|Gasto (R$)|Conversas|Clientes|Decisão|
|---|---|---|---|---|---|---|---|
|15/01|Criativo|Vídeo do processo|Antes e depois real|140|17|3|Manter B|$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.10: Como analisar os resultados$c$, $c$Olhe os números em ordem: primeiro o resultado de negócio (clientes e custo por cliente), depois os números intermediários que explicam o porquê. Analise a cada 3 a 4 dias, não a cada hora. $c$, $c$Olhe os números em ordem: primeiro o resultado de negócio (clientes e custo por cliente), depois os números intermediários que explicam o porquê. Analise a cada 3 a 4 dias, não a cada hora. 

|Métrica|O que mede|Exemplo do curso (não é meta)|Como ler|
|---|---|---|---|
|Valor gasto|Investimento no|R$ 900 em 30 dias|Compare com o|
||período||orçamento do mês|
|Alcance e impressões|Quantas pessoas e quantas vezes viram|30.000 impressões|Dá escala, não resultado|
|CPM|Custo de mil impressões|R$ 30|Sobe com concorrência e público pequeno|
|Frequência|Vezes que a mesma pessoa viu|Até cerca de 2 a 3 em 7 dias|Muito alta indica cansaço: troque o criativo|
|CTR|Cliques ÷ impressões|1,2%|Mede se o criativo chama atenção|
|CPC|Custo por clique|R$ 2,50|Contexto; não decide sozinho|
|Conversas iniciadas|Mensagens recebidas no WhatsApp|108|Principal resultado da campanha|
|Custo por conversa|Gasto ÷ conversas|R$ 8,33|Compare entre anúncios|
|**CAC**|Gasto ÷ clientes fechados|R$ 56,25|**Número que decide o** **negócio**|
|ROAS|Faturamento ÷ gasto|3,4|Receita por real investido|

**Faça sempre o fechamento no WhatsApp.** O Gerenciador mostra conversas, mas não mostra quem fechou. Registre cada contato com etiqueta (novo, orçamento enviado, agendado, concluído) e some os clientes da semana. Sem esse número você não sabe se o anúncio dá lucro. 

#### **Diagnóstico por sintoma**

|O que você vê|Causa provável|O que fazer|
|---|---|---|
|CTR baixo (abaixo de cerca de 0,8%) e CPM normal|Criativo ou texto fraco|Teste novos ganchos e imagens (Aula 5.8)|
|CTR bom, poucas conversas|O WhatsApp não abre, a mensagem inicial é fraca ou a oferta não convence|Reteste o link, simplifique a mensagem e reveja a oferta|
|Muitas conversas, poucos orçamentos|Público curioso ou preço escondido|Informe o “a partir de” no anúncio e faça perguntas de qualificação|
|Muitos orçamentos, poucos fechamentos|Preço, resposta lenta ou falta de confiança|Responda em até 5 minutos, mostre portfólio e avaliações, use o roteiro da Aula 4.8|
|Frequência alta e custo subindo|Público pequeno e criativo repetido|Crie novos criativos e amplie um pouco a região|
|Custo por conversa muito alto sem causa clara|Fase de aprendizado, orçamento baixo ou concorrência|Espere 5 a 7 dias antes de mexer; use um conjunto só|
|Gasto parado|Cartão recusado, anúncio reprovado ou limite de gasto|Confira notificações e a forma de pagamento|

#### **Rotina semanal de 30 minutos**

1. Some os clientes fechados e calcule o CAC da semana. 

2. Veja o custo por conversa de cada anúncio. 

3. Pause o pior anúncio e duplique o melhor com uma variação. 

4. Anote o teste do registro (Aula 5.9). 

5. Verifique frequência, rejeições e mensagens sem resposta.$c$, 4, false, 9);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.11: Como diminuir o custo por cliente$c$, $c$O custo por cliente depende de duas coisas: quanto custa uma conversa e quantas conversas viram clientes. $c$, $c$O custo por cliente depende de duas coisas: quanto custa uma conversa e quantas conversas viram clientes. 

CAC = \frac{Custo\ por\ conversa}{Taxa\ conversa\ \to\ cliente} 

Com R$ 8,33 por conversa: se 15% das conversas viram cliente, o CAC é R$ 55,53. Se o seu atendimento subir essa taxa para 20%, o CAC cai para R$ 41,65, sem mexer no anúncio. Melhorar o atendimento costuma ser mais barato que melhorar o anúncio. 

#### **Alavancas que reduzem o custo por conversa**

- Ganchos mais fortes nos 3 primeiros segundos e vídeo com legenda. 

- Antes e depois real, no mesmo ângulo, com uma única mensagem de ação. 

- Oferta clara, com prazo e bônus em vez de só desconto. 

- Região bem definida: nem pequena demais (entrega cara), nem tão grande que gere clientes distantes. 

- Troca de criativos a cada 2 ou 3 semanas, para não saturar o público. 

- Um conjunto de anúncios só, para concentrar os dados do aprendizado. 

- Posicionamentos automáticos e Advantage+ público (testados contra o manual). 

- Mensagem inicial curta, que já peça foto e tamanho da peça. 

#### **Alavancas que aumentam a conversão da conversa em cliente**

- Responder em minutos, não em horas. 

- Qualificar com 3 perguntas (peça, lugares, bairro) e já enviar a faixa de preço. 

- Enviar 3 opções de pacote (Aula 4.8) e 2 horários para escolher. 

- Mostrar prova real: avaliações do Google e fotos de antes e depois autorizadas. 

- Seguir o acompanhamento de quem não fechou (Aula 4.9). 

- Pedir o sinal (por exemplo, 20% por Pix) para confirmar a agenda e reduzir faltas. 

#### **Alavancas de negócio**

- Combos e adicionais que sobem o ticket médio (Aula 3.9): o mesmo CAC passa a ser diluído em um serviço maior. 

- Recompra e indicação: um cliente satisfeito volta em 6 a 12 meses sem custo de anúncio. 

- Rotas agrupadas: dê preferência a bairros próximos, reduzindo o custo de deslocamento.$c$, 3, false, 10);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.12: Remarketing$c$, $c$Remarketing é mostrar novos anúncios para quem já interagiu com a sua marca e ainda não contratou. Para quem está começando, ele costuma custar menos por conversa que o público frio, porque a pessoa já conhece você. $c$, $c$Remarketing é mostrar novos anúncios para quem já interagiu com a sua marca e ainda não contratou. Para quem está começando, ele costuma custar menos por conversa que o público frio, porque a pessoa já conhece você. 

#### **Públicos de remarketing úteis**

|Público|Quem entra|Anúncio sugerido|
|---|---|---|
|Interação no Instagram|Quem visitou o perfil, curtiu, comentou, salvou ou enviou mensagem|Prova social e oferta com prazo|
|Interação na Página do|Quem interagiu com a Página ou|Depoimento e vagas da|
|Facebook|com anúncios|semana|
|Visualizações de vídeo|Quem assistiu a pelo menos metade do vídeo|Antes e depois e chamada para o WhatsApp|
|Lista de clientes|Telefones ou e-mails de clientes antigos, enviados com base legal|Revisão semestral e indicação com crédito|
|Público semelhante|Pessoas parecidas com os seus clientes, criadas a partir de uma lista|Anúncio principal em uma nova região|

#### **Como montar (resumo)**

1. No Gerenciador de Anúncios, vá em Públicos e crie um **público personalizado** a partir de Instagram, Página ou vídeo. 

2. Defina o período de retenção (por exemplo, 30 a 90 dias). 

3. Crie um conjunto de anúncios de remarketing com orçamento pequeno, cerca de 10% a 20% do total do mês. 

4. Use um anúncio diferente do principal: mostre prova social, avaliações ou um bônus com prazo. 

5. Mantenha o destino em conversa no WhatsApp. 

6. Exclua dos anúncios para público frio quem já virou cliente, para não pagar por quem já comprou. 

**Lista de clientes e o seu cadastro.** Ao subir uma lista de contatos para a Meta, use apenas dados de pessoas que concordaram em receber comunicação sua, em respeito à Lei Geral de Proteção de Dados (LGPD). A Meta exige uma quantidade mínima de contatos para criar públicos semelhantes (em geral, na casa de 100). Confira os requisitos atuais na Central de Ajuda da Meta. 

**Remarketing de quem não fechou.** Em paralelo ao anúncio, mantenha a sequência de mensagens da Aula 4.9: o anúncio lembra a marca, e a mensagem no WhatsApp resolve a dúvida.$c$, 3, false, 11);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 5.13: Como escalar sem perder o controle$c$, $c$Escalar é gastar mais mantendo o custo por cliente dentro do limite. Antes de aumentar o orçamento, confira se a sua agenda aguenta. $c$, $c$Escalar é gastar mais mantendo o custo por cliente dentro do limite. Antes de aumentar o orçamento, confira se a sua agenda aguenta. 

#### **Capacidade de atendimento (exemplo)**

- Seu tempo disponível: 140 horas por mês (Módulo 3), em serviços de cerca de 3 horas e 30 minutos com deslocamento. Capacidade: cerca de 40 sofás por mês. 

- Para 40 clientes com 15% de conversão, são cerca de 267 conversas. 

- A R$ 8,33 por conversa, isso significa cerca de R$ 2.224 por mês em anúncios, perto de R$ 74 por dia. 

- Acima disso, você precisa de uma segunda equipe, de horários extras ou de uma lista de espera com preço mais alto. 

Se você está sozinho e a agenda já está cheia, aumentar anúncio só gera fila, desgaste e reclamação. 

#### **Condições para aumentar o orçamento**

1. O CAC ficou abaixo do máximo por 7 dias seguidos. 

2. Você respondeu em menos de 10 minutos na maior parte das conversas. 

3. A agenda tem espaço nas próximas 2 semanas. 

4. Você já tem um criativo reserva para quando o atual cansar. 

#### **Três formas de escalar**

|Forma|Como fazer|Cuidado|
|---|---|---|
|Vertical|Aumentar o orçamento do conjunto em até 20% a cada 48 a 72 horas|Aumentos bruscos podem reiniciar o aprendizado e subir o custo|
|Horizontal|Duplicar o conjunto vencedor para outra região, outro público ou outro serviço (colchão, carpete, impermeabilização)|Cada novo conjunto divide o orçamento e precisa de dados|
|De criativos|Criar versões novas do anúncio campeão (outro gancho, outro depoimento)|Mudança grande em um anúncio campeão pode derrubar o resultado: duplique antes de editar|

#### **Quando adicionar outros serviços e canais**

- Colchão, carpete e impermeabilização como anúncios próprios. 

- Imobiliárias, hospedagem e empresas: campanhas B2B de menor volume e maior valor, com contratos recorrentes. 

- Google Meu Negócio e anúncios locais no Google como segundo canal, quando o Meta estiver estável. 

O Módulo 7 mostra o limite do MEI e como contratar e organizar uma equipe.$c$, 3, false, 12);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Plano dos primeiros 30 dias de anúncios$c$, $c$DiasO que fazerMeta$c$, $c$|Dias|O que fazer|Meta|
|---|---|---|
|1 a 3|Criar a Página, o portfólio e a conta de anúncios;|Estrutura pronta|
||testar o WhatsApp||
|4 a 7|Gravar 3 vídeos e tirar 5 fotos reais; subir a campanha com R$ 30 por dia e 3 criativos|Campanha publicada e testada|
|8 a 14|Responder todas as conversas; registrar clientes; não mexer na campanha|Primeiros dados e fechamentos|
|15 a 21|Pausar o pior criativo; duplicar o melhor com uma variação; criar o remarketing com 10% do orçamento|Custo por conversa estável|
|22 a|Calcular o CAC; decidir entre manter, escalar|Decisão com número|
|30|20% ou testar outro público||$c$, 3, false, 13);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 5$c$, $c$- Crie a Página, o Instagram profissional e o portfólio empresarial. $c$, $c$- Crie a Página, o Instagram profissional e o portfólio empresarial. 

- Crie a conta de anúncios e configure o pagamento e o limite de gasto. 

- Calcule o seu CAC máximo e o custo máximo por conversa, com a sua contribuição por serviço. 

Grave 3 vídeos reais seguindo o roteiro da Aula 5.8. 

- Publique a primeira campanha para WhatsApp e teste o fluxo em outro celular. 

- Comece o registro de testes e a rotina semanal de 30 minutos. 

Monte o público de remarketing de quem interagiu com o seu Instagram. 

#### **Autoavaliação**

1. Por que o objetivo “curtidas” não serve para conseguir orçamentos? Resposta: ele otimiza curtidas e comentários, não conversas nem clientes. 

2. Como calcular o CAC? Resposta: valor gasto dividido pelo número de clientes fechados (ou custo por conversa dividido pela taxa de conversão da conversa em cliente). 

3. Quanto devo aumentar o orçamento de uma vez? Resposta: em geral até 20% a cada 48 a 72 horas. 

4. Por que antes de escalar devo olhar a agenda? Resposta: porque, sem capacidade de atender, mais conversas só geram fila e perda de qualidade. 

5. Posso mostrar um antes e depois gerado por IA? Resposta: não; resultado precisa ser real. 

**Fontes:** [Meta: anúncios de clique para o WhatsApp,](https://whatsappbusiness.com/pt-br/products/create-ads-that-click-to-whatsapp/) [Meta: estratégias de geração de leads](https://whatsappbusiness.com/pt-br/resources/resource-library/lead-generation-strategies-smb-whatsapp/) [com WhatsApp,](https://whatsappbusiness.com/pt-br/resources/resource-library/lead-generation-strategies-smb-whatsapp/) [Meta: guia de remarketing, Meta: novidades em anúncios, outubro de](https://whatsappbusiness.com/pt-br/blog/remarketing-ads-guide/) [2026,](https://about.fb.com/br/news/2026/10/advertising-week-new-york-2026-novas-capacidades-de-ia-para-guiar-campanhas-e-alcancar-clientes/) [Trafius: orçamento mínimo e fase de aprendizado,](https://trafius.com.br/blog/orcamento-minimo-pra-rodar-meta-ads-em-2026) [Trafius: escolha de público,](https://trafius.com.br/blog/como-escolher-publico-alvo-meta-ads) 

[Nuvemshop: conta de anúncios. Os números de custo do módulo são exemplos de cálculo,](https://atendimento.nuvemshop.com.br/pt_BR/como-criar-uma-conta-de-anuncios-no-facebook) não referências de mercado.$c$, 3, false, 14);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 6: Atendimento, agenda e pós-venda$c$, $c$O bom atendimento transforma uma conversa em serviço agendado, e o pós-venda transforma o serviço em avaliação, indicação e recompra. Este módulo entrega os scripts, o modelo de agenda semanal e a rotina de pós-venda que sustentam a empresa sem depender só de anúncios.$c$, '/images/modulo-6.jpg', 6) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.1: Princípios de atendimento$c$, $c$O cliente escolhe quem responde rápido, explica com clareza e passa segurança. Quatro regras valem para toda conversa. $c$, $c$O cliente escolhe quem responde rápido, explica com clareza e passa segurança. Quatro regras valem para toda conversa. 

1. **Velocidade.** Responda em até 5 minutos em horário comercial. Fora dele, use a mensagem de ausência e responda na primeira hora do dia seguinte. 

2. **Clareza.** Diga o que está incluso, o preço, o tempo de execução e o tempo de secagem antes de o cliente perguntar. 

3. **Honestidade.** Informe o que a higienização pode e não pode resolver (manchas antigas, desbotamento, queimaduras). Prometa melhora visível, nunca perfeição. 

4. **Registro.** Anote tudo: nome, endereço, peça, tecido, fotos, preço combinado, data e observações. Use as etiquetas do WhatsApp Business (Aula 4.4) e uma planilha simples de clientes (Materiais de apoio). 

**Tom de voz.** Educado, direto e acolhedor. Use o nome do cliente, frases curtas e no máximo um emoji por mensagem. Evite jargão técnico: diga “extração de água suja” em vez de nomes de produto.$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.2: Scripts de WhatsApp$c$, $c$Adapte os modelos ao seu jeito e salve como respostas rápidas. Substitua o que estiver entre colchetes. $c$, $c$Adapte os modelos ao seu jeito e salve como respostas rápidas. Substitua o que estiver entre colchetes. 

**1. Mensagem de lançamento para conhecidos** (envie individualmente, a 30 pessoas, nunca em lista de transmissão para quem não conhece você) 

Oi, [Nome]! Tudo bem? Abri a [Empresa], higienização profissional de sofás, colchões e poltronas aqui em [cidade]. 

Estou com vagas para esta semana e uma condição especial de lançamento: [oferta]. Se você ou alguém que conhece precisar, me chama que eu envio o orçamento sem compromisso. 

#### **2. Primeiro contato (saudação automática ou resposta rápida)**

Olá! Aqui é da [Empresa], higienização de estofados. Obrigado pelo contato! Para enviar o seu orçamento, me conta: 

- 1) Qual peça (sofá, colchão, poltrona, cadeira, carpete)? 

- 2) Quantos lugares ou qual tamanho? 

- 3) Qual o seu bairro? 

Se puder, mande 2 ou 3 fotos, uma delas mostrando as manchas. 

#### **3. Envio do orçamento**

[Nome], obrigado pelas fotos! Para o seu [peça] ([tecido]), o serviço fica assim: 

- Básico (higienização completa): R$ [__] 

- Completo (+ tratamento antiácaros): R$ [__] 

- Premium (+ impermeabilização): R$ [__] 

- O serviço leva cerca de [__] horas e a secagem completa de 4 a 12 horas, conforme o tecido e o clima. 

Tenho vaga na [dia] às [horário] ou na [dia] às [horário]. Qual prefere? 

#### **4. Confirmação do agendamento**

Perfeito, [Nome]! Agendado para [dia, data] às [horário], no endereço [__]. Valor combinado: R$ [__] (Pix, cartão ou dinheiro, no fim do serviço). Para reservar o horário, peço um sinal de [__] por Pix: [chave]. 

Vou avisar quando sair para o seu endereço. Qualquer imprevisto, me avise com antecedência. 

#### **5. Lembrete na véspera**

Oi, [Nome]! Amanhã estou aí às [horário] para a higienização do seu [peça]. Se puder, deixe o espaço livre e a tomada acessível. Até lá! 

#### **6. Aviso de saída**

Oi, [Nome]! Estou saindo agora e chego em cerca de [__] minutos. Obrigado! 

**Perguntas de qualificação úteis.** Tem pets ou crianças? Há manchas de urina, óleo, tinta ou comida? O estofado é impermeabilizado? Qual o tecido (se souber)? Há elevador ou escada? Há vaga para o carro ou ponto de energia?$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.3: Agenda e rotas$c$, $c$Uma agenda bem desenhada reduz o tempo parado e o custo de deslocamento. Reserve blocos fixos para serviço, para administração e para a secagem entre atendimentos. $c$, $c$Uma agenda bem desenhada reduz o tempo parado e o custo de deslocamento. Reserve blocos fixos para serviço, para administração e para a secagem entre atendimentos. 

#### **Modelo de semana (exemplo para 10 serviços, alinhado aos cálculos do Módulo 3)**

|Dia|Manhã (8h30 às 12h)|Tarde (13h30 às 17h)|
|---|---|---|
|Segunda|Serviço 1|Serviço 2|
|Terça|Serviço 3|Serviço 4|
|Quarta|Serviço 5|Administrativo: orçamentos, redes, compras, manutenção|
|Quinta|Serviço 6|Serviço 7|
|Sexta|Serviço 8|Serviço 9|
|Sábado|Serviço 10 (opcional)|Livre|

#### **Regras de agenda**

- **Agrupe por região.** Marque bairros próximos no mesmo dia (“dia de rota”). Informe no orçamento: “Na terça atendo o bairro X”. 

- **Deixe folga.** Coloque 30 a 45 minutos entre serviços para trânsito, atraso e carregar o equipamento. 

- **Sofá primeiro, de manhã.** A secagem leva horas: quanto mais cedo você termina, mais cedo o cliente pode usar a peça. 

- **Peça sinal** (por exemplo, 20% por Pix) para reservar o horário e reduzir faltas. 

- **Confirme na véspera** e registre a confirmação. 

- **Política de remarcação:** aviso com 24 horas de antecedência sem custo; em menos que isso, o sinal pode ser usado como crédito. 

- **Agenda digital.** Use o Google Agenda (gratuito) com o endereço, o telefone, o serviço e o valor em cada evento, e alertas 1 dia e 1 hora antes.$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.4: O dia do serviço, do início ao fim$c$, $c$Antes de sair de casa$c$, $c$#### **Antes de sair de casa**

Revise o endereço, a peça e o tecido registrados 

Confira equipamento, extensão, mangueiras e tanques 

Confira produtos, frascos identificados e EPIs 

Leve lona, panos, calços, ventiladores e câmera ou celular carregado 

Envie o aviso de saída 

#### **Na casa do cliente**

1. Cumprimente, apresente-se e confirme o serviço e o valor. 

2. Faça a vistoria com o cliente: tecido, manchas, defeitos prévios, fotos de antes. 

3. Explique os riscos e peça a assinatura do **termo de ciência** (modelo nos Materiais de apoio), principalmente em casos com manchas antigas, tecido delicado ou rasgos. 

4. Execute o processo da Aula 1.8, fotografando o antes, o durante e o depois. 

5. Explique a secagem: o estofado fica úmido por algumas horas e não deve ser usado até secar por completo. 

6. Mostre o resultado ao cliente, receba o pagamento e agradeça. 

#### **Orientações de cuidado ao cliente (para entregar em texto ou mensagem)**

Cuidados após a higienização: 

- Aguarde a secagem completa antes de sentar ou cobrir o estofado (4 a 12 horas, conforme o tecido e o clima). 

- Mantenha a janela aberta ou um ventilador ligado. 

- Não coloque lençóis, mantas ou protetores enquanto estiver úmido. 

- Se aparecer alguma marca ou cheiro nas próximas 48 horas, me chame pelo WhatsApp com uma foto. 

- Recomendo nova higienização a cada 6 a 12 meses, ou antes, se houver pets e crianças.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.5: Pós-venda e avaliações$c$, $c$O pós-venda custa quase nada e gera o que o anúncio não consegue: confiança e novos clientes. Siga a sequência abaixo. $c$, $c$O pós-venda custa quase nada e gera o que o anúncio não consegue: confiança e novos clientes. Siga a sequência abaixo. 

|Quando|Ação|Mensagem|
|---|---|---|
|Mesmo dia, 2 a 3 horas depois|Confirmar se tudo está certo|“Oi, [Nome]! Como ficou o seu sofá? Se houver qualquer dúvida sobre a secagem, me chame.”|
|Dia seguinte|Perguntar sobre o resultado e pedir a avaliação|Modelo abaixo|
|7 dias depois|Pedir indicação|“[Nome], fico feliz que tenha gostado. Se conhecer alguém que precise, indique: a pessoa e você ganham R$ 20 de crédito.”|
|6 meses depois|Oferecer nova higienização|“Faz 6 meses desde a última higienização. Quer reservar uma revisão com condição especial?”|

#### **Pedido de avaliação no Google (modelo)**

Oi, [Nome]! Que bom que gostou do resultado. Sua opinião ajuda outras famílias a nos encontrar. Pode deixar uma avaliação rápida no Google? É só tocar aqui: [link da avaliação]. Muito obrigado! 

Para obter o link, abra o seu perfil no Google Meu Negócio e copie o link de pedido de avaliação. Responda toda avaliação em até 48 horas. Diante de uma avaliação negativa, agradeça, reconheça o problema, ofereça solução em privado e nunca discuta em público. Peça avaliações a quem realmente foi atendido e não ofereça pagamento em troca de nota. 

**Depoimentos e fotos.** Peça autorização por escrito para usar fotos e depoimentos. Sem autorização, não publique.$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.6: Reclamações e garantia$c$, $c$Uma reclamação bem resolvida costuma fortalecer o relacionamento. Responda rápido e com método. $c$, $c$Uma reclamação bem resolvida costuma fortalecer o relacionamento. Responda rápido e com método. 

1. **Ouça** sem interromper e agradeça o aviso. 

2. **Peça fotos** e o horário em que o problema apareceu. 

3. **Reavalie.** Em caso de retorno da mancha, de marca de água (auréola) ou de cheiro, volte ao local, seque novamente e repita o tratamento localizado. 

4. **Explique** a causa (por exemplo, sujeira da espuma que sobe ao secar) e o que foi feito. 

#### 5. **Registre** o caso e o que mudaria no processo.

**Política de garantia (modelo).** Se uma mancha tratada voltar em até 7 dias, voltamos sem custo para reavaliar e repetir o tratamento. A garantia não cobre danos pré-existentes, desbotamento, manchas antigas ou sujeira nova. 

**Casos de dano.** Se o dano for responsabilidade do serviço, assuma, documente e negocie a solução (reparo, desconto ou reembolso). Seguro de responsabilidade civil e termo de ciência reduzem o risco. O Código de Defesa do Consumidor prevê prazos para reclamar de vícios do serviço (art. 26, de 30 dias para serviço não durável, contados do fim do serviço); este curso não substitui um advogado.$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.7: Recompra e fidelização$c$, $c$Ter a base de clientes organizada vale mais que qualquer anúncio. A cada serviço, registre os dados essenciais e programe o próximo contato. $c$, $c$Ter a base de clientes organizada vale mais que qualquer anúncio. A cada serviço, registre os dados essenciais e programe o próximo contato. 

#### **Planilha de clientes (campos)**

|Campo|Exemplo|
|---|---|
|Nome e telefone|Maria Silva, (11) 90000-0000|
|Bairro e endereço|Centro, Rua X, 100|
|Serviço, data e valor|Sofá 3 lugares, 10/01, R$ 190|
|Tecido e observações|Suede cinza, pet na casa|
|Origem do cliente|Instagram, indicação, panfleto|
|Próximo contato|10/07 (6 meses)|
|Avaliação|5 estrelas, pediu indicação|

#### **Formas de fidelização**

- **Plano de manutenção:** revisão semestral com preço especial (por exemplo, 10% de desconto) e prioridade de agenda. 

- **Calendário de datas:** lembretes antes de festas, volta às aulas e mudanças. 

- **Indicação premiada:** R$ 20 de crédito para quem indica e para o indicado, após o serviço pago (Aula 3.8). 

- **Clientes recorrentes B2B:** contratos com imobiliárias, hospedagens e escritórios, com agenda fixa mensal ou trimestral. 

- **Cartão de visita com QR code** do WhatsApp entregue após o serviço. 

**LGPD (cuidado com os dados).** Use os dados dos clientes só para o serviço, o contato e a comunicação combinada, guarde em local seguro e atenda a pedidos de exclusão. Peça autorização para enviar ofertas e novidades.$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 6.8: Indicadores de atendimento$c$, $c$IndicadorComo calcularMeta de referência (exemplo)$c$, $c$|Indicador|Como calcular|Meta de referência (exemplo)|
|---|---|---|
|Tempo de primeira resposta|Tempo até a primeira resposta|Até 5 minutos em horário comercial|
|Taxa de orçamento|Orçamentos enviados ÷ conversas|50% ou mais|
|Taxa de fechamento|Serviços fechados ÷ orçamentos|30% ou mais|
|Taxa de faltas|Faltas e cancelamentos ÷ agendados|Menos de 5%|
|Nota média|Média das avaliações|4,8 ou mais|
|Recompra|Clientes que voltaram ÷ clientes atendidos|Meta crescente a cada ano|
|Indicação|Clientes vindos de indicação ÷ total|20% ou mais em 6 meses|

As metas são pontos de partida para o planejamento. Meça os seus números por 3 meses antes de fixar metas definitivas.$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 6$c$, $c$- Salve os 6 scripts como respostas rápidas no WhatsApp Business. $c$, $c$- Salve os 6 scripts como respostas rápidas no WhatsApp Business. 

- Monte a sua agenda semanal no Google Agenda com blocos de serviço, administração e folga. 

- Escreva o seu texto de cuidados pós-serviço e a sua política de garantia. 

- Crie o link de avaliação do Google e envie o primeiro pedido. 

- Monte a planilha de clientes e registre os 3 primeiros serviços. 

- Programe os lembretes de 6 meses para cada cliente. 

#### **Autoavaliação**

1. Qual é o prazo de resposta recomendado para uma nova conversa? Resposta: até 5 minutos em horário comercial. 

2. Por que agrupar clientes por região no mesmo dia? Resposta: reduz o deslocamento e libera horas na agenda. 

3. Quando pedir a avaliação ao cliente? Resposta: depois de confirmar que ele ficou satisfeito, geralmente no dia seguinte. 

4. O que fazer quando a mancha volta? Resposta: voltar, secar, repetir o tratamento localizado e registrar o caso.$c$, 3, false, 8);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Módulo 7: Administração, finanças e crescimento$c$, $c$Quem fatura bem e não controla o dinheiro continua pobre. Este módulo transforma você em gestor: formalização, contas separadas, painel financeiro, metas, equipe, novos serviços e um plano de 12 meses. Os números usam os mesmos exemplos do Módulo 3 (sofá de 3 lugares a R$ 190, contribuição de R$ 146,20 por sofá, custos fixos de R$ 600 e retirada de R$ 4.000).$c$, '/images/modulo-7.jpg', 7) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.1: Formalização como MEI$c$, $c$O Microempreendedor Individual (MEI) é a forma mais barata de começar legalmente. Com o CNPJ você emite nota fiscal para empresas, compra no atacado, abre conta PJ, usa maquininha com taxa de empresa e conta com os benefícios do INSS. $c$, $c$O Microempreendedor Individual (MEI) é a forma mais barata de começar legalmente. Com o CNPJ você emite nota fiscal para empresas, compra no atacado, abre conta PJ, usa maquininha com taxa de empresa e conta com os benefícios do INSS. 

#### **Regras principais (confirme sempre no Portal do Empreendedor)**

- Faturamento de até **R$ 81.000 por ano** (média de R$ 6.750 por mês). No ano de abertura, o limite é proporcional: R$ 6.750 vezes o número de meses de atividade, contando o mês de abertura. 

- Sem sócio e sem ser titular, sócio ou administrador de outra empresa. 

- No máximo **1 funcionário** , que ganhe 1 salário mínimo ou o piso da categoria. 

- Atividade permitida na lista do MEI. Para higienização de estofados, a ocupação é **lavador de estofado e sofá independente** (CNAE 9609-2/99). Se você também reformar estofados, inclua a ocupação **estofador** (CNAE 9529-1/05). 

#### **Passo a passo para abrir (gratuito)**

1. Tenha uma conta **gov.br** de nível prata ou ouro. 

2. Entre no Portal do Empreendedor e escolha **Quero ser MEI** . 

3. Informe os seus dados, o endereço e a ocupação principal (e as secundárias, se houver). 

4. Conclua a inscrição. O **CNPJ** e o **CCMEI** (certificado) saem na hora. 

5. Consulte a prefeitura sobre alvará ou licença de funcionamento. Muitas atividades de baixo risco são dispensadas, mas a regra muda de cidade para cidade. 

6. Abra uma **conta PJ** e use a chave Pix do CNPJ. 

#### **Quanto custa em 2026**

|Item|Valor|
|---|---|
|INSS (5% do salário mínimo de R$ 1.621)|R$ 81,05|
|ISS (imposto municipal sobre serviços)|R$ 5,00|
|**DAS-MEI mensal (prestação de serviços)**|**R$ 86,05**|

O DAS vence **todo dia 20** e é pago pelo aplicativo do MEI ou pelo PGMEI. Ele é reajustado quando o salário mínimo muda (todo janeiro), então confira o valor do ano. Inclua o DAS nos custos fixos do Módulo 3 se ainda não estiver lá. 

#### **Obrigações**

- Pagar o DAS todo mês. Atraso por muitos meses pode levar ao cancelamento do CNPJ. 

- Entregar a **declaração anual (DASN-SIMEI)** até **31 de maio** do ano seguinte. 

- Preencher o **relatório mensal de receitas brutas** e guardar as notas fiscais de compras. 

- Emitir nota fiscal de serviço para clientes **empresas** (imobiliárias, hotéis, escritórios). Para pessoas físicas ela é dispensada, mas emita se o cliente pedir. Confira com a prefeitura se você emite pelo emissor nacional de NFS-e ou pelo sistema municipal. 

#### **Ao crescer: o que acontece se passar do limite**

- Passou até 20% do limite (até R$ 97.200 em um ano inteiro): você paga a diferença e passa a ser microempresa (ME) no **ano seguinte** . 

- Passou mais de 20%: a mudança vale **retroativamente desde janeiro** do mesmo ano, com impostos a recolher sobre o que excedeu. 

Por isso, acompanhe o faturamento acumulado todo mês (Aula 7.4) e converse com um contador antes de chegar perto do limite.$c$, 4, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.2: Separando as finanças: contas e potes$c$, $c$O erro mais comum é misturar o dinheiro da casa com o da empresa. A regra é simples: todo pagamento de cliente entra na conta PJ, e você só tira o seu salário (a retirada) em dia fixo . $c$, $c$O erro mais comum é misturar o dinheiro da casa com o da empresa. A regra é simples: **todo pagamento de cliente entra na conta PJ, e você só tira o seu salário (a retirada) em dia fixo** . 

#### **Os potes da empresa**

|Pote|Para que serve|Como alimentar|
|---|---|---|
|Operação|Produtos, combustível, taxas, manutenção corrente|Custos variáveis do mês (no exemplo, cerca de 23% do preço de R$ 190)|
|Impostos|DAS-MEI|Separe R$ 86,05 no começo do mês e pague até o dia 20|
|Fixos|Internet, celular, divulgação, contador, seguros|Os R$ 600 do Módulo 3|
|Retirada|O seu salário|R$ 4.000 em data fixa (por exemplo, dia 5) ou R$ 1.000 por semana|
|Reserva de equipamentos|Trocar extratora, mangueira, bomba e kit de bicos|2% a 3% do faturamento|
|Reserva de emergência|Meses fracos, quebra, doença|Primeira meta: R$ 4.600 (1 mês de custos fixos e retirada). Meta final: R$ 13.800 (3 meses)|

#### **Boas práticas**

- Pague as contas da empresa só pela conta PJ e as da casa só pela conta pessoal. 

- Use um app ou planilha para lançar toda entrada e toda saída **no mesmo dia** . 

- Guarde comprovantes e notas de compra (produtos, equipamentos, combustível). 

- Peça o recibo ou a nota para clientes empresas e envie por e-mail. 

- Nunca pague conta pessoal com o dinheiro dos potes de reserva, a não ser por emergência registrada.$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.3: Fluxo de caixa e painel financeiro mensal$c$, $c$Todo fim de mês, preencha o painel abaixo (30 a 60 minutos). Ele diz se você ganhou dinheiro de verdade. $c$, $c$Todo fim de mês, preencha o painel abaixo (30 a 60 minutos). Ele diz se você ganhou dinheiro de verdade. 

#### **Exemplo com 40 serviços de R$ 190**

|Linha|Cálculo|Valor|
|---|---|---|
|Faturamento|40 × R$ 190|R$ 7.600|
|Custos variáveis|40 × R$ 43,80|R$ 1.752|
|**Contribuição**|40 × R$ 146,20|**R$ 5.848**|
|Custos fixos|Inclui R$ 300 de divulgação|R$ 600|
|Anúncios acima de R$ 300|Exemplo de R$ 900 de anúncios (Módulo 5) menos R$ 300 já reservados|R$ 600|
|Retirada|Seu salário|R$ 4.000|
|**Sobra do mês**|5.848 − 600 − 600 − 4.000|**R$ 648**(8,5% do faturamento)|

Sem os R$ 600 de anúncios extras, a sobra seria de R$ 1.248 (16,4% do faturamento). A sobra paga as reservas de equipamentos e de emergência. Se ela ficar negativa, você está tirando mais do que a empresa produz. 

#### **Painel de indicadores do mês**

|Indicador|Como calcular|Para que serve|
|---|---|---|
|Faturamento|Soma dos serviços recebidos|Acompanhar o limite do MEI|
|Número de|Contagem|Medir volume|
|serviços|||
|Ticket médio|Faturamento ÷ serviços|Ver se combos e adicionais funcionam|
|Custo por cliente novo|Anúncios e brindes ÷ clientes novos|Saber se o marketing compensa (Módulo 5)|
|Margem de contribuição|Contribuição ÷ faturamento|Perceber aumento de custo|
|Sobra do mês|Contribuição − fixos − anúncios extras − retirada|Ver o lucro real|
|Ocupação da agenda|Horas de serviço ÷ 140 horas|Saber a hora de crescer|
|Recompra e indicação|Clientes que voltaram ou indicaram ÷ atendidos|Medir fidelização|

No exemplo, 40 sofás de 3 lugares ocupam cerca de 120 das 140 horas do mês, ou seja, 86% de ocupação. Acima de 85% por 3 meses seguidos, é hora de pensar em ajuda (Aula 7.5) ou em subir os preços. 

**Reajuste de preços.** Recalcule a tabela do Módulo 3 a cada 6 meses ou sempre que os custos subirem 5% ou mais (produtos, combustível, salário mínimo). Avise os clientes com antecedência de alguns dias e mantenha o preço antigo para serviços já orçados.$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.4: Metas, limite do MEI e degraus de crescimento$c$, $c$Meta boa tem número e prazo: faturamento = serviços × ticket médio . Com ticket de R$ 190, cada degrau pede: $c$, $c$Meta boa tem número e prazo: **faturamento = serviços × ticket médio** . Com ticket de R$ 190, cada degrau pede: 

|Degrau|Faturamento mensal|Serviços por mês|Estrutura|Enquadramento|
|---|---|---|---|---|
|1|R$ 5.130|27|Você sozinho|MEI (R$ 61.560 por ano)|
|2|R$ 7.600|40|Você, agenda cheia|Passa de R$ 81.000: R$ 91.200 por ano, 12,6% acima do limite|
|3|R$ 10.070|53|Você + 1 auxiliar|ME no Simples Nacional|
|4|R$ 20.140|106|2 equipes|ME no Simples Nacional, com contador|

**Atenção ao degrau 2.** No exemplo do Módulo 3, o ponto de equilíbrio é de 32 serviços por mês (R$ 6.080, ou R$ 72.960 por ano). Com mais de cerca de 35 sofás de R$ 190 por mês, você passa dos R$ 6.750 de média mensal do MEI. Dois caminhos: 

1. **Planejar a mudança para ME** com o contador antes de estourar o limite. O contador define a atividade, o anexo e o custo do Simples Nacional para o seu caso. 

2. **Subir o ticket médio** com combos, adicionais e preços melhores em vez de só aumentar o número de serviços. Você fatura o mesmo com menos horas. 

**Controle do limite.** Some o faturamento acumulado do ano todo mês e compare com R$ 6.750 vezes o número de meses de atividade. Se passar de 80% do limite antes de setembro, procure o contador.$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.5: Equipe e liderança$c$, $c$Contratar não é para quem tem a agenda cheia só por um mês. Contrate quando a ocupação ficar acima de 85% por 3 meses seguidos e houver demanda (orçamentos na fila, clientes esperando vaga). $c$, $c$Contratar não é para quem tem a agenda cheia só por um mês. Contrate quando a ocupação ficar acima de 85% por 3 meses seguidos **e** houver demanda (orçamentos na fila, clientes esperando vaga). 

#### **Custo de um auxiliar (estimativa)**

|Item|Valor|
|---|---|
|Salário mínimo de 2026|R$ 1.621,00|
|Encargos do MEI: 3% de INSS patronal + 8% de FGTS (11%)|R$ 178,31|
|**Subtotal**|**R$ 1.799,31**|
|Transporte e alimentação (estimativa)|R$ 400,00|
|**Custo mensal estimado**|**R$ 2.199,31**|

Com a contribuição de R$ 146,20 por sofá, o auxiliar se paga com cerca de **16 serviços adicionais por mês** (2.199,31 ÷ 146,20 = 15,04, arredondado para cima). Ele deve viabilizar serviços que você não faria sozinho, não só dividir os que já faz. Com 56 serviços por mês (40 + 16), o faturamento passa a ser de cerca de R$ 10.640, o que leva à mudança para ME (degrau 3). 

#### **Formas de contratar**

- **Funcionário registrado.** O MEI pode ter 1. O registro é feito no eSocial e exige contrato, controle de jornada, férias e 13º salário. 

- **Prestador autônomo.** Pagamento por serviço, sem subordinação. Se houver rotina fixa, ordens diretas e habitualidade, a Justiça pode reconhecer vínculo. Ouça um contador ou advogado antes. 

- **Parceria com outro profissional** que tenha o próprio CNPJ e a própria agenda, para dividir serviços grandes. 

#### **Treinamento e padrão**

- Faça o auxiliar **acompanhar** 10 serviços antes de executar sozinho. 

- Entregue o passo a passo da Aula 1.8, o checklist do dia (Aula 6.4) e a lista de produtos proibidos para cada tecido. 

- Padronize uniforme, crachá, frases de atendimento e fotos de antes e depois. 

- Confira os 3 primeiros serviços do auxiliar com visita ou fotos. 

**Remuneração e motivação.** Combine o salário com um bônus por qualidade, por exemplo R$ 10 por serviço com avaliação 5 estrelas e sem retorno em 7 dias (exemplo; ajuste ao seu caixa). Elogie em público e corrija em particular.$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.6: Novos serviços e clientes empresariais$c$, $c$Com o negócio estável, cresça em duas direções: mais serviços para o mesmo cliente e clientes que contratam com frequência . $c$, $c$Com o negócio estável, cresça em duas direções: **mais serviços para o mesmo cliente** e **clientes que contratam com frequência** . 

#### **Serviços complementares**

|Serviço|Observação|
|---|---|
|Impermeabilização e proteção de tecido|Adicional de ticket alto (Módulo 3). Exige produto adequado e cura correta|
|Higienização de tapetes, carpetes e cortinas|Usa o mesmo equipamento, com acessórios diferentes|
|Couro e couro sintético|Exige produtos e técnica próprios. Estude e treine antes de vender|
|Higienização automotiva (bancos e forros)|Atende outro público, em outro ritmo. Confirme o CNAE e a ocupação correta no Portal do Empreendedor antes de oferecer|
|Plano de manutenção semestral|Receita recorrente e agenda previsível (Aula 6.7)|
|Venda de protetor e kit de manutenção|Complementa o serviço, mas exige controle de estoque|

#### **Clientes empresariais (B2B)**

- Imobiliárias (entrega de imóveis), hotéis e pousadas, Airbnb, escritórios, clínicas, concessionárias, academias. 

- Vantagens: volume, agenda fixa, pagamento previsto e indicações para outros contratos. 

- Cuidados: exigem **nota fiscal** , prazo de pagamento definido e contrato. 

**Desconto de volume com segurança.** Antes de dar desconto, confira o preço mínimo. No exemplo do sofá, o custo direto é de R$ 153,11. O preço de piso (lucro zero, só pagando as taxas de 3%) é 153,11 ÷ 0,97 = **R$ 157,85** . Um desconto de 10% sobre R$ 190 leva o preço para R$ 171 e deixa R$ 12,76 de lucro líquido (171 − 153,11 − 5,13), ou 7,5% do preço. Só vale a pena se houver **volume recorrente** que compense a margem menor. 

#### **Modelo de proposta para empresas**

PROPOSTA DE PRESTAÇÃO DE SERVIÇOS Cliente: [empresa / CNPJ] Serviços: higienização de [quantidade] [colchões / poltronas / sofás] Frequência: [mensal / trimestral] Valor por unidade: R$ [__] (desconto de volume de [__]%) Pagamento: [PIX / boleto], em até [__] dias após a nota fiscal Garantia: retorno sem custo em até 7 dias para tratamento de manchas tratadas Validade da proposta: [__] dias [Seu nome], [CNPJ], [telefone]$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.7: Proteção do negócio$c$, $c$- Termo de ciência e orçamento assinados. Registre os riscos (manchas antigas, desbotamento, tecidos frágeis) e o que foi combinado. Modelos nos Materiais de apoio. $c$, $c$- **Termo de ciência e orçamento assinados.** Registre os riscos (manchas antigas, desbotamento, tecidos frágeis) e o que foi combinado. Modelos nos Materiais de apoio. 

- **Fotos de antes e depois** de todo serviço, guardadas por no mínimo 6 meses. 

- **Seguro de responsabilidade civil e de equipamentos.** Peça cotação a um corretor. Para quem atende dentro das casas dos clientes, ele protege contra danos acidentais. 

- **Segurança no trabalho.** Use EPIs (luvas, máscara, óculos), ventile o ambiente e nunca misture produtos químicos (Módulo 1). Em caso de intoxicação, o Disque-Intoxicação é **0800 722 6001** . 

- **Dados dos clientes (LGPD).** Colete só o necessário, guarde em local protegido, peça autorização para enviar ofertas e atenda a pedidos de exclusão (Aula 6.7). 

- **Cópia de segurança.** Salve a planilha de clientes e o painel financeiro em nuvem e faça backup mensal. 

- **Manutenção preventiva.** Limpe e revise o equipamento semanalmente. Uma extratora parada custa mais que a revisão.$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.8: Rotina do gestor$c$, $c$Separar o tempo de gerir do tempo de executar evita que o negócio dependa só do seu corpo. $c$, $c$Separar o tempo de gerir do tempo de executar evita que o negócio dependa só do seu corpo. 

|Frequência|Tarefa|Tempo|
|---|---|---|
|Todo dia|Responder conversas, confirmar agenda, lançar entradas e saídas|30 min|
|Toda semana (bloco administrativo, Aula 6.3)|Orçamentos, follow-up (Aula 4.9), anúncios (Módulo 5), compras, manutenção|3 a 4 h|
|Todo mês|Painel financeiro, DAS, relatório de receitas, reserva, reajustes|1 h|
|A cada 6 meses|Revisão de preços, de metas e do plano de crescimento|2 h|
|Todo ano|DASN-SIMEI (até 31 de maio) e conversa com o contador|2 h|$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Aula 7.9: Plano de 12 meses$c$, $c$PeríodoFocoMetas de referência$c$, $c$|Período|Foco|Metas de referência|
|---|---|---|
|Meses 1 a 3|Formalizar, montar a tabela, conquistar os primeiros 50 clientes (Módulo 4)|MEI aberto, conta PJ, painel mensal, 50 clientes|
|Meses 4 a 6|Anúncios com orçamento controlado (Módulo 5), avaliações, plano de manutenção|100 clientes, 20 avaliações, custo por cliente medido|
|Meses 7 a 9|Parcerias e clientes empresariais, aumento de ticket médio, reajuste de preços|2 contratos B2B, ticket médio acima de R$ 190|
|Meses 10 a 12|Contratar auxiliar se a ocupação passar de 85%, migrar para ME se necessário, novo serviço|Reserva de R$ 4.600, plano do ano seguinte|

Estas metas são pontos de partida. Ajuste ao tamanho da sua cidade e ao tempo que você tem disponível.$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Exercícios e autoavaliação do Módulo 7$c$, $c$Abra o MEI ou confirme que o seu cadastro está em dia, e anote as datas do DAS (dia 20) e da DASN-SIMEI (31 de maio). $c$, $c$Abra o MEI ou confirme que o seu cadastro está em dia, e anote as datas do DAS (dia 20) e da DASN-SIMEI (31 de maio). 

Abra a conta PJ e defina o dia e o valor da sua retirada. 

Monte os potes e defina o valor mensal de cada um. 

- Preencha o painel financeiro do último mês (ou de um mês estimado) e calcule a sua sobra. 

- Calcule em que mês você chegaria a R$ 81.000 no seu ritmo atual de serviços. 

- Calcule o preço de piso de um serviço seu (custo direto ÷ 0,97) e anote até quanto de desconto você aguenta. 

Escreva o seu plano de 12 meses com metas por trimestre. 

#### **Autoavaliação**

1. Qual é o limite anual de faturamento do MEI e qual é a média mensal? Resposta: R$ 81.000 por ano, ou R$ 6.750 por mês. 

2. Por que separar as contas PF e PJ? Resposta: para saber o lucro real, controlar o limite do MEI e não gastar a reserva da empresa. 

3. Com ticket de R$ 190, quantos serviços por mês passam o limite do MEI? Resposta: mais de cerca de 35 (R$ 6.750 ÷ R$ 190 = 35,5). 

4. Quando contratar um auxiliar? Resposta: quando a ocupação passar de 85% por 3 meses seguidos e houver demanda para cerca de 16 serviços a mais por mês. 

5. Como saber o preço mínimo de um serviço? Resposta: dividir o custo direto por (1 − taxas), no exemplo 153,11 ÷ 0,97 = R$ 157,85. 

**Fontes e observações.** Regras do MEI, DAS, limites e prazos: Portal do Empreendedor, Receita Federal (PGMEI e DASN-SIMEI) e Lei Complementar nº 123/2006. O salário mínimo de R$ 1.621 e o DAS de R$ 86,05 são os valores de 2026 e mudam todo ano. Os valores de equipe, anúncios, reservas e metas são exemplos de cálculo, não referências de mercado. Este curso não substitui a orientação de um contador ou de um advogado.$c$, 3, false, 9);
  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, $c$Materiais de apoio$c$, $c$Modelos prontos para copiar, adaptar e usar no dia a dia. Substitua o que estiver entre colchetes e revise com um contador ou advogado antes de usar contratos em larga escala.$c$, null, 8) returning id into v_mod;
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Checklist 1: Antes de comprar o primeiro equipamento$c$, $c$- Defini o meu orçamento inicial e o kit (iniciante, intermediário ou avançado, Módulo 2) Comparei no mínimo 3 fornecedores e pedi nota fiscal $c$, $c$- Defini o meu orçamento inicial e o kit (iniciante, intermediário ou avançado, Módulo 2) Comparei no mínimo 3 fornecedores e pedi nota fiscal 

- Conferi garantia e assistência técnica da extratora 

- Comprei os produtos básicos e os EPIs (luvas, máscara, óculos) 

- Separei lona, panos, escovas, borrifadores, ventiladores e extensão 

#### Reservei dinheiro para o capital de giro do primeiro mês$c$, 3, false, 0);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Checklist 2: Vistoria do estofado (antes de começar)$c$, $c$- Identifiquei o tecido (etiqueta, teste de queima ou de água, Módulo 1) $c$, $c$- Identifiquei o tecido (etiqueta, teste de queima ou de água, Módulo 1) 

- Li a etiqueta de limpeza (W, S, WS, X) quando existe 

- Fotografei manchas, rasgos, desbotamentos e defeitos prévios 

- Fiz o teste de cor em um ponto escondido 

- Perguntei sobre pets, crianças, urina e produtos já aplicados 

- Expliquei os riscos e coletei a assinatura do termo de ciência$c$, 3, false, 1);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Checklist 3: Processo de higienização (resumo da Aula 1.8)$c$, $c$- Aspiração completa, inclusive frestas e almofadas $c$, $c$- Aspiração completa, inclusive frestas e almofadas 

- Pré-tratamento de manchas com o produto correto 

- Aplicação da solução diluída na proporção do rótulo 

- Escovação suave, conforme o tecido 

- Extração em passadas sobrepostas até a água sair limpa 

- Enxágue e segunda extração 

- Secagem com ventiladores e janelas abertas 

- Fotos de depois e orientações de cuidado ao cliente$c$, 3, false, 2);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Checklist 4: Saída de casa e fechamento do serviço$c$, $c$- Equipamento, mangueiras, extensão e tanques conferidos $c$, $c$- Equipamento, mangueiras, extensão e tanques conferidos 

- Produtos identificados e EPIs na bolsa 

- Aviso de saída enviado ao cliente 

- Pagamento recebido e comprovante enviado 

- Local limpo, lona recolhida, tomadas e móveis no lugar Mensagem de pós-venda programada (Aula 6.5)$c$, 3, false, 3);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 1: Orçamento$c$, $c$ORÇAMENTO Nº __            Data: __/__/____ Empresa · CNPJ __ · WhatsApp __ Cliente: nome       Telefone: __ Endereço: __ $c$, $c$ORÇAMENTO Nº [__]            Data: [__/__/____] [Empresa] · CNPJ [__] · WhatsApp [__] Cliente: [nome]       Telefone: [__] Endereço: [__] 

Serviço                Quantidade     Valor unitário     Total [Sofá 3 lugares]       [1]            R$ [190,00]        R$ [190,00] [Adicional anti-ácaros] [1]           R$ [__]            R$ [__] [Deslocamento]         [__ km]        R$ [__]            R$ [__] 

TOTAL: R$ [__] Forma de pagamento: [Pix, cartão ou dinheiro, no fim do serviço] Sinal: R$ [__] por Pix para reservar o horário Tempo de execução: cerca de [__] horas · Secagem: 4 a 12 horas Validade do orçamento: [7] dias$c$, 3, false, 4);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 2: Termo de ciência do cliente$c$, $c$TERMO DE CIÊNCIA E AUTORIZAÇÃO DE SERVIÇO Cliente: nome · Data: __/__/____ Peça: sofá / colchão / poltrona / cadeira / carpete · Tecido: __ $c$, $c$TERMO DE CIÊNCIA E AUTORIZAÇÃO DE SERVIÇO Cliente: [nome] · Data: [__/__/____] Peça: [sofá / colchão / poltrona / cadeira / carpete] · Tecido: [__] 

Declaro que fui informado(a) de que: 

1. A higienização remove sujeira e manchas, mas manchas antigas, desbotamentos, queimaduras e danos do tecido podem permanecer total ou parcialmente. 

2. Podem aparecer marcas ou alterações em tecidos delicados, mesmo com o uso das técnicas corretas. 

3. O estofado ficará úmido por algumas horas e não deve ser usado até secar por completo. 

4. A empresa não se responsabiliza por danos anteriores ao serviço registrados nas fotos de vistoria. 

5. Fui orientado(a) sobre os cuidados após o serviço. 

Autorizo a realização do serviço e o registro de fotos para controle interno da empresa. Autorizo também o uso das fotos em divulgação? [ ] Sim  [ ] Não 

Assinatura do cliente: ____________________ Responsável pelo serviço: ____________________$c$, 3, false, 5);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 3: Contrato simples de prestação de serviço (clientes empresariais)$c$, $c$CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE HIGIENIZAÇÃO $c$, $c$CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE HIGIENIZAÇÃO 

CONTRATANTE: [razão social, CNPJ, endereço] CONTRATADA: [nome, CNPJ, endereço] 

1. Objeto: higienização de [descrever peças e quantidade]. 

2. Frequência: [mensal / trimestral], em datas combinadas por escrito. 

3. Valor: R$ [__] por unidade, pagos em até [__] dias após a emissão da nota fiscal. 

4. Obrigações da contratada: executar o serviço com técnica adequada, usar produtos próprios e cuidar do local. 

5. Obrigações da contratante: liberar o acesso, informar particularidades das peças e assinar o termo de vistoria. 

6. Garantia: retorno sem custo em até 7 dias para reavaliar manchas tratadas. Não cobre danos prévios, desbotamento ou sujeira nova. 

7. Rescisão: por qualquer parte, com aviso por escrito de [30] dias. 

8. Foro: [cidade/UF]. 

[Cidade], [data] 

____________________ Contratante     ____________________ Contratada$c$, 3, false, 6);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 4: Planilha de controle financeiro mensal$c$, $c$Crie uma planilha com uma aba por mês e estas colunas. Use a mesma estrutura da Aula 7.3. $c$, $c$Crie uma planilha com uma aba por mês e estas colunas. Use a mesma estrutura da Aula 7.3. 

|Aba|Colunas|
|---|---|
|Entradas|Data, cliente, serviço, valor, forma de pagamento, origem do cliente|
|Saídas|Data, categoria (produto, combustível, taxa, anúncio, fixo, retirada), descrição, valor|
|Painel|Faturamento, custos variáveis, contribuição, custos fixos, anúncios extras, retirada, sobra, ticket médio, ocupação|
|Clientes|Nome, telefone, bairro, serviço, data, valor, tecido, origem, próximo contato, avaliação|
|Estoque|Produto, quantidade, custo, rendimento (serviços por frasco), ponto de reposição|$c$, 3, false, 7);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 5: Ficha de cliente e controle de estofado$c$, $c$Cliente: nome           Telefone: __ Endereço: __            Origem: Instagram / indicação / panfleto Peça: __   Tecido: __   Cor: __ Problemas: urina / óleo / bolor / manchas antigas / outro Produtos usados: __  Diluição: __  Tempo de ação$c$, $c$Cliente: [nome]           Telefone: [__] Endereço: [__]            Origem: [Instagram / indicação / panfleto] Peça: [__]   Tecido: [__]   Cor: [__] Problemas: [urina / óleo / bolor / manchas antigas / outro] Produtos usados: [__]  Diluição: [__]  Tempo de ação: [__] Resultado: [ótimo / bom / parcial]   Pontos de atenção: [__] Próxima higienização sugerida: [data]$c$, 3, false, 8);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Modelo 6: Roteiro rápido de ligação ou áudio para o primeiro contato$c$, $c$Oi, Nome Aqui é o seu nome, da Empresa. Vi que você pediu um orçamento de higienização. Posso fazer duas perguntas rápidas? Qual é a peça e qual é o bairro? Com isso eu te passo o valor e os horários que tenho esta semana.$c$, $c$Oi, [Nome]! Aqui é o [seu nome], da [Empresa]. Vi que você pediu um orçamento de higienização. Posso fazer duas perguntas rápidas? Qual é a peça e qual é o bairro? Com isso eu te passo o valor e os horários que tenho esta semana.$c$, 3, false, 9);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Plano de 90 dias (versão resumida)$c$, $c$PeríodoMetaAções principais$c$, $c$|Período|Meta|Ações principais|
|---|---|---|
|Dias 1 a 15|Estrutura|Montar kit, treinar em peças próprias, abrir MEI, criar perfil do WhatsApp Business e Instagram, calcular a tabela de preços|
|Dias 16 a 30|Primeiros 10 clientes|Mensagem de lançamento a 30 conhecidos, grupos locais, panfletagem, oferta de lançamento|
|Dias 31 a 60|30 a 50 clientes|Parcerias com lojas e imobiliárias, pedidos de avaliação, indicações premiadas, follow-up de orçamentos|
|Dias 61 a 90|Anúncios e organização|Primeira campanha de R$ 30 por dia (Módulo 5), painel financeiro, reajuste de preços, plano de manutenção|$c$, 3, false, 10);
  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values (v_course, v_mod, $c$Glossário$c$, $c$TermoSignificado$c$, $c$|Termo|Significado|
|---|---|
|Extratora|Máquina que injeta solução no tecido e aspira a água suja|
|Pré-tratamento (spotting)|Aplicação de produto em manchas antes da lavagem geral|
|pH|Medida de acidez ou alcalinidade. Produtos alcalinos limpam gordura, e ácidos neutralizam resíduos e ajudam no enxágue|
|Diluição|Proporção de produto e água indicada pelo fabricante|
|Tempo de ação|Tempo em que o produto fica no tecido antes de ser extraído|
|Aurélia ou marca de água|Anel que aparece quando a umidade leva sujeira para a superfície ao secar|
|Encolhimento e desbotamento|Mudança de tamanho ou de cor por excesso de calor, químico ou água|
|Ticket médio|Faturamento dividido pelo número de serviços|
|Contribuição|Preço menos custos variáveis do serviço|
|Ponto de equilíbrio|Número de serviços em que a empresa não ganha nem perde|
|CPM, CTR, CPA|Custo por mil impressões, taxa de cliques e custo por resultado (Módulo 5)|
|Remarketing|Anúncios para quem já viu ou interagiu com a sua empresa|
|CAC|Custo de aquisição de cliente: investimento em marketing dividido pelos clientes novos|
|MEI, DAS, DASN|Microempreendedor Individual, guia mensal de imposto e declaração anual (Aula 7.1)|
|ME|Microempresa, enquadramento acima do limite do MEI|
|LGPD|Lei Geral de Proteção de Dados|

**Observação final.** Todos os valores em reais do curso são exemplos de cálculo. Refaça as contas com os seus próprios custos antes de definir preços e metas.$c$, 3, false, 11);
  insert into public.lesson_assets (course_id, lesson_id, kind, title, storage_path, sort_order) values (v_course, null, 'pdf', 'Apostila completa do aluno (PDF)', 'courses/' || v_course || '/apostila.pdf', 0);
end
$seed$;
