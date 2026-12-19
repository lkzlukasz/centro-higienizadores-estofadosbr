"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { friendlyError } from "@/lib/errors";

/** Botão de upload com barra de progresso. */
export function FileUploadButton({ accept, label, onUpload, maxMb }: {
  accept: string; label: string; maxMb?: number; onUpload: (file: File, progress: (p: number) => void) => Promise<void>;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  async function handle(file: File) {
    if (maxMb && file.size > maxMb * 1024 * 1024) return toast.error(`Arquivo maior que ${maxMb} MB.`);
    setPct(0);
    try { await onUpload(file, setPct); toast.success("Arquivo enviado."); }
    catch (e) { toast.error(friendlyError(e)); }
    finally { setPct(null); if (ref.current) ref.current.value = ""; }
  }
  return (
    <div className="flex items-center gap-3">
      <input ref={ref} type="file" accept={accept} className="sr-only" onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])} />
      <Button type="button" size="sm" variant="secondary" loading={pct !== null} onClick={() => ref.current?.click()}><Upload className="size-4" />{label}</Button>
      {pct !== null && <div className="flex flex-1 items-center gap-2"><div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div><span className="text-xs tabular-nums text-slate-500">{pct}%</span></div>}
    </div>
  );
}
