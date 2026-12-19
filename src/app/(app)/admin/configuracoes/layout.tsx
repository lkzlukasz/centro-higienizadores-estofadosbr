import { requireAdmin } from "@/lib/session";

/** Área exclusiva do administrador (a equipe de suporte não acessa). */
export default async function AdminOnlyLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
