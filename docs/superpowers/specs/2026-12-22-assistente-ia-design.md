# Assistente de IA (chat flutuante) — desenho

## Intenção
Um assistente no canto inferior direito da área logada que tira dúvidas a qualquer hora, para o aluno se sentir
acompanhado e para diminuir chamados de suporte. Primeiro mostra as dúvidas frequentes (resposta imediata, sem custo);
se a dúvida não estiver lá, o aluno pergunta livremente e a IA responde.

## Objetivos
- Botão flutuante laranja em todas as páginas logadas; abre um painel; minimiza de volta ao botão sem perder a conversa.
- Aba de dúvidas frequentes editável pelo admin (pergunta, resposta, ordem, ativa).
- Campo "Pergunte qualquer coisa": resposta da IA aparecendo aos poucos (streaming), em português, curta e prática.
- A IA sabe usar a plataforma (guia escrito por nós) e o conteúdo da apostila (trechos das aulas mais relevantes).
- Limite de perguntas por mês por plano, editável no painel de planos: Gratuito 20, Profissional 300. FAQ não conta.
- Quando não souber, ou o assunto for pessoal (pagamento, conta, problema técnico), sugere abrir chamado, com botão para o Suporte.

## Não objetivos
- Visitantes não logados (gastariam o dinheiro do dono).
- Histórico salvo no banco / leitura das conversas pelo admin.
- IA agindo na conta do aluno (criar orçamento, lançar no financeiro).
- Acesso aos dados financeiros/serviços do aluno pela IA.

## Anti-objetivos
- Inventar preços, promoções ou condições comerciais; prometer o que a plataforma não faz.
- Entregar a apostila paga inteira para o plano gratuito.
- Chave da IA no navegador.

## Restrições
- Modelo: Claude Haiku 5.5 (`claude-haiku-5-5`), escolhido pelo dono pelo custo (~R$ 0,01 por pergunta).
  Esforço `low`, thinking adaptativo (padrão), sem temperature/top_p/prefill. Recusa (`stop_reason: refusal`) vira
  mensagem amigável; Haiku 5.5 não tem fallback no servidor.
- Chave `ANTHROPIC_API_KEY` só no servidor (Vercel), cadastrada pelo dono. Sem chave: o botão aparece só com as FAQs
  e uma nota de que a IA ainda não está ativa (nada de botão sem função).
- Limite verificado e consumido no banco de forma atômica antes de chamar a IA (RLS, sem burlar pelo navegador).

## Abordagens consideradas
1. **Trechos relevantes por busca no banco (escolhida).** A cada pergunta, o servidor busca (full-text em português)
   as 3–4 aulas mais próximas e manda só elas junto com o guia da plataforma. Barato e escala.
2. Apostila inteira no prompt com cache. Simples, mas com pouco tráfego o cache expira e cada pergunta paga a apostila inteira.
3. A IA chamando uma ferramenta de busca. Mais idas e voltas, mais lento, sem ganho real para perguntas curtas.

## Decisões (do dono)
- Escopo: plataforma + higienização com base na apostila.
- Modelo Haiku 5.5. Limites 20 / 300 por mês.
- Só usuários logados; FAQ editável no admin.

## Decisões minhas (o dono pode revisar)
- Plano gratuito: a busca na apostila usa só as aulas de demonstração; a IA pode dizer que o tema completo está no curso.
  Profissional e equipe: todas as aulas publicadas.
- Conversa guardada no navegador (sessionStorage por usuário), apagada ao sair da conta; enviadas ao servidor só as
  últimas 10 mensagens, cada uma com até 2.000 caracteres.
- 10 dúvidas frequentes iniciais escritas por mim a partir das funções reais da plataforma, para o dono aprovar/editar.
- Recurso novo `limit.ai_questions_per_month` na tabela de recursos dos planos; equipe sem limite.

## Para quem constrói
Layout do painel, textos de interface e o guia da plataforma usado como instrução da IA.
