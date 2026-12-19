export interface Mentorship { id: string; title: string; description: string | null; mentor_name: string | null; mentor_bio: string | null; mentor_photo_url: string | null; format: string | null; duration_text: string | null; conditions_text: string | null; price: number | null; cover_url: string | null; is_active: boolean; sort_order: number }

export const MREQ_STATUS: Record<string, { label: string; tone: "amber" | "blue" | "green" | "red" }> = {
  pending: { label: "Aguardando agendamento", tone: "amber" }, scheduled: { label: "Agendada", tone: "blue" },
  completed: { label: "Realizada", tone: "green" }, canceled: { label: "Cancelada", tone: "red" },
};
