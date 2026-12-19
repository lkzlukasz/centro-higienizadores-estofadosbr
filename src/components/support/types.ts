export const TICKET_CATEGORIES: Record<string, string> = {
  cursos: "Dúvidas sobre cursos",
  tecnico: "Problemas técnicos",
  financeiro: "Dúvidas financeiras",
  calculadora: "Problemas com a calculadora",
  assinatura: "Assinaturas e pagamentos",
  outros: "Outros assuntos",
};
export const TICKET_PRIORITIES: Record<string, string> = { baixa: "Baixa", normal: "Normal", alta: "Alta", urgente: "Urgente" };
export const TICKET_STATUS: Record<string, { label: string; tone: "blue" | "amber" | "brand" | "green" }> = {
  open: { label: "Aberto", tone: "blue" },
  in_progress: { label: "Em atendimento", tone: "brand" },
  waiting_reply: { label: "Aguardando resposta", tone: "amber" },
  resolved: { label: "Resolvido", tone: "green" },
};
export const PRIORITY_TONE: Record<string, "slate" | "blue" | "amber" | "red"> = { baixa: "slate", normal: "blue", alta: "amber", urgente: "red" };

export interface Ticket {
  id: string; number: number; user_id: string; subject: string; category: string; priority: string; status: string;
  assigned_to: string | null; last_message_at: string; created_at: string;
  profiles?: { full_name: string | null; email: string | null } | null;
}
export interface TicketMessage {
  id: string; ticket_id: string; author_id: string; is_staff: boolean; body: string;
  attachment_path: string | null; attachment_name: string | null; created_at: string;
  profiles?: { full_name: string | null } | null;
}

export const ATTACH_MAX_MB = 10;
export const ATTACH_ACCEPT = "image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip";
export const ticketNumber = (n: number) => `#${String(n).padStart(5, "0")}`;
