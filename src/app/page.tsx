import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BarChart3, Calculator, CalendarDays, CheckCircle2, Gift, Headphones, PlayCircle, Star, Users, Wallet, Wrench,
} from "lucide-react";
import { AreaIcon } from "@/components/areas/area-icon";
import { Logo, Seal } from "@/components/logo";
import { AREAS } from "@/lib/areas";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const revalidate = 300;

const MODULES = [
  { n: 1, t: "Fundamentos da higienização", d: "Tecidos, químicos, diluições, processo completo e segurança.", img: "/images/modulo-1.jpg" },
  { n: 2, t: "Equipamentos e investimento inicial", d: "Kits em três níveis, fornecedores e cálculo do investimento.", img: "/images/modulo-2.jpg" },
  { n: 3, t: "Precificação dos serviços", d: "Custo real, lucro líquido, tabela de preços e deslocamento.", img: "/images/modulo-3.jpg" },
  { n: 4, t: "Como conseguir clientes", d: "Canais gratuitos, parcerias, ofertas e fechamento.", img: "/images/modulo-4.jpg" },
  { n: 5, t: "Tráfego pago e anúncios", d: "Campanhas para WhatsApp, testes e escala com controle.", img: "/images/modulo-5.jpg" },
  { n: 6, t: "Atendimento, agenda e pós-venda", d: "Scripts, rotas, avaliações, garantia e recompra.", img: "/images/modulo-6.jpg" },
  { n: 7, t: "Administração e crescimento", d: "MEI, fluxo de caixa, metas, equipe e expansão.", img: "/images/modulo-7.jpg" },
];

const TOOLS = [
  { icon: Calculator, t: "Calculadora de orçamentos", d: "Monte orçamentos com a sua tabela de preços, gere o PDF e envie pelo WhatsApp em minutos." },
  { icon: Users, t: "Clientes", d: "Nome, telefone e endereço de cada cliente, prontos para o próximo orçamento." },
  { icon: CalendarDays, t: "Agenda", d: "Orçamento aprovado vira serviço marcado, com aviso de horário em conflito." },
  { icon: Wrench, t: "Serviços realizados", d: "Acompanhe cada serviço do agendado ao concluído, com sinal e saldo a receber." },
  { icon: Wallet, t: "Gestão financeira", d: "Entradas, saídas e saldo calculados sozinhos. O serviço concluído entra no caixa." },
  { icon: BarChart3, t: "Dashboard do negócio", d: "Faturamento do mês, serviços, ticket médio e comparação entre meses em gráficos." },
];

const FLOW = [
  "Monte o orçamento e envie pelo WhatsApp.",
  "Cliente aprovou? Marque o dia e o horário na agenda e registre o sinal.",
  "Concluiu o serviço? O saldo entra no financeiro sem você digitar de novo.",
  "Veja no dashboard quanto faturou, quantos serviços fez e o que falta receber.",
];

async function getPublicData() {
  if (!isSupabaseConfigured) return { reviews: [] as Review[] };
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc("list_public_reviews", { p_limit: 6 });
    return { reviews: (data ?? []) as Review[] };
  } catch {
    return { reviews: [] as Review[] };
  }
}
interface Review { id: string; rating: number; body: string; display_name: string; photo_url: string | null; plan_name: string | null }

export default async function Home() {
  const { reviews } = await getPublicData();
  return (
    <div className="bg-white">
      {/* Header */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo dark />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Entrar</Link>
            <Link href="/cadastro" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600">Criar conta</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900">
        <Image src="/images/hero-higienizacao.jpg" alt="Profissional higienizando sofá com extratora" fill priority className="object-cover object-right opacity-40" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/30" />
        <div className="relative mx-auto max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:pb-32 lg:pt-44">
          <div className="max-w-2xl animate-fade-in">
            <Seal />
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              O seu negócio de serviços <span className="text-brand-400">organizado no celular</span>.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-navy-100/85">
              Para quem presta serviço em casa, carro, beleza, saúde e bem-estar. Orçamentos, clientes, agenda e financeiro num lugar só: você foca no serviço e o Trix Pro faz as contas.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/cadastro" className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 font-semibold text-white shadow-xl shadow-brand-500/30 transition hover:bg-brand-600">
                Começar grátis <ArrowRight className="size-5" />
              </Link>
              <a href="#ferramentas" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
                <PlayCircle className="size-5" /> Ver como funciona
              </a>
            </div>
            <ul className="mt-10 grid gap-3 text-sm text-navy-100/80 sm:grid-cols-3">
              {["Orçamento em PDF e WhatsApp", "Agenda e financeiro conectados", "5 áreas de serviço"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-brand-400" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Áreas */}
      <section id="areas" className="mx-auto max-w-7xl scroll-mt-6 px-5 pt-20 sm:px-8 lg:pt-28">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Escolha a sua área</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Um painel feito para o seu tipo de serviço</h2>
          <p className="mt-4 text-slate-600">No primeiro acesso você escolhe a sua área, e o app ganha a cor e as ferramentas dela.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {AREAS.map((a) => (
            <div key={a.id} className="rounded-2xl border border-slate-200 p-5" style={{ background: a.colors[50] }}>
              <span className="grid size-11 place-items-center rounded-xl text-white" style={{ background: a.colors[500] }}><AreaIcon area={a.id} className="size-5" /></span>
              <h3 className="mt-4 font-bold text-navy-900">{a.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{a.examples}</p>
              {a.hasCourse && <p className="mt-3 text-xs font-bold uppercase tracking-wide" style={{ color: a.colors[600] }}>+ curso de bônus</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Tools */}
      <section id="ferramentas" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Gestão completa</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Tudo o que o prestador precisa para administrar o negócio</h2>
          <p className="mt-4 text-slate-600">Sem planilha, sem caderno e sem conta de cabeça: cada ferramenta conversa com a outra.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map(({ icon: Icon, t, d }) => (
            <div key={t} className="group rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-0.5 hover:border-navy-100 hover:shadow-xl hover:shadow-navy-900/5">
              <span className="grid size-12 place-items-center rounded-xl bg-navy-900 text-brand-400 transition group-hover:bg-brand-500 group-hover:text-white"><Icon className="size-6" /></span>
              <h3 className="mt-5 text-lg font-bold text-navy-900">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fluxo do dia a dia */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-2xl shadow-navy-900/20">
          <Image src="/images/processo-sofa.jpg" alt="Sofá em secagem com sopradores após a higienização" fill className="object-cover" sizes="(min-width:1024px) 50vw, 100vw" />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">No dia a dia</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Do orçamento ao dinheiro no caixa</h2>
          <ol className="mt-6 space-y-4 text-slate-700">
            {FLOW.map((t, i) => (
              <li key={t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">{i + 1}</span><span className="pt-0.5">{t}</span></li>
            ))}
          </ol>
        </div>
      </section>

      {/* Course */}
      <section id="curso" className="scroll-mt-6 bg-navy-50 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-2">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-brand-600"><Gift className="size-4" /> Bônus da área Casa</p>
              <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Curso Profissional de higienização de estofados e gestão de negócios</h2>
            </div>
            <p className="text-slate-600 lg:pb-1">
              Quem trabalha com higienização de estofados leva também um curso com sete módulos, exemplos em reais e exercícios para a sua empresa.
              As primeiras aulas ficam abertas no plano gratuito; o curso completo vem no plano Profissional.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((m) => (
              <article key={m.n} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
                <div className="relative aspect-video"><Image src={m.img} alt={`Capa do módulo ${m.n}`} fill className="object-cover" sizes="(min-width:1024px) 25vw, 50vw" /></div>
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Módulo {m.n}</p>
                  <h3 className="mt-1 font-bold text-navy-900">{m.t}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{m.d}</p>
                </div>
              </article>
            ))}
            <article className="flex flex-col justify-between rounded-2xl bg-navy-900 p-6 text-white">
              <div>
                <Headphones className="size-8 text-brand-400" />
                <h3 className="mt-4 text-lg font-bold">Materiais de apoio</h3>
                <p className="mt-2 text-sm text-navy-100/80">Checklists, modelo de orçamento, termo de ciência, contrato, planilha financeira e plano de 90 dias.</p>
              </div>
              <Link href="/cadastro" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:underline">Acessar <ArrowRight className="size-4" /></Link>
            </article>
          </div>
        </div>
      </section>

      {/* Reviews (somente aprovadas e autorizadas) */}
      {reviews.length > 0 && (
        <section className="bg-navy-50 py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 className="text-3xl font-extrabold text-navy-900">O que dizem os profissionais</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="card p-6">
                  <div className="flex gap-0.5 text-brand-500">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-current" : "opacity-25"}`} />)}</div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">“{r.body}”</blockquote>
                  <figcaption className="mt-4 text-sm font-semibold text-navy-900">{r.display_name}{r.plan_name && <span className="font-normal text-slate-500"> · Plano {r.plan_name}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Clientes: em breve */}
      <section className="mx-auto max-w-7xl px-5 pt-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-dashed border-slate-300 p-8 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Em breve</p>
            <h2 className="mt-2 text-2xl font-extrabold text-navy-900">Para clientes: encontre profissionais avaliados</h2>
            <p className="mt-2 max-w-2xl text-slate-600">Um painel para o cliente ver os serviços de cada área, conhecer os profissionais e as avaliações deles.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600">Em desenvolvimento</span>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-8 py-14 text-center sm:px-16">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-brand-500/20 blur-3xl" />
          <h2 className="relative text-3xl font-extrabold text-white sm:text-4xl">Comece hoje, no plano gratuito</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-navy-100/80">Crie sua conta, monte sua tabela de preços e mande o primeiro orçamento hoje. Evolua para o plano Profissional quando quiser.</p>
          <Link href="/cadastro" className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-7 py-3.5 font-semibold text-white shadow-xl shadow-brand-500/30 hover:bg-brand-600">
            Criar conta grátis <ArrowRight className="size-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 sm:flex-row sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} Trix Tech · Trix Pro, gestão para prestadores de serviço</p>
        </div>
      </footer>
    </div>
  );
}
