# Agenda conectada a orçamentos, serviços e financeiro — design

Aprovado pelo proprietário em 2026-12-21 ("ok" à proposta).

## Intenção
O profissional organiza a semana e não perde dinheiro de vista: o orçamento aprovado vira um
horário marcado numa agenda dentro da plataforma, e sinal e saldo entram no financeiro sem
lançamento manual nem duplicidade.

## Metas
- Ao aprovar/transformar um orçamento: **Agendar serviço** com data, horário de início, duração
  estimada (sugerida pelo orçamento) e **sinal** opcional (valor ou %) com forma de pagamento.
- Nova aba **Agenda** no menu: semana (dia no celular) e mês; blocos coloridos por status;
  clique abre detalhes (cliente, endereço, valor, sinal pago, saldo) com WhatsApp, Iniciar,
  Concluir e Remarcar. Aviso de choque de horário ao marcar ou remarcar.
- Financeiro: o sinal é lançado na hora, ligado ao serviço; ao concluir, lança só o **saldo**
  (total − sinal). Cancelamento pergunta: manter o sinal (fica como receita) ou registrar a devolução.
- Dashboard: cartões **Agenda de hoje** e **A receber** (serviços não cancelados com saldo em aberto).

## Não-metas
- Cliente escolhendo o próprio horário (link público de agendamento).
- Sincronização com Google Agenda ou outros calendários.
- Lembretes automáticos (WhatsApp/e-mail) — o botão WhatsApp abre a conversa, sem envio automático.

## Anti-metas
- Receita duplicada ou somada duas vezes (sinal + total).
- Um usuário ver a agenda ou os valores de outro (RLS continua como está).

## Restrições
- O banco de produção (Supabase `onavqznfhkpyllvdxhrr`) não aceita comandos `DROP` sem uma
  confirmação que não chega ao proprietário: a migração só pode **adicionar** (colunas, funções,
  categorias), nunca remover.
- Limites do plano gratuito continuam valendo (serviços/mês, lançamentos/mês).
- Sem novas dependências pesadas: a agenda é desenhada com os componentes e o Tailwind já usados.

## Abordagens consideradas
1. **Agenda dentro da plataforma, marcada pelo profissional** — escolhida: resolve o fluxo
   pedido com o que já existe (serviços, financeiro) e sem integrações externas.
2. Link público para o cliente escolher horário — projeto maior (disponibilidade, página pública,
   confirmação); fica para depois.
3. Sincronizar com Google Agenda — exige OAuth do Google e chaves externas ainda não configuradas.

## Decisões (do proprietário e minhas)
- Horário: `services` ganha `start_time` (hora local) e `duration_minutes` (padrão 120).
  Data continua em `service_date`. Sem fuso: tudo no horário local do profissional. *(minha)*
- Sinal: `services.deposit_amount`; o lançamento do sinal fica em `financial_entries` com nova
  coluna `deposit_service_id` (única), na categoria `sinal`. A coluna atual `service_id` continua
  sendo só a receita de conclusão. Assim não é preciso remover a restrição única existente. *(minha)*
- Conclusão: `register_service_income` lança `amount − sinal lançado`; se o saldo for zero, não
  lança nada e informa que o serviço já está quitado. *(minha)*
- Devolução de sinal: lançamento de **saída** na nova categoria `devolucao_sinal`, ligado ao serviço
  pela mesma ideia (coluna `refund_service_id`, única). *(minha)*
- Duração sugerida: 60 min por unidade de item do orçamento, mínimo 60, máximo 480, ajustável. *(minha)*
- Agenda segue a mesma permissão da aba Serviços (módulo `module.services`). *(minha)*

## Fica para o construtor
- Visual exato dos blocos, cores por status e navegação entre semanas/meses.
- Texto da mensagem padrão do botão WhatsApp (confirmação do horário).
