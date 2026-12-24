// Saudação e frase do dia exibidas em todas as telas logadas (testado em tests/brand.test.ts).

/** Saudação conforme a hora local (0–23). */
export function greetingFor(hour: number): "Bom dia" | "Boa tarde" | "Boa noite" {
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

/** Uma frase para cada dia do mês (dia 1 = primeira). */
export const DAILY_PHRASES = [
  "Mês novo, agenda nova: comece cheio de orçamentos enviados.",
  "Cliente bem atendido volta e ainda indica.",
  "Preço certo é o que paga seus custos e o seu tempo.",
  "Quem anota cada serviço sabe para onde o negócio está indo.",
  "Um sofá limpo de cada vez constrói uma empresa inteira.",
  "Responder rápido no WhatsApp também fecha serviço.",
  "Capriche na foto do antes e depois: ela vende por você.",
  "Caixa organizado hoje é tranquilidade no fim do mês.",
  "Todo profissional grande já foi iniciante. Continue.",
  "Pontualidade é o primeiro serviço que o cliente avalia.",
  "Equipamento cuidado trabalha melhor e dura mais.",
  "Um orçamento claro evita discussão na hora de cobrar.",
  "Peça avaliação logo depois do serviço: é quando o cliente está mais feliz.",
  "Metade do mês: confira o dashboard e ajuste a rota.",
  "Sinal recebido é compromisso confirmado.",
  "Quem conhece o tecido não erra no produto.",
  "Pequenos ajustes no preço fazem grande diferença no lucro.",
  "Organize a agenda por bairro e ganhe tempo na estrada.",
  "Seu atendimento é a sua marca.",
  "Cada cliente satisfeito é uma propaganda que trabalha de graça.",
  "Separe o dinheiro da empresa do dinheiro de casa.",
  "Não espere o cliente sumir: faça o pós-venda.",
  "Profissionalismo começa no primeiro “bom dia”.",
  "Saiba quanto custa cada serviço antes de dar desconto.",
  "Constância vence a pressa.",
  "Reveja os gastos do mês e corte o que não traz retorno.",
  "Hoje é um bom dia para mandar aquele orçamento pendente.",
  "Registrar tudo é o que transforma trabalho em empresa.",
  "Feche a semana sabendo exatamente quanto entrou e quanto saiu.",
  "Planeje o próximo mês com base no que os números mostram.",
  "Último dia do mês: comemore o que conquistou e mire mais alto.",
] as const;

/** Frase do dia do mês (1–31); valores fora do intervalo são ajustados ao limite. */
export function phraseForDay(day: number): string {
  const i = Math.min(Math.max(Math.trunc(day), 1), DAILY_PHRASES.length) - 1;
  return DAILY_PHRASES[i];
}
