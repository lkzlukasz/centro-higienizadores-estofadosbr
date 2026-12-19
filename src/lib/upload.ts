"use client";
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_URL } from "@/lib/env";

export function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "-").replace(/-+/g, "-").toLowerCase().slice(0, 60);
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^\w]/g, "") : "";
  return `${Date.now()}-${base}${ext ? "." + ext : ""}`;
}

/**
 * Envia um arquivo ao Supabase Storage. Arquivos acima de 6 MB usam upload retomável (TUS),
 * recomendado para vídeos e áudios grandes. Retorna o caminho salvo.
 */
export async function uploadFile(bucket: string, path: string, file: File, onProgress?: (pct: number) => void): Promise<string> {
  const supabase = createClient();
  if (file.size <= 6 * 1024 * 1024) {
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || undefined, upsert: true });
    if (error) throw error;
    onProgress?.(100);
    return path;
  }
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Sessão expirada. Entre novamente.");
  await new Promise<void>((resolve, reject) => {
    const up = new tus.Upload(file, {
      endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${session.access_token}`, "x-upsert": "true" },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: bucket, objectName: path, contentType: file.type || "application/octet-stream", cacheControl: "3600" },
      chunkSize: 6 * 1024 * 1024,
      onError: (e) => reject(e),
      onProgress: (sent, total) => onProgress?.(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(),
    });
    up.findPreviousUploads().then((prev) => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
  });
  return path;
}

export async function uploadPublic(folder: string, file: File) {
  const path = `${folder}/${safeName(file.name)}`;
  await uploadFile("public-media", path, file);
  return createClient().storage.from("public-media").getPublicUrl(path).data.publicUrl;
}
