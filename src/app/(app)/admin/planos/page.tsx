"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Crown, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { BILLING_LABELS, KIND_TITLES, SUB_STATUS, type Feature } from "@/components/plans/types";
import { Button } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { dateBR, money } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Plan, PlanFeature } from "@/lib/types";

interface Course { id: string; title: string; status: string }
const TABS = [["plans", "Planos"], ["matrix", "Recursos e limites"], ["subs", "Assinaturas"]] as const;

export default function AdminPlansPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("plans");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [pf, setPf] = useState<PlanFeature[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [planCourses, setPlanCourses] = useState<{ plan_id: string; course_id: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const s = createClient();
    const [p, f, x, c, pc] = await Promise.all([
      s.from("plans").select("*").order("sort_order"), s.from("features").select("*").order("sort_order"),
      s.from("plan_features").select("*"), s.from("courses").select("id, title, status").order("sort_order"), s.from("plan_courses").select("*"),
    ]);
    if (p.error) toast.error(friendlyError(p.error));
    setPlans((p.data as Plan[]) ?? []); setFeatures((f.data as Feature[]) ?? []); setPf((x.data as PlanFeature[]) ?? []);
    setCourses((c.data as Course[]) ?? []); setPlanCourses((pc.data as { plan_id: string; course_id: string }[]) ?? []); setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Planos e limites" description="Planos, preços, recursos liberados, limites de uso e assinaturas." />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-medium", tab === k ? "bg-navy-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50")}>{l}</button>
        ))}
      </div>
      {loading ? <div className="skeleton h-96" />
        : tab === "plans" ? <PlansTab plans={plans} courses={courses} planCourses={planCourses} reload={load} />
        : tab === "matrix" ? <MatrixTab plans={plans} features={features} pf={pf} reload={load} />
        : <SubsTab plans={plans} />}
    </>
  );
}

/* ----------------------------- Planos ----------------------------- */
function PlansTab({ plans, courses, planCourses, reload }: { plans: Plan[]; courses: Course[]; planCourses: { plan_id: string; course_id: string }[]; reload: () => void }) {
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [removing, setRemoving] = useState<Plan | null>(null);

  async function makeDefault(p: Plan) {
    const { error } = await createClient().rpc("admin_set_default_plan", { p_plan: p.id });
    if (error) return toast.error(friendlyError(error));
    toast.success(`${p.name} agora é o plano dos novos cadastros.`); reload();
  }
  async function remove() {
    if (!removing) return;
    const { error } = await createClient().from("plans").delete().eq("id", removing.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Plano excluído."); setRemoving(null); reload();
  }

  return (
    <>
      <Alert tone="blue">Nenhum preço é exibido até você preencher o valor. Sem valor, o plano aparece como “Valor sob consulta”. Pagamento on-line ainda não está configurado: pedidos de assinatura chegam como chamados de suporte.</Alert>
      <div className="mt-4 flex justify-end"><Button onClick={() => setEditing("new")}><Plus className="size-4" />Novo plano</Button></div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((p) => (
          <article key={p.id} className={cn("card flex flex-col p-5", !p.is_active && "opacity-60")}>
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="text-lg font-bold text-navy-900">{p.name}</h3><p className="font-mono text-xs text-slate-400">{p.slug}</p></div>
              <div className="flex flex-wrap justify-end gap-1">
                {p.is_default && <Badge tone="blue">Padrão no cadastro</Badge>}
                {p.highlight && <Badge tone="brand">Recomendado</Badge>}
                {!p.is_active && <Badge>Inativo</Badge>}
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-600">{p.description}</p>
            <p className="mt-3 font-semibold text-navy-900">{p.is_free ? "Gratuito" : p.price != null ? `${money(p.price)} · ${BILLING_LABELS[p.billing_period ?? ""] ?? ""}` : "Valor não definido"}</p>
            <p className="mt-1 text-xs text-slate-500">Cursos: {planCourses.filter((x) => x.plan_id === p.id).map((x) => courses.find((c) => c.id === x.course_id)?.title).filter(Boolean).join(", ") || "nenhum"}</p>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" variant="secondary" onClick={() => setEditing(p)}><Pencil className="size-4" />Editar</Button>
              {!p.is_default && p.is_active && <Button size="sm" variant="ghost" onClick={() => makeDefault(p)}><Crown className="size-4" />Tornar padrão</Button>}
              {!p.is_default && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setRemoving(p)} aria-label={`Excluir ${p.name}`}><Trash2 className="size-4" /></Button>}
            </div>
          </article>
        ))}
      </div>
      <PlanForm plan={editing} courses={courses} planCourses={planCourses} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} nextSort={plans.length + 1} />
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={remove} danger title="Excluir plano" confirmLabel="Excluir"
        message="Planos com usuários ou assinaturas não podem ser excluídos; nesse caso, desative o plano." />
    </>
  );
}

function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
}
function parsePrice(s: string): number | null | "invalid" {
  const t = s.trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : "invalid";
}

function PlanForm({ plan, courses, planCourses, onClose, onSaved, nextSort }: {
  plan: Plan | "new" | null; courses: Course[]; planCourses: { plan_id: string; course_id: string }[]; onClose: () => void; onSaved: () => void; nextSort: number;
}) {
  const isNew = plan === "new";
  const [f, setF] = useState({ name: "", slug: "", description: "", price: "", billing_period: "monthly", benefits: "", is_free: false, is_active: true, highlight: false, sort_order: 1 });
  const [sel, setSel] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!plan) return;
    if (plan === "new") { setF({ name: "", slug: "", description: "", price: "", billing_period: "monthly", benefits: "", is_free: false, is_active: true, highlight: false, sort_order: nextSort }); setSel([]); return; }
    setF({ name: plan.name, slug: plan.slug, description: plan.description ?? "", price: plan.price != null ? String(plan.price).replace(".", ",") : "",
      billing_period: plan.billing_period ?? "monthly", benefits: plan.benefits.join("\n"), is_free: plan.is_free, is_active: plan.is_active, highlight: plan.highlight, sort_order: plan.sort_order });
    setSel(planCourses.filter((x) => x.plan_id === plan.id).map((x) => x.course_id));
  }, [plan, planCourses, nextSort]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast.error("Informe o nome do plano.");
    const slug = isNew ? slugify(f.slug || f.name) : f.slug;
    if (!slug) return toast.error("Informe um identificador válido.");
    const price = f.is_free ? null : parsePrice(f.price);
    if (price === "invalid") return toast.error("Valor inválido. Use, por exemplo, 49,90.");
    if (plan !== "new" && plan?.is_default && !f.is_active) return toast.error("O plano padrão não pode ser desativado.");
    setSaving(true);
    const s = createClient();
    const values = {
      name: f.name.trim(), description: f.description.trim() || null, is_free: f.is_free, price, billing_period: f.is_free ? null : f.billing_period,
      benefits: f.benefits.split("\n").map((b) => b.trim()).filter(Boolean), is_active: f.is_active, highlight: f.highlight, sort_order: Number(f.sort_order) || 0,
    };
    try {
      let id: string;
      if (isNew) {
        const { data, error } = await s.from("plans").insert({ ...values, slug }).select("id").single();
        if (error) throw error.code === "23505" ? new Error("Já existe um plano com esse identificador.") : error;
        id = data.id;
      } else {
        id = (plan as Plan).id;
        const { error } = await s.from("plans").update(values).eq("id", id);
        if (error) throw error;
      }
      const before = planCourses.filter((x) => x.plan_id === id).map((x) => x.course_id);
      const add = sel.filter((c) => !before.includes(c)).map((course_id) => ({ plan_id: id, course_id }));
      const del = before.filter((c) => !sel.includes(c));
      if (add.length) { const { error } = await s.from("plan_courses").insert(add); if (error) throw error; }
      if (del.length) { const { error } = await s.from("plan_courses").delete().eq("plan_id", id).in("course_id", del); if (error) throw error; }
      toast.success(isNew ? "Plano criado. Configure os recursos na aba Recursos e limites." : "Plano salvo."); onSaved();
    } catch (err) { toast.error(friendlyError(err)); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={!!plan} onClose={onClose} title={isNew ? "Novo plano" : "Editar plano"} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="plan-form" loading={saving}><Save className="size-4" />Salvar</Button></>}>
      <form id="plan-form" onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="pl-name">Nome</label><input id="pl-name" className="input" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label" htmlFor="pl-slug">Identificador</label>
            <input id="pl-slug" className="input font-mono" disabled={!isNew} value={isNew ? (f.slug || slugify(f.name)) : f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
            {!isNew && <p className="mt-1 text-xs text-slate-400">O identificador não muda depois de criado.</p>}</div>
        </div>
        <div><label className="label" htmlFor="pl-desc">Descrição curta</label><input id="pl-desc" className="input" maxLength={200} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="size-4 accent-brand-500" checked={f.is_free} onChange={(e) => setF({ ...f, is_free: e.target.checked })} />Plano gratuito</label>
        {!f.is_free && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="pl-price">Valor (R$)</label><input id="pl-price" className="input" inputMode="decimal" placeholder="Deixe vazio para não exibir" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
            <div><label className="label" htmlFor="pl-period">Cobrança</label>
              <select id="pl-period" className="input" value={f.billing_period} onChange={(e) => setF({ ...f, billing_period: e.target.value })}>
                {Object.entries(BILLING_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </div>
        )}
        <div><label className="label" htmlFor="pl-ben">Benefícios exibidos (um por linha)</label>
          <textarea id="pl-ben" className="input min-h-28" value={f.benefits} onChange={(e) => setF({ ...f, benefits: e.target.value })} /></div>
        <fieldset><legend className="label">Cursos liberados neste plano</legend>
          {courses.length === 0 ? <p className="text-sm text-slate-500">Nenhum curso cadastrado.</p> : (
            <div className="space-y-1.5">{courses.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" className="size-4 accent-brand-500" checked={sel.includes(c.id)} onChange={(e) => setSel(e.target.checked ? [...sel, c.id] : sel.filter((x) => x !== c.id))} />
                {c.title}{c.status !== "published" && <span className="text-xs text-slate-400">(não publicado)</span>}</label>
            ))}</div>
          )}
          <p className="mt-1 text-xs text-slate-400">Cursos marcados como gratuitos ficam disponíveis para todos os planos, independentemente desta lista.</p></fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="size-4 accent-brand-500" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />Ativo (visível)</label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="size-4 accent-brand-500" checked={f.highlight} onChange={(e) => setF({ ...f, highlight: e.target.checked })} />Marcar como recomendado</label>
          <div className="flex items-center gap-2"><label className="text-sm text-slate-700" htmlFor="pl-sort">Ordem</label><input id="pl-sort" type="number" className="input w-20" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} /></div>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------ Recursos e limites ------------------------ */
type Cell = { enabled: boolean; limit: string };
function MatrixTab({ plans, features, pf, reload }: { plans: Plan[]; features: Feature[]; pf: PlanFeature[]; reload: () => void }) {
  const initial = useMemo(() => {
    const m: Record<string, Cell> = {};
    for (const p of plans) for (const f of features) {
      const v = pf.find((x) => x.plan_id === p.id && x.feature_key === f.key);
      m[`${p.id}|${f.key}`] = { enabled: !!v?.enabled, limit: v?.limit_value != null ? String(v.limit_value) : "" };
    }
    return m;
  }, [plans, features, pf]);
  const [cells, setCells] = useState(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setCells(initial), [initial]);
  const dirty = Object.keys(cells).filter((k) => cells[k].enabled !== initial[k]?.enabled || cells[k].limit !== initial[k]?.limit);

  async function save() {
    const rows = [];
    for (const k of dirty) {
      const [plan_id, feature_key] = k.split("|");
      const c = cells[k];
      const lim = c.limit.trim() === "" ? null : Number(c.limit);
      if (lim !== null && (!Number.isInteger(lim) || lim < 0)) return toast.error("Os limites devem ser números inteiros (ou vazio para ilimitado).");
      rows.push({ plan_id, feature_key, enabled: c.enabled, limit_value: lim });
    }
    setSaving(true);
    const { error } = await createClient().from("plan_features").upsert(rows, { onConflict: "plan_id,feature_key" });
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Recursos e limites atualizados. As mudanças valem imediatamente."); reload();
  }

  if (!plans.length) return <div className="card"><EmptyState icon={Crown} title="Cadastre um plano primeiro" /></div>;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Marque o que cada plano libera. Nos limites, deixe vazio para ilimitado. Equipe e administradores têm acesso total.</p>
        <Button onClick={save} loading={saving} disabled={!dirty.length}><Save className="size-4" />Salvar alterações{dirty.length ? ` (${dirty.length})` : ""}</Button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead><tr className="border-b border-slate-200 text-left"><th className="px-4 py-3 font-medium text-slate-500">Recurso</th>
            {plans.map((p) => <th key={p.id} className="px-4 py-3 text-center font-semibold text-navy-900">{p.name}</th>)}</tr></thead>
          {(["module", "feature", "limit"] as const).map((kind) => (
            <tbody key={kind}>
              <tr><th colSpan={plans.length + 1} className="bg-slate-50 px-4 py-2 text-left text-xs font-bold uppercase tracking-wider text-slate-500">{KIND_TITLES[kind]}</th></tr>
              {features.filter((f) => f.kind === kind).map((f) => (
                <tr key={f.key} className="border-b border-slate-100">
                  <td className="px-4 py-2.5"><span className="font-medium text-slate-800">{f.label}</span>{f.description && <span className="block text-xs text-slate-400">{f.description}</span>}</td>
                  {plans.map((p) => {
                    const k = `${p.id}|${f.key}`; const c = cells[k] ?? { enabled: false, limit: "" };
                    const set = (v: Partial<Cell>) => setCells({ ...cells, [k]: { ...c, ...v } });
                    return (
                      <td key={p.id} className="px-4 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <input type="checkbox" className="size-4 accent-brand-500" checked={c.enabled} onChange={(e) => set({ enabled: e.target.checked })} aria-label={`${f.label} no plano ${p.name}`} />
                          {kind === "limit" && <input type="number" min={0} className="input w-24 py-1.5 text-center" placeholder="Ilimitado" disabled={!c.enabled}
                            value={c.limit} onChange={(e) => set({ limit: e.target.value })} aria-label={`Limite de ${f.label} no plano ${p.name}`} />}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}

/* ----------------------------- Assinaturas ----------------------------- */
interface SubRow { id: string; user_id: string; plan_id: string; status: string; source: string; provider: string | null; started_at: string; current_period_end: string | null; canceled_at: string | null; notes: string | null;
  profiles: { full_name: string | null; email: string | null } | null; plans: { name: string } | null }

function SubsTab({ plans }: { plans: Plan[] }) {
  const [rows, setRows] = useState<SubRow[]>([]);
  const [status, setStatus] = useState("active");
  const [plan, setPlan] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<SubRow | null>(null);
  const [form, setForm] = useState({ status: "active", current_period_end: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    let q = createClient().from("subscriptions").select("*, profiles!subscriptions_user_id_fkey(full_name, email), plans(name)").order("created_at", { ascending: false }).limit(300);
    if (status) q = q.eq("status", status);
    if (plan) q = q.eq("plan_id", plan);
    const { data, error } = await q;
    if (error) toast.error(friendlyError(error));
    setRows((data as unknown as SubRow[]) ?? []); setLoading(false);
  }, [status, plan]);
  useEffect(() => { load(); }, [load]);

  function open(r: SubRow) { setEditing(r); setForm({ status: r.status, current_period_end: r.current_period_end?.slice(0, 10) ?? "", notes: r.notes ?? "" }); }
  async function save() {
    if (!editing) return;
    setSaving(true);
    const { error } = await createClient().from("subscriptions").update({
      status: form.status, notes: form.notes.trim() || null,
      current_period_end: form.current_period_end ? `${form.current_period_end}T23:59:59-03:00` : null,
      canceled_at: ["canceled", "expired"].includes(form.status) ? (editing.canceled_at ?? new Date().toISOString()) : null,
    }).eq("id", editing.id);
    setSaving(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Assinatura atualizada. O plano do usuário foi ajustado automaticamente."); setEditing(null); load();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Todos os status</option>{Object.entries(SUB_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select className="input w-auto" value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plano">
          <option value="">Todos os planos</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <p className="text-sm text-slate-500">Para conceder um plano a alguém, use <a href="/admin/usuarios" className="font-semibold text-navy-700 underline">Usuários → Alterar plano</a>.</p>
      </div>
      {loading ? <div className="skeleton h-64" /> : rows.length === 0 ? <div className="card"><EmptyState icon={Crown} title="Nenhuma assinatura encontrada" /></div> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="px-4 py-3 font-medium">Usuário</th><th className="px-4 py-3 font-medium">Plano</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Origem</th><th className="px-4 py-3 font-medium">Período</th><th /></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="px-4 py-2.5"><p className="font-medium text-navy-900">{r.profiles?.full_name ?? "—"}</p><p className="text-xs text-slate-500">{r.profiles?.email}</p></td>
                <td className="px-4 py-2.5">{r.plans?.name}</td>
                <td className="px-4 py-2.5"><Badge tone={SUB_STATUS[r.status]?.tone ?? "slate"}>{SUB_STATUS[r.status]?.label ?? r.status}</Badge></td>
                <td className="px-4 py-2.5 text-slate-600">{r.source === "gateway" ? (r.provider ?? "Gateway") : "Manual"}</td>
                <td className="px-4 py-2.5 text-slate-600">{dateBR(r.started_at)}{r.current_period_end && ` → ${dateBR(r.current_period_end)}`}</td>
                <td className="px-4 py-2.5 text-right"><Button size="sm" variant="ghost" onClick={() => open(r)}><Pencil className="size-4" />Gerenciar</Button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Gerenciar assinatura" size="sm"
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{editing?.profiles?.full_name} · {editing?.plans?.name}</p>
          <div><label className="label" htmlFor="sb-status">Status</label>
            <select id="sb-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {Object.entries(SUB_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
            <p className="mt-1 text-xs text-slate-400">Ativa ou em teste libera o plano. Cancelada ou expirada volta o usuário ao plano padrão.</p></div>
          <div><label className="label" htmlFor="sb-end">Válida até (opcional)</label>
            <input id="sb-end" type="date" className="input" value={form.current_period_end} onChange={(e) => setForm({ ...form, current_period_end: e.target.value })} />
            <p className="mt-1 text-xs text-slate-400">Data informativa. Sem gateway de pagamento, o encerramento é feito manualmente mudando o status.</p></div>
          <div><label className="label" htmlFor="sb-notes">Observações internas</label>
            <textarea id="sb-notes" className="input min-h-20" maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>
    </>
  );
}
