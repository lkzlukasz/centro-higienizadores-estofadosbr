import { redirect } from "next/navigation";
import { AreaPicker } from "@/components/areas/area-picker";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Escolha a sua área" };

export default async function ChooseAreaPage() {
  const session = await requireSession();
  const staff = session.profile.role === "admin" || session.profile.role === "support";
  if (session.area && !staff) redirect("/dashboard");
  return <AreaPicker current={session.area} isStaff={staff} firstName={(session.profile.full_name ?? "").trim().split(/\s+/)[0] ?? ""} />;
}
