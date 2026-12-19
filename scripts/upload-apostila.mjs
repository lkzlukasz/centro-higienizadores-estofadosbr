// Envia a apostila do curso ao Supabase Storage (bucket privado course-media).
// Roda no servidor/terminal, NUNCA no navegador: usa a service_role key.
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload-apostila.mjs content/apostila.pdf
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const [file = "content/apostila.pdf"] = process.argv.slice(2);
const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY."); process.exit(1); }
const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data: course, error } = await supabase.from("courses").select("id").eq("slug", "higienizacao-de-estofados-e-gestao").single();
if (error) { console.error("Curso não encontrado. Aplique as migrações primeiro.", error.message); process.exit(1); }
const path = `courses/${course.id}/apostila.pdf`;
const up = await supabase.storage.from("course-media").upload(path, readFileSync(file), { contentType: "application/pdf", upsert: true });
if (up.error) { console.error("Falha no upload:", up.error.message); process.exit(1); }
console.log("Apostila enviada:", path);
