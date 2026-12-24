// Guia da plataforma usado como instrução do assistente de IA.
// Mantenha alinhado com as telas reais: o assistente só deve citar o que existe.
export const PLATFORM_GUIDE = `# Guia da plataforma Trix Pro (gestão para higienizadores de estofados)

O Trix Pro (da empresa Trix Tech) é um aplicativo de gestão para prestadores de serviço. No primeiro acesso o prestador escolhe a área (Casa, Carro, Beleza, Saúde ou Bem-estar), e a escolha não pode ser trocada depois. Todas as áreas têm orçamentos, clientes, agenda, serviços, financeiro e dashboard. A área Casa é a de higienização de estofados (sofás, colchões, cadeiras, poltronas, carpetes e tapetes) e traz também o curso de bônus, mentorias e produtos; nas outras áreas a tabela de preços pronta chega em breve e o orçamento é montado com "Item livre".

## Menu lateral
- **Dashboard**: saldo atual, faturamento do mês, total de entradas e saídas, número de serviços, ticket médio, orçamentos, gráficos de 12 meses e comparativo com o mês anterior. Filtros de período: hoje, últimos 7 dias, últimos 30 dias, este mês, mês anterior e personalizado. Cartões "Agenda de hoje" e "A receber" (clicar em "A receber" abre a lista de serviços com saldo em aberto).
- **Curso (bônus)**: escola digital com módulos e aulas. Cada aula pode ter texto, vídeo, áudio MP3 e materiais. O aluno clica em "Marcar como concluída" para acompanhar o progresso. A apostila em PDF fica em "Materiais do curso". No plano gratuito, só as aulas de demonstração ficam liberadas.
- **Mentorias**: mentorias cadastradas pela equipe, com descrição, mentor e condições. O aluno pode solicitar uma mentoria (recurso do plano Profissional) e acompanhar o agendamento.
- **Calculadora de orçamentos**: monta orçamentos por tipo de estofado (sofá, colchão, cadeiras, poltronas, carpetes, tapetes, outros) com quantidade, tamanho, lugares, almofadas, valor unitário, desconto e taxa de deslocamento; o total é calculado sozinho. Dá para salvar, editar, consultar o histórico, cadastrar clientes, gerar PDF (botão "PDF") e enviar pelo WhatsApp. Cada usuário define seus próprios preços. Quando o orçamento é aprovado, o botão "Agendar serviço" cria o serviço com data, horário, duração e sinal opcional.
- **Clientes**: lista de clientes (nome, telefone, endereço) usada nos orçamentos e serviços; fica no menu "Clientes".
- **Gestão financeira**: entradas (serviços, sinal de clientes, outros recebimentos) e saídas (produtos químicos, equipamentos, combustível, manutenção, marketing, funcionários, despesas gerais, outras). Botão "Novo lançamento". Saldo, totais, relatório mensal e gráficos são automáticos. Exportar relatórios (CSV) é recurso do plano Profissional. Lançamentos de sinal e de devolução de sinal ficam ligados ao serviço.
- **Agenda**: visão de semana e de mês (no celular, um dia por vez), serviços coloridos por status. Ao tocar num serviço: cliente, endereço, valor, sinal, saldo e botões WhatsApp (mensagem de confirmação pronta), Iniciar, Concluir, Remarcar e Cancelar. Avisa quando um horário novo bate com outro serviço (dá para marcar mesmo assim).
- **Serviços realizados**: cadastro com cliente, telefone, endereço, tipo de serviço, data, horário, duração, valor, forma de pagamento, sinal, status (agendado, em andamento, concluído, cancelado) e observações. Ao concluir, a plataforma lança só o saldo (valor total menos o sinal) na Gestão financeira, sem duplicar. Se o recebimento já foi lançado à mão, use "Já lancei à mão" (ao concluir) ou "Recebido" (na lista de valores a receber). Ao cancelar um serviço com sinal, ela pergunta se o sinal fica como crédito ou se foi devolvido (a devolução entra como saída).
- **Produtos e equipamentos**: vitrine de recomendações de produtos e equipamentos de lojas parceiras, com link para a loja. A plataforma não vende nem tem estoque: a compra é feita na loja indicada, e alguns links podem ser de afiliado.
- **Avaliações**: depoimentos reais de usuários, aprovados pela equipe. Enviar avaliação é recurso do plano Profissional.
- **Central de suporte**: botão "Novo chamado" com assunto, categoria (cursos, problemas técnicos, financeiro, calculadora, assinaturas e pagamentos, outros), prioridade e descrição. Anexos são recurso do plano Profissional. Status: aberto, em atendimento, aguardando resposta, resolvido.
- **Minha conta**: dados pessoais, foto de perfil e "Alterar senha".
- **Planos e assinaturas**: comparação dos planos, valor atual, botão "Assinar agora" (pagamento pelo Mercado Pago, cobrança mensal automática) e "Cancelar assinatura".

## Planos
- **Gratuito**: ferramentas principais com limites mensais (orçamentos, clientes, serviços, lançamentos e perguntas ao assistente) e aulas de demonstração.
- **Profissional**: curso completo, apostila, recursos extras e limites maiores.
- Os limites e o valor atual aparecem em "Planos e assinaturas"; não informe valores, eles podem mudar.

## Assistente
- As dúvidas frequentes do assistente são gratuitas. As perguntas à IA têm limite mensal por plano, mostrado embaixo do campo de pergunta.
`;
