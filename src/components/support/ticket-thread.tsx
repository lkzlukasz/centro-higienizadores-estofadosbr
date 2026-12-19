"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Paperclip, Send, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateTimeBR } from "@/lib/format";
import { safeName } from "@/lib/upload";
import { cn } from "@/lib/cn";
import { ATTACH_ACCEPT, ATTACH_MAX_MB, type Ticket, type TicketMessage } from "./types";

export async function openAttachment(path: string) {
  const { data, error } = await createClient().storage.from("ticket-attachments").createSignedUrl(path, 600);
  if (error || !data) return toast.error("Não foi possível abrir o anexo.");
  window.open(data.signedUrl, "_blank", "noopener");
}

/** Envia um anexo para a pasta do ticket (<dono>/<ticket>/arquivo). */
export async function uploadTicketFile(ownerId: string, ticketId: string, file: File) {
  if (file.size > ATTACH_MAX_MB * 1024 * 1024) throw new Error(`O anexo deve ter no máximo ${ATTACH_MAX_MB} MB.`);
  const path = `${ownerId}/${ticketId}/${safeName(file.name)}`;
  const { error } = await createClient().storage.from("ticket-attachments").upload(path, file, { contentType: file.type || undefined });
  if (error) throw error;
  return path;
}

export function AttachmentPicker({ file, onChange, disabled, disabledHint }: {
  file: File | null; onChange: (f: File | null) => void; disabled?: boolean; disabledHint?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  if (disabled) return <p className="flex items-center gap-1.5 text-xs text-slate-400"><Paperclip className="size-3.5" />{disabledHint}</p>;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <input ref={ref} type="file" accept={ATTACH_ACCEPT} className="sr-only" onChange={(e) => {
        const f = e.target.files?.[0] ?? null;
        if (f && f.size > ATTACH_MAX_MB * 1024 * 1024) { toast.error(`O anexo deve ter no máximo ${ATTACH_MAX_MB} MB.`); e.target.value = ""; return; }
        onChange(f);
      }} />
      {file ? (
        <span className="flex min-w-0 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
          <Paperclip className="size-3.5 shrink-0" /><span className="truncate">{file.name}</span>
          <button type="button" onClick={() => { onChange(null); if (ref.current) ref.current.value = ""; }} aria-label="Remover anexo"><X className="size-3.5" /></button>
        </span>
      ) : (
        <Button type="button" size="sm" variant="ghost" onClick={() => ref.current?.click()}><Paperclip className="size-4" />Anexar arquivo</Button>
      )}
    </div>
  );
}

export function TicketThread({ ticket, canAttach, onChanged, staffView }: {
  ticket: Ticket; canAttach: boolean; onChanged: () => void; staffView?: boolean;
}) {
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await createClient().from("ticket_messages")
      .select("*, profiles:author_id(full_name)").eq("ticket_id", ticket.id).order("created_at");
    if (error) toast.error(friendlyError(error));
    setMessages((data as TicketMessage[]) ?? []); setLoading(false);
  }, [ticket.id]);
  useEffect(() => { setLoading(true); load(); }, [load]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (body.trim().length < 2) return toast.error("Escreva a sua mensagem.");
    setSending(true);
    try {
      let attachment_path: string | null = null;
      if (file) attachment_path = await uploadTicketFile(ticket.user_id, ticket.id, file);
      const { error } = await createClient().from("ticket_messages").insert({
        ticket_id: ticket.id, body: body.trim(), attachment_path, attachment_name: file?.name ?? null,
      });
      if (error) throw error;
      setBody(""); setFile(null); toast.success("Mensagem enviada.");
      await load(); onChanged();
    } catch (err) { toast.error(friendlyError(err)); }
    finally { setSending(false); }
  }

  return (
    <div className="flex flex-col">
      <div className="space-y-4 px-1 py-2">
        {loading ? [0, 1].map((i) => <div key={i} className="skeleton h-20" />) : messages.map((m) => {
          const mine = staffView ? m.is_staff : !m.is_staff;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm",
                m.is_staff ? "bg-navy-800 text-white" : "border border-slate-200 bg-white text-slate-800")}>
                <div className={cn("mb-1 flex items-center gap-1.5 text-xs font-semibold", m.is_staff ? "text-brand-300" : "text-slate-500")}>
                  {m.is_staff && <ShieldCheck className="size-3.5" />}
                  {m.is_staff ? `Equipe${staffView && m.profiles?.full_name ? ` · ${m.profiles.full_name}` : ""}` : (m.profiles?.full_name ?? "Aluno")}
                  <span className="font-normal opacity-70">· {dateTimeBR(m.created_at)}</span>
                </div>
                <p className="whitespace-pre-line break-words">{m.body}</p>
                {m.attachment_path && (
                  <button type="button" onClick={() => openAttachment(m.attachment_path!)}
                    className={cn("mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium underline-offset-2 hover:underline",
                      m.is_staff ? "bg-white/10" : "bg-slate-100")}>
                    <Paperclip className="size-3.5" />{m.attachment_name ?? "Anexo"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="mt-3 rounded-2xl border border-slate-200 bg-white p-3">
        <label htmlFor="reply" className="sr-only">Mensagem</label>
        <textarea id="reply" className="input min-h-24 border-0 px-1 focus:ring-0" placeholder={ticket.status === "resolved" ? "Escreva para reabrir o chamado…" : "Escreva sua mensagem…"}
          value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <AttachmentPicker file={file} onChange={setFile} disabled={!canAttach} disabledHint="Anexos disponíveis no plano pago" />
          <Button type="submit" size="sm" loading={sending}><Send className="size-4" />Enviar</Button>
        </div>
      </form>
    </div>
  );
}
