import { requireStaff } from "@/lib/session";
import { AdminTabs } from "@/components/admin/admin-tabs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireStaff();
  return (
    <>
      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-600">Painel administrativo · {s.profile.role === "admin" ? "Administrador" : "Equipe de suporte"}</div>
      <AdminTabs role={s.profile.role} />
      {children}
    </>
  );
}
